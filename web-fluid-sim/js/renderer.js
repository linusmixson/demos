// =============================================================================
// Pure-WebGPU Screen-Space Fluid + Volumetric Air Pressure + Aperture Renderer
// Exact 1:1 port of vulkan-fluid-sim/src/renderer.cpp (pack_volume, fused/fallback
// compute rasterizer, thick_blur, separable bilateral depth_smooth, half-res
// air_raymarch, and 4 specialized fluid_composite render pipelines).
// =============================================================================

import { SIM } from './hose_physics.js';

const CLEAR_VIS_WGSL = /* wgsl */ `
struct ClearParams { count: u32, _p0: u32, _p1: u32, _p2: u32 };
@group(0) @binding(0) var<uniform> cp: ClearParams;
@group(0) @binding(1) var<storage, read_write> buf: array<u32>;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let i = gid.x;
    if (i < cp.count) {
        buf[i] = 0xFFFFFFFFu;
    }
}
`;

export class Renderer {
    constructor(gpu) {
        this.gpu = gpu;
        this.device = gpu.device;
        this.grid = gpu.grid;
        this.mobileFast = !!gpu.mobileFast;
        this.width = 1280;
        this.height = 720;

        this._renUboCpu = new ArrayBuffer(544);
        this._renF32 = new Float32Array(this._renUboCpu);
        this._renU32 = new Uint32Array(this._renUboCpu);

        const smoothR = this.mobileFast ? 4 : 6;
        this._smoothPushCpu = new Int32Array(128); // 2 slots x 256B = 512B (128 int32)
        // Slot 0: H pass (dir_x=1, dir_y=0, filter_radius=6 desktop / 4 mobileFast, pass_idx=0)
        this._smoothPushCpu[0] = 1;
        this._smoothPushCpu[1] = 0;
        this._smoothPushCpu[2] = smoothR;
        this._smoothPushCpu[3] = 0;
        // Slot 1 (word offset 64 = byte offset 256): V pass (dir_x=0, dir_y=1, filter_radius=6/4, pass_idx=1)
        this._smoothPushCpu[64] = 0;
        this._smoothPushCpu[65] = 1;
        this._smoothPushCpu[66] = smoothR;
        this._smoothPushCpu[67] = 1;
    }

    createLayouts() {
        if (this.bglRaster) return;
        const dev = this.device;
        const C = GPUShaderStage.COMPUTE;
        const F = GPUShaderStage.FRAGMENT;
        const VF = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
        const uBuf = (b, vis, dyn = false) => ({ binding: b, visibility: vis, buffer: { type: 'uniform', hasDynamicOffset: dyn } });
        const sRW  = (b, vis) => ({ binding: b, visibility: vis, buffer: { type: 'storage' } });
        const sRO  = (b, vis) => ({ binding: b, visibility: vis, buffer: { type: 'read-only-storage' } });
        const tex2 = (b, vis) => ({ binding: b, visibility: vis, texture: { sampleType: 'float', viewDimension: '2d' } });
        const tex3 = (b, vis) => ({ binding: b, visibility: vis, texture: { sampleType: 'float', viewDimension: '3d' } });
        const stg2 = (b) => ({ binding: b, visibility: C, storageTexture: { access: 'write-only', format: 'rgba16float', viewDimension: '2d' } });
        const stg3 = (b) => ({ binding: b, visibility: C, storageTexture: { access: 'write-only', format: 'rgba16float', viewDimension: '3d' } });
        const samp = (b, vis) => ({ binding: b, visibility: vis, sampler: { type: 'filtering' } });

        this.bglClearVis = dev.createBindGroupLayout({ label: 'bgl_clear_vis', entries: [uBuf(0, C), sRW(1, C)] });

        // Shared @group(1) raster layout (used by BOTH g2p_advect.wgsl and particle_raster.wgsl!)
        this.bglRaster = dev.createBindGroupLayout({
            label: 'bgl_raster_g1',
            entries: [uBuf(0, C), sRW(1, C), sRW(2, C)],
        });

        this.bglPackVol = dev.createBindGroupLayout({
            label: 'bgl_pack_vol',
            entries: [uBuf(0, C), sRO(1, C), sRO(2, C), stg3(3), stg3(4)],
        });

        this.bglPartRasterG0 = dev.createBindGroupLayout({
            label: 'bgl_part_raster_g0',
            entries: [uBuf(0, C), sRO(1, C), sRO(2, C)],
        });

        this.bglThickBlur = dev.createBindGroupLayout({
            label: 'bgl_thick_blur',
            entries: [uBuf(0, C), sRO(1, C), stg2(2)],
        });

        this.bglDepthSmooth = dev.createBindGroupLayout({
            label: 'bgl_depth_smooth',
            entries: [uBuf(0, C), uBuf(1, C, true), sRO(2, C), tex2(3, C), stg2(4)],
        });

        this.bglAirRay = dev.createBindGroupLayout({
            label: 'bgl_air_ray',
            entries: [uBuf(0, C), samp(1, C), tex2(2, C), tex3(3, C), tex3(4, C), stg2(5)],
        });

        this.bglComposite = dev.createBindGroupLayout({
            label: 'bgl_composite',
            entries: [
                uBuf(0, VF),
                samp(1, F),
                tex2(2, F),
                tex2(3, F),
                tex3(4, F),
                tex3(5, F),
                tex2(6, F),
                sRO(7, F),
                sRO(8, F),
                sRO(9, F),
            ],
        });

        this.bglHudOverlay = dev.createBindGroupLayout({
            label: 'bgl_hud_overlay',
            entries: [uBuf(0, VF)],
        });
    }

    async init(width, height) {
        this.width = Math.max(2, width | 0);
        this.height = Math.max(2, height | 0);
        this.createLayouts();

        const dev = this.device;
        const U = GPUBufferUsage.UNIFORM;
        const CD = GPUBufferUsage.COPY_DST;

        this.renUbo = this.gpu.createBuffer(544, U | CD, 'render_ubo');
        this.smoothPushBuf = this.gpu.createBuffer(512, U | CD, 'smooth_push');
        dev.queue.writeBuffer(this.smoothPushBuf, 0, this._smoothPushCpu);
        this.clearVisUbo = this.gpu.createBuffer(16, U | CD, 'clear_vis_ubo');

        this.bgHudOverlay = dev.createBindGroup({
            label: 'bg_hud_overlay',
            layout: this.bglHudOverlay,
            entries: [{ binding: 0, resource: { buffer: this.renUbo } }],
        });

        this.linSampler = dev.createSampler({
            label: 'lin_clamp_sampler',
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'nearest',
            addressModeU: 'clamp-to-edge',
            addressModeV: 'clamp-to-edge',
            addressModeW: 'clamp-to-edge',
        });

        // 3D downsampled volumes (96x64x64 desktop / 48x32x32 mobile rgba16float)
        const volUsage = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING;
        this.airVolTex = dev.createTexture({
            label: 'air_vol_3d',
            size: [this.grid.VOL_X, this.grid.VOL_Y, this.grid.VOL_Z],
            dimension: '3d',
            format: 'rgba16float',
            usage: volUsage,
        });
        this.auxVolTex = dev.createTexture({
            label: 'aux_vol_3d',
            size: [this.grid.VOL_X, this.grid.VOL_Y, this.grid.VOL_Z],
            dimension: '3d',
            format: 'rgba16float',
            usage: volUsage,
        });
        this.airVolView = this.airVolTex.createView();
        this.auxVolView = this.auxVolTex.createView();

        // Compile all 7 render shaders + inline clear_vis in parallel
        const clearMod = dev.createShaderModule({ label: 'clear_vis', code: CLEAR_VIS_WGSL });
        const load = (p) => this.gpu.loadShaderModule(`render/${p}`, { includeSimPhysics: false, label: p });
        const [mPack, mRaster, mThick, mSmooth, mAirRay, mComp, mHud] = await Promise.all([
            load('pack_volume.wgsl'),
            load('particle_raster.wgsl'),
            load('thick_blur.wgsl'),
            load('depth_smooth.wgsl'),
            load('air_raymarch.wgsl'),
            load('fluid_composite.wgsl'),
            load('hud_overlay.wgsl'),
        ]);

        const mkC = (label, layouts, module, constants) =>
            dev.createComputePipelineAsync({
                label,
                layout: dev.createPipelineLayout({ bindGroupLayouts: layouts }),
                compute: constants ? { module, entryPoint: 'main', constants } : { module, entryPoint: 'main' },
            });

        const mobileFastVal = this.mobileFast ? 1 : 0;
        const compLayout = dev.createPipelineLayout({ bindGroupLayouts: [this.bglComposite] });
        const mkComp = (viz, hasTool) =>
            dev.createRenderPipelineAsync({
                label: `fluid_composite_v${viz}_t${hasTool}_m${mobileFastVal}`,
                layout: compLayout,
                vertex: { module: mComp, entryPoint: 'vs_main' },
                fragment: {
                    module: mComp,
                    entryPoint: 'fs_main',
                    constants: { VIZ_MODE_SPEC: viz, HAS_TOOL_SPEC: hasTool, MOBILE_FAST_SPEC: mobileFastVal },
                    targets: [{ format: this.gpu.format }],
                },
                primitive: { topology: 'triangle-list' },
            });

        const hudPipePromise = dev.createRenderPipelineAsync({
            label: 'hud_overlay',
            layout: dev.createPipelineLayout({ bindGroupLayouts: [this.bglHudOverlay] }),
            vertex: { module: mHud, entryPoint: 'vs_main' },
            fragment: {
                module: mHud,
                entryPoint: 'fs_main',
                targets: [{
                    format: this.gpu.format,
                    blend: {
                        color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
                        alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
                    },
                }],
            },
            primitive: { topology: 'triangle-list' },
        });

        [
            this.pipeClearVis,
            this.pipePackVol,
            this.pipePartRaster,
            this.pipeThickBlur,
            this.pipeDepthSmooth,
            this.pipeAirRay,
            this.pipeComposite0,
            this.pipeComposite1,
            this.pipeComposite2,
            this.pipeComposite3,
            this.pipeCompositeTool0,
            this.pipeCompositeTool1,
            this.pipeCompositeTool2,
            this.pipeCompositeTool3,
            this.pipeHudOverlay,
        ] = await Promise.all([
            mkC('clear_vis',      [this.bglClearVis],                  clearMod),
            mkC('pack_volume',    [this.bglPackVol],                   mPack),
            mkC('particle_raster',[this.bglPartRasterG0, this.bglRaster], mRaster),
            mkC('thick_blur',     [this.bglThickBlur],                 mThick),
            mkC('depth_smooth',   [this.bglDepthSmooth],               mSmooth),
            mkC('air_raymarch',   [this.bglAirRay],                    mAirRay, { MOBILE_FAST_SPEC: mobileFastVal }),
            mkComp(0, 0), mkComp(1, 0), mkComp(2, 0), mkComp(3, 0),
            mkComp(0, 1), mkComp(1, 1), mkComp(2, 1), mkComp(3, 1),
            hudPipePromise,
        ]);
        this.pipeComposites = [this.pipeComposite0, this.pipeComposite1, this.pipeComposite2, this.pipeComposite3];
        this.pipeCompositesTool = [this.pipeCompositeTool0, this.pipeCompositeTool1, this.pipeCompositeTool2, this.pipeCompositeTool3];
    }

    attachSim(sim) {
        this.sim = sim;
        this._buildSimIndependentBindGroups();
        this._rebuildScreenResources();
        sim.onCapacityChanged(() => this._rebuildParticleRasterBindGroups());
    }

    _buildSimIndependentBindGroups() {
        const dev = this.device;
        const b = (binding, resource) => ({ binding, resource });
        const airBufs = this.sim.getAirBuffers(); // [curr for ai=0, curr for ai=1]

        this.bgPackVol = [0, 1].map((ai) => dev.createBindGroup({
            label: `bg_pack_vol_${ai}`,
            layout: this.bglPackVol,
            entries: [
                b(0, { buffer: this.sim.simUbo }),
                b(1, { buffer: airBufs[ai] }),
                b(2, { buffer: this.sim.gridFluidVel }),
                b(3, this.airVolView),
                b(4, this.auxVolView),
            ],
        }));

        this._rebuildParticleRasterBindGroups();
    }

    _rebuildParticleRasterBindGroups() {
        const dev = this.device;
        const banks = this.sim.getParticleBanks();
        this.bgPartRasterG0 = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_part_raster_g0_${i}`,
            layout: this.bglPartRasterG0,
            entries: [
                { binding: 0, resource: { buffer: this.sim.simUbo } },
                { binding: 1, resource: { buffer: bk.pos } },
                { binding: 2, resource: { buffer: bk.vel } },
            ],
        }));
    }

    resize(width, height) {
        const w = Math.max(2, width | 0);
        const h = Math.max(2, height | 0);
        if (w === this.width && h === this.height && this.rasterVisBuf) return;
        this.width = w;
        this.height = h;
        this._rebuildScreenResources();
    }

    _rebuildScreenResources() {
        const dev = this.device;
        const W = this.width;
        const H = this.height;
        const HW = Math.max(1, W >> 1);
        const HH = Math.max(1, H >> 1);
        const AW = this.mobileFast ? Math.max(1, W >> 2) : HW;
        const AH = this.mobileFast ? Math.max(1, H >> 2) : HH;
        this.airWidth = AW;
        this.airHeight = AH;

        if (this.rasterVisBuf) this.rasterVisBuf.destroy();
        if (this.rasterThickBuf) this.rasterThickBuf.destroy();
        if (this.fluidTmpTex) this.fluidTmpTex.destroy();
        if (this.fluidSmoothTex) this.fluidSmoothTex.destroy();
        if (this.fluidThickTex) this.fluidThickTex.destroy();
        if (this.airRayTex) this.airRayTex.destroy();

        const S = GPUBufferUsage.STORAGE;
        const CD = GPUBufferUsage.COPY_DST;
        this.visCount = W * H;
        this.rasterVisBuf   = this.gpu.createBuffer(this.visCount * 4, S, 'raster_vis');
        this.rasterThickBuf = this.gpu.createBuffer(HW * HH * 8, S | CD, 'raster_thick');
        dev.queue.writeBuffer(this.clearVisUbo, 0, new Uint32Array([this.visCount, 0, 0, 0]));

        const imgUsage = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING;
        const mkTex = (label, w, h) => dev.createTexture({
            label, size: [w, h, 1], format: 'rgba16float', usage: imgUsage,
        });
        this.fluidTmpTex    = mkTex('fluid_tmp', W, H);
        this.fluidSmoothTex = mkTex('fluid_smooth', W, H);
        this.fluidThickTex  = mkTex('fluid_thick', HW, HH);
        this.airRayTex      = mkTex('air_ray', AW, AH);

        this.fluidTmpView    = this.fluidTmpTex.createView();
        this.fluidSmoothView = this.fluidSmoothTex.createView();
        this.fluidThickView  = this.fluidThickTex.createView();
        this.airRayView      = this.airRayTex.createView();

        this.bgClearVis = dev.createBindGroup({
            label: 'bg_clear_vis',
            layout: this.bglClearVis,
            entries: [
                { binding: 0, resource: { buffer: this.clearVisUbo } },
                { binding: 1, resource: { buffer: this.rasterVisBuf } },
            ],
        });

        this.bgRaster = dev.createBindGroup({
            label: 'bg_raster_g1',
            layout: this.bglRaster,
            entries: [
                { binding: 0, resource: { buffer: this.renUbo } },
                { binding: 1, resource: { buffer: this.rasterVisBuf } },
                { binding: 2, resource: { buffer: this.rasterThickBuf } },
            ],
        });

        this.bgThickBlur = dev.createBindGroup({
            label: 'bg_thick_blur',
            layout: this.bglThickBlur,
            entries: [
                { binding: 0, resource: { buffer: this.renUbo } },
                { binding: 1, resource: { buffer: this.rasterThickBuf } },
                { binding: 2, resource: this.fluidThickView },
            ],
        });

        // Pass H reads raster_vis (binds fluidSmoothView as dummy tex_smooth_in) -> writes fluidTmpView
        this.bgSmoothH = dev.createBindGroup({
            label: 'bg_smooth_h',
            layout: this.bglDepthSmooth,
            entries: [
                { binding: 0, resource: { buffer: this.renUbo } },
                { binding: 1, resource: { buffer: this.smoothPushBuf, offset: 0, size: 16 } },
                { binding: 2, resource: { buffer: this.rasterVisBuf } },
                { binding: 3, resource: this.fluidSmoothView },
                { binding: 4, resource: this.fluidTmpView },
            ],
        });

        // Pass V reads fluidTmpView -> writes fluidSmoothView
        this.bgSmoothV = dev.createBindGroup({
            label: 'bg_smooth_v',
            layout: this.bglDepthSmooth,
            entries: [
                { binding: 0, resource: { buffer: this.renUbo } },
                { binding: 1, resource: { buffer: this.smoothPushBuf, offset: 0, size: 16 } },
                { binding: 2, resource: { buffer: this.rasterVisBuf } },
                { binding: 3, resource: this.fluidTmpView },
                { binding: 4, resource: this.fluidSmoothView },
            ],
        });

        this.bgAirRay = dev.createBindGroup({
            label: 'bg_air_ray',
            layout: this.bglAirRay,
            entries: [
                { binding: 0, resource: { buffer: this.renUbo } },
                { binding: 1, resource: this.linSampler },
                { binding: 2, resource: this.fluidSmoothView },
                { binding: 3, resource: this.airVolView },
                { binding: 4, resource: this.auxVolView },
                { binding: 5, resource: this.airRayView },
            ],
        });

        if (this.sim) {
            const airBufs = this.sim.getAirBuffers();
            this.bgComposite = [0, 1].map((ai) => dev.createBindGroup({
                label: `bg_composite_${ai}`,
                layout: this.bglComposite,
                entries: [
                    { binding: 0, resource: { buffer: this.renUbo } },
                    { binding: 1, resource: this.linSampler },
                    { binding: 2, resource: this.fluidSmoothView },
                    { binding: 3, resource: this.fluidThickView },
                    { binding: 4, resource: this.airVolView },
                    { binding: 5, resource: this.auxVolView },
                    { binding: 6, resource: this.airRayView },
                    { binding: 7, resource: { buffer: this.rasterVisBuf } },
                    { binding: 8, resource: { buffer: airBufs[ai] } },
                    { binding: 9, resource: { buffer: this.sim.gridFluidVel } },
                ],
            }));
        }
    }

    uploadRenderUbo(cam, params) {
        cam.packRenderUBO(this._renF32, this._renU32, {
            ...params,
            width: this.width,
            height: this.height,
            outputIsSrgb: this.gpu.outputIsSrgb,
        });
        this.device.queue.writeBuffer(this.renUbo, 0, this._renUboCpu);
    }

    recordClearRasterBuffers(enc, profiler = null) {
        enc.clearBuffer(this.rasterThickBuf);
        const ts = profiler?.timestampWrites('clear_raster');
        const pass = enc.beginComputePass(ts ? { label: 'clear_raster_vis', timestampWrites: ts } : { label: 'clear_raster_vis' });
        pass.setPipeline(this.pipeClearVis);
        pass.setBindGroup(0, this.bgClearVis);
        pass.dispatchWorkgroups(Math.ceil(this.visCount / 256), 1, 1);
        pass.end();
    }

    recordRender(enc, { vizMode, alreadyRasterized, hasTool = false, swapTextureView, overrideTargetView = null, profiler = null }) {
        const W = this.width;
        const H = this.height;
        const HW = Math.max(1, W >> 1);
        const HH = Math.max(1, H >> 1);
        const AW = this.mobileFast ? Math.max(1, W >> 2) : HW;
        const AH = this.mobileFast ? Math.max(1, H >> 2) : HH;
        this.airWidth = AW;
        this.airHeight = AH;
        const dx = Math.ceil(W / SIM.WG_IMAGE_X);
        const dy = Math.ceil(H / SIM.WG_IMAGE_Y);
        const tx = Math.ceil(HW / SIM.WG_IMAGE_X);
        const ty = Math.ceil(HH / SIM.WG_IMAGE_Y);
        const ax = Math.ceil((this.airWidth || HW) / SIM.WG_IMAGE_X);
        const ay = Math.ceil((this.airHeight || HH) / SIM.WG_IMAGE_Y);
        const ai = this.sim.airIdx;
        const bk = this.sim.particleBank;
        const prof = !!(profiler && profiler.active);

        if (!alreadyRasterized) {
            this.recordClearRasterBuffers(enc, profiler);
        }

        let cpass = prof
            ? enc.beginComputePass({ label: 'pack_volume', timestampWrites: profiler.timestampWrites('pack_volume') })
            : enc.beginComputePass({ label: 'render_compute' });

        // 1. Pack downsampled 3D air & aux volumes (96x64x64 desktop / 48x32x32 mobile)
        cpass.setPipeline(this.pipePackVol);
        cpass.setBindGroup(0, this.bgPackVol[ai]);
        cpass.dispatchWorkgroups(
            this.grid.VOL_X / SIM.WG_GRID_X,
            this.grid.VOL_Y / SIM.WG_GRID_Y,
            this.grid.VOL_Z / SIM.WG_GRID_Z
        );

        // 2. Fallback standalone particle rasterizer (when paused / orbiting without stepping)
        if (!alreadyRasterized) {
            cpass.setPipeline(this.pipePartRaster);
            cpass.setBindGroup(0, this.bgPartRasterG0[bk]);
            cpass.setBindGroup(1, this.bgRaster);
            this.sim.dispatchParticles(cpass, this.sim.numParticles);
        }

        if (prof) {
            cpass.end();
            cpass = enc.beginComputePass({ label: 'thick_blur', timestampWrites: profiler.timestampWrites('thick_blur') });
        }

        // 3. Single-dispatch 9-tap separable thickness blur (half-res)
        cpass.setPipeline(this.pipeThickBlur);
        cpass.setBindGroup(0, this.bgThickBlur);
        cpass.dispatchWorkgroups(tx, ty, 1);

        if (prof) {
            cpass.end();
            cpass = enc.beginComputePass({ label: 'depth_smooth', timestampWrites: profiler.timestampWrites('depth_smooth') });
        }

        // 4a. Bilateral depth smooth H (reads raster_vis -> writes fluid_tmp)
        cpass.setPipeline(this.pipeDepthSmooth);
        cpass.setBindGroup(0, this.bgSmoothH, [0]);
        cpass.dispatchWorkgroups(dx, dy, 1);

        // 4b. Bilateral depth smooth V (reads fluid_tmp -> writes fluid_smooth)
        cpass.setBindGroup(0, this.bgSmoothV, [256]);
        cpass.dispatchWorkgroups(dx, dy, 1);

        // 5. Half-res volumetric 3D air pressure raymarch (skipped in Fluid Only mode)
        if (vizMode !== SIM.VIZ_FLUID_ONLY) {
            if (prof) {
                cpass.end();
                cpass = enc.beginComputePass({ label: 'air_raymarch', timestampWrites: profiler.timestampWrites('air_raymarch') });
            }
            cpass.setPipeline(this.pipeAirRay);
            cpass.setBindGroup(0, this.bgAirRay);
            cpass.dispatchWorkgroups(ax, ay, 1);
        }

        cpass.end();

        // 6. Fullscreen fluid + glass tank + volumetric air + Aperture hardware composite
        const rdesc = {
            label: 'fluid_composite',
            colorAttachments: [{
                view: overrideTargetView || swapTextureView,
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: { r: 0.03, g: 0.04, b: 0.06, a: 1.0 },
            }],
        };
        if (prof) rdesc.timestampWrites = profiler.timestampWrites('fluid_composite');
        const rpass = enc.beginRenderPass(rdesc);
        const compPipe = hasTool ? this.pipeCompositesTool[vizMode & 3] : this.pipeComposites[vizMode & 3];
        rpass.setPipeline(compPipe);
        rpass.setBindGroup(0, this.bgComposite[ai]);
        rpass.draw(3, 1, 0, 0);
        // 7. Ultra-lightweight 2-quad pure-shader HUD + Legend overlay (~4% of pixels, zero register spill in fluid_composite!)
        rpass.setPipeline(this.pipeHudOverlay);
        rpass.setBindGroup(0, this.bgHudOverlay);
        rpass.draw(6, 2, 0, 0);
        rpass.end();
    }
}
