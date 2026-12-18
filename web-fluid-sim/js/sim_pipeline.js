// =============================================================================
// Pure-WebGPU 3D Coupled Fluid + Compressible Air Simulation Pipeline
// Exact 1:1 port of vulkan-fluid-sim/src/sim_pipeline.cpp (15 compute passes,
// 4-level geometric multigrid W-cycle, 4^3 periodic GPU spatial binning,
// live zero-reset GPU particle resampler, Aperture Hose emit & Pump compact).
// =============================================================================

import { SIM, clamp, computeThickStride } from './hose_physics.js';

const PUSH_STRIDE = 256; // WebGPU minUniformBufferOffsetAlignment
const PUSH_MAX_SLOTS = 64;

export class SimPipeline {
    constructor(gpu) {
        this.gpu = gpu;
        this.device = gpu.device;
        this.grid = gpu.grid;
        this.minParticles = gpu.minParticles;

        this.maxParticles = gpu.maxParticles;
        this.numParticles = gpu.defaultParticles;
        const calCapFloor = gpu.hardwareProfile?.shouldCalibrate ? (gpu.hardwareProfile.bench?.initialCapacityFloor || 0) : 0;
        this.capacity = this._chooseTierCapacity(Math.max(this.numParticles, calCapFloor));
        this.massScale = SIM.REFERENCE_PARTICLES / Math.max(this.numParticles, 1);

        this.airIdx = 0;       // 0: prev=A, curr=B; 1: prev=B, curr=A
        this.particleBank = 0; // 0: active=A, dst=B; 1: active=B, dst=A
        this.stepsSinceSort = 0;

        // CPU staging for SimUBO (192 bytes) & SimPush dynamic ring (64 x 256 bytes)
        this._uboBufCpu = new ArrayBuffer(192);
        this._uboF32 = new Float32Array(this._uboBufCpu);
        this._uboU32 = new Uint32Array(this._uboBufCpu);

        this._pushCpu = new ArrayBuffer(PUSH_MAX_SLOTS * PUSH_STRIDE);
        this._pushI32 = new Int32Array(this._pushCpu);
        this._pushF32 = new Float32Array(this._pushCpu);
        this._pushSlot = 0;
        this._onCapacityChanged = null;
    }

    onCapacityChanged(cb) {
        this._onCapacityChanged = cb;
    }

    _chooseTierCapacity(needed) {
        const clamped = clamp(needed, this.minParticles, this.maxParticles);
        const tiers = [500_000, 1_000_000, 2_000_000, 4_000_000, 8_000_000, 16_000_000, 24_000_000, 32_000_000, 64_000_000];
        for (const t of tiers) {
            if (clamped <= t) return Math.min(t, this.maxParticles);
        }
        return this.maxParticles;
    }

    async init(bglRaster) {
        this.bglRaster = bglRaster;
        const dev = this.device;
        const S = GPUBufferUsage.STORAGE;
        const CD = GPUBufferUsage.COPY_DST;
        const CS = GPUBufferUsage.COPY_SRC;
        const U = GPUBufferUsage.UNIFORM;

        // Uniform buffers
        this.simUbo = this.gpu.createBuffer(192, U | CD, 'sim_ubo');
        this.pushBuf = this.gpu.createBuffer(PUSH_MAX_SLOTS * PUSH_STRIDE, U | CD, 'sim_push_ring');

        // Particle SoA double-buffered banks (8 B/particle each -> 64 MB at 8M)
        const pBytes = this.capacity * 8;
        this.posAuxA = this.gpu.createBuffer(pBytes, S, 'pos_aux_a');
        this.velAuxA = this.gpu.createBuffer(pBytes, S, 'vel_aux_a');
        this.posAuxB = this.gpu.createBuffer(pBytes, S, 'pos_aux_b');
        this.velAuxB = this.gpu.createBuffer(pBytes, S, 'vel_aux_b');

        // 3D Eulerian Grid buffers (192x128x128 desktop = 3.15M cells; 96x64x64 mobile = 393K cells, 8x smaller!)
        const N = this.grid.GRID_CELLS;
        this.p2gAccum        = this.gpu.createBuffer(N * 16, S | CD, 'p2g_accum');
        this.gridFluidVel    = this.gpu.createBuffer(N * 8,  S | CD, 'grid_fluid_vel');
        this.gridAirA        = this.gpu.createBuffer(N * 8,  S | CD, 'grid_air_a');
        this.gridAirB        = this.gpu.createBuffer(N * 8,  S | CD, 'grid_air_b');
        this.gridMacOld      = this.gpu.createBuffer(N * 8,  S | CD, 'grid_mac_old');
        this.gridMacNew      = this.gpu.createBuffer(N * 8,  S | CD, 'grid_mac_new');
        this.gridPressure    = this.gpu.createBuffer(N * 4,  S | CD, 'grid_pressure');
        this.gridPressureRhs = this.gpu.createBuffer(N * 4,  S | CD, 'grid_pressure_rhs');

        // 4-Level Multigrid coarse levels (L1 + L2 + L3)
        this.mgPCoarse   = this.gpu.createBuffer(this.grid.MG_COARSE_CELLS * 4, S | CD, 'mg_p_coarse');
        this.mgRhsCoarse = this.gpu.createBuffer(this.grid.MG_COARSE_CELLS * 4, S | CD, 'mg_rhs_coarse');

        // GPU Spatial Binning & Pump Compaction scratch buffers
        this.sortCounts    = this.gpu.createBuffer(this.grid.SORT_MAX_BINS * 4, S | CD | CS, 'sort_counts');
        this.sortBlockBase = this.gpu.createBuffer(this.grid.SORT_MAX_BLOCKS * 4, S | CD, 'sort_block_base');
        this.pumpReadback  = this.gpu.createBuffer(4, CD | GPUBufferUsage.MAP_READ, 'pump_readback');

        // Create explicit BindGroupLayouts matching shaders/common.wgsl contract
        const C = GPUShaderStage.COMPUTE;
        const uBuf = (b, dyn = false) => ({ binding: b, visibility: C, buffer: { type: 'uniform', hasDynamicOffset: dyn } });
        const sRW  = (b) => ({ binding: b, visibility: C, buffer: { type: 'storage' } });
        const sRO  = (b) => ({ binding: b, visibility: C, buffer: { type: 'read-only-storage' } });

        this.bglInitParticles = dev.createBindGroupLayout({ label: 'bgl_init_particles', entries: [uBuf(0), sRW(1), sRW(2)] });
        this.bglInitGrid      = dev.createBindGroupLayout({ label: 'bgl_init_grid', entries: [uBuf(0), sRW(1), sRW(2), sRW(3), sRW(4)] });
        this.bglP2g           = dev.createBindGroupLayout({ label: 'bgl_p2g', entries: [uBuf(0), sRO(1), sRO(2), sRW(3)] });
        this.bglNormAir       = dev.createBindGroupLayout({ label: 'bgl_norm_air', entries: [uBuf(0), sRW(1), sRW(2), sRO(3), sRW(4)] });
        this.bglPressDiv      = dev.createBindGroupLayout({ label: 'bgl_press_div', entries: [uBuf(0), sRO(1), sRO(2), sRW(3), sRW(4), sRW(5)] });
        this.bglMg            = dev.createBindGroupLayout({ label: 'bgl_mg', entries: [uBuf(0), uBuf(1, true), sRW(2), sRO(3), sRW(4), sRW(5)] });
        this.bglProject       = dev.createBindGroupLayout({ label: 'bgl_project', entries: [uBuf(0), sRW(1), sRW(2), sRO(3), sRW(4), sRO(5), sRO(6)] });
        this.bglG2p           = dev.createBindGroupLayout({ label: 'bgl_g2p', entries: [uBuf(0), uBuf(1, true), sRW(2), sRW(3), sRO(4), sRO(5)] });
        this.bglSortHist      = dev.createBindGroupLayout({ label: 'bgl_sort_hist', entries: [uBuf(0), uBuf(1, true), sRO(2), sRW(3)] });
        this.bglSortScanBlk   = dev.createBindGroupLayout({ label: 'bgl_sort_scan_blk', entries: [sRW(0), sRW(1)] });
        this.bglSortScanTop   = dev.createBindGroupLayout({ label: 'bgl_sort_scan_top', entries: [uBuf(0, true), sRW(1)] });
        this.bglSortScatter   = dev.createBindGroupLayout({ label: 'bgl_sort_scatter', entries: [uBuf(0), uBuf(1, true), sRO(2), sRO(3), sRW(4), sRW(5), sRW(6), sRO(7)] });
        this.bglResample      = dev.createBindGroupLayout({ label: 'bgl_resample', entries: [uBuf(0), uBuf(1, true), sRO(2), sRO(3), sRW(4), sRW(5)] });
        this.bglPortalEmit    = dev.createBindGroupLayout({ label: 'bgl_portal_emit', entries: [uBuf(0), uBuf(1, true), sRW(2), sRW(3)] });
        this.bglPortalCompact = dev.createBindGroupLayout({ label: 'bgl_portal_compact', entries: [uBuf(0, true), sRO(1), sRO(2), sRW(3), sRW(4), sRW(5)] });

        // Load all 15 compute shader modules in parallel
        const load = (p, phys = true) => this.gpu.loadShaderModule(`sim/${p}`, { includeSimPhysics: phys, label: p });
        const [
            mInitP, mInitG, mP2g, mNormAir, mPressDiv,
            mMgSmooth, mMgRestrict, mMgProlong, mProject, mG2p,
            mSortHist, mSortScanBlk, mSortScanTop, mSortScatter,
            mResample, mPortalEmit, mPortalCompact,
        ] = await Promise.all([
            load('init_particles.wgsl', true),
            load('init_grid.wgsl', true),
            load('p2g.wgsl', true),
            load('grid_normalize_air.wgsl', true),
            load('pressure_divergence.wgsl', true),
            load('mg_smooth.wgsl', true),
            load('mg_restrict.wgsl', true),
            load('mg_prolong.wgsl', true),
            load('grid_project_couple.wgsl', true),
            load('g2p_advect.wgsl', true),
            load('sort_hist.wgsl', false),
            load('sort_scan_blocks.wgsl', false),
            load('sort_scan_top.wgsl', false),
            load('sort_scatter.wgsl', false),
            load('resample_particles.wgsl', true),
            load('portal_emit.wgsl', true),
            load('portal_compact.wgsl', false),
        ]);

        const mkPipe = (label, layouts, module) =>
            dev.createComputePipelineAsync({
                label,
                layout: dev.createPipelineLayout({ bindGroupLayouts: layouts }),
                compute: { module, entryPoint: 'main' },
            });

        [
            this.pipeInitParticles,
            this.pipeInitGrid,
            this.pipeP2g,
            this.pipeNormAir,
            this.pipePressDiv,
            this.pipeMgSmooth,
            this.pipeMgRestrict,
            this.pipeMgProlong,
            this.pipeProject,
            this.pipeG2p,
            this.pipeSortHist,
            this.pipeSortScanBlk,
            this.pipeSortScanTop,
            this.pipeSortScatter,
            this.pipeResample,
            this.pipePortalEmit,
            this.pipePortalCompact,
        ] = await Promise.all([
            mkPipe('init_particles',     [this.bglInitParticles], mInitP),
            mkPipe('init_grid',          [this.bglInitGrid],      mInitG),
            mkPipe('p2g',                [this.bglP2g],           mP2g),
            mkPipe('grid_normalize_air', [this.bglNormAir],       mNormAir),
            mkPipe('pressure_divergence',[this.bglPressDiv],      mPressDiv),
            mkPipe('mg_smooth',          [this.bglMg],            mMgSmooth),
            mkPipe('mg_restrict',        [this.bglMg],            mMgRestrict),
            mkPipe('mg_prolong',         [this.bglMg],            mMgProlong),
            mkPipe('grid_project_couple',[this.bglProject],       mProject),
            mkPipe('g2p_advect',         [this.bglG2p, bglRaster],mG2p),
            mkPipe('sort_hist',          [this.bglSortHist],      mSortHist),
            mkPipe('sort_scan_blocks',   [this.bglSortScanBlk],   mSortScanBlk),
            mkPipe('sort_scan_top',      [this.bglSortScanTop],   mSortScanTop),
            mkPipe('sort_scatter',       [this.bglSortScatter],   mSortScatter),
            mkPipe('resample_particles', [this.bglResample],      mResample),
            mkPipe('portal_emit',        [this.bglPortalEmit],    mPortalEmit),
            mkPipe('portal_compact',     [this.bglPortalCompact], mPortalCompact),
        ]);

        // Static grid & sort-scan bind groups
        this._buildGridBindGroups();
        this._buildParticleBindGroups();
    }

    _buildGridBindGroups() {
        const dev = this.device;
        const b = (binding, buffer, size) => ({
            binding,
            resource: size !== undefined ? { buffer, offset: 0, size } : { buffer },
        });

        this.bgInitGrid = dev.createBindGroup({
            label: 'bg_init_grid',
            layout: this.bglInitGrid,
            entries: [b(0, this.simUbo), b(1, this.gridAirA), b(2, this.gridAirB), b(3, this.gridMacOld), b(4, this.gridPressure)],
        });

        // Double-buffered air grid (airIdx 0: prev=A curr=B; airIdx 1: prev=B curr=A)
        this.bgNormAir = [0, 1].map((ai) => {
            const prev = ai === 0 ? this.gridAirA : this.gridAirB;
            const curr = ai === 0 ? this.gridAirB : this.gridAirA;
            return dev.createBindGroup({
                label: `bg_norm_air_${ai}`,
                layout: this.bglNormAir,
                entries: [b(0, this.simUbo), b(1, this.p2gAccum), b(2, this.gridFluidVel), b(3, prev), b(4, curr)],
            });
        });

        this.bgPressDiv = [0, 1].map((ai) => {
            const curr = ai === 0 ? this.gridAirB : this.gridAirA;
            return dev.createBindGroup({
                label: `bg_press_div_${ai}`,
                layout: this.bglPressDiv,
                entries: [b(0, this.simUbo), b(1, this.gridFluidVel), b(2, curr), b(3, this.gridMacOld), b(4, this.gridPressure), b(5, this.gridPressureRhs)],
            });
        });

        this.bgMg = dev.createBindGroup({
            label: 'bg_mg',
            layout: this.bglMg,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, this.gridPressure), b(3, this.gridPressureRhs), b(4, this.mgPCoarse), b(5, this.mgRhsCoarse)],
        });

        this.bgProject = [0, 1].map((ai) => {
            const curr = ai === 0 ? this.gridAirB : this.gridAirA;
            return dev.createBindGroup({
                label: `bg_project_${ai}`,
                layout: this.bglProject,
                entries: [b(0, this.simUbo), b(1, this.gridFluidVel), b(2, curr), b(3, this.gridMacOld), b(4, this.gridMacNew), b(5, this.gridPressure), b(6, this.gridPressureRhs)],
            });
        });

        this.bgSortScanBlk = dev.createBindGroup({
            label: 'bg_sort_scan_blk',
            layout: this.bglSortScanBlk,
            entries: [b(0, this.sortCounts), b(1, this.sortBlockBase)],
        });

        this.bgSortScanTop = dev.createBindGroup({
            label: 'bg_sort_scan_top',
            layout: this.bglSortScanTop,
            entries: [b(0, this.pushBuf, 16), b(1, this.sortBlockBase)],
        });
    }

    _buildParticleBindGroups() {
        const dev = this.device;
        const b = (binding, buffer, size) => ({
            binding,
            resource: size !== undefined ? { buffer, offset: 0, size } : { buffer },
        });

        const banks = [
            { pIn: this.posAuxA, vIn: this.velAuxA, pOut: this.posAuxB, vOut: this.velAuxB },
            { pIn: this.posAuxB, vIn: this.velAuxB, pOut: this.posAuxA, vOut: this.velAuxA },
        ];

        this.bgInitParticles = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_init_p_${i}`, layout: this.bglInitParticles,
            entries: [b(0, this.simUbo), b(1, bk.pIn), b(2, bk.vIn)],
        }));

        this.bgP2g = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_p2g_${i}`, layout: this.bglP2g,
            entries: [b(0, this.simUbo), b(1, bk.pIn), b(2, bk.vIn), b(3, this.p2gAccum)],
        }));

        this.bgG2p = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_g2p_${i}`, layout: this.bglG2p,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, bk.pIn), b(3, bk.vIn), b(4, this.gridFluidVel), b(5, this.gridMacNew)],
        }));

        this.bgSortHist = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_sort_hist_${i}`, layout: this.bglSortHist,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, bk.pIn), b(3, this.sortCounts)],
        }));

        this.bgSortScatter = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_sort_scatter_${i}`, layout: this.bglSortScatter,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, bk.pIn), b(3, bk.vIn), b(4, bk.pOut), b(5, bk.vOut), b(6, this.sortCounts), b(7, this.sortBlockBase)],
        }));

        this.bgResample = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_resample_${i}`, layout: this.bglResample,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, bk.pIn), b(3, bk.vIn), b(4, bk.pOut), b(5, bk.vOut)],
        }));

        this.bgPortalEmit = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_portal_emit_${i}`, layout: this.bglPortalEmit,
            entries: [b(0, this.simUbo), b(1, this.pushBuf, 16), b(2, bk.pIn), b(3, bk.vIn)],
        }));

        this.bgPortalCompact = banks.map((bk, i) => dev.createBindGroup({
            label: `bg_portal_compact_${i}`, layout: this.bglPortalCompact,
            entries: [b(0, this.pushBuf, 16), b(1, bk.pIn), b(2, bk.vIn), b(3, bk.pOut), b(4, bk.vOut), b(5, this.sortCounts)],
        }));
    }

    // Accessors for Renderer
    getCurrentAirBuffer() { return this.airIdx === 0 ? this.gridAirB : this.gridAirA; }
    getAirBuffers()       { return [this.gridAirB, this.gridAirA]; } // indexed by airIdx (curr)
    getParticleBanks()    { return [{ pos: this.posAuxA, vel: this.velAuxA }, { pos: this.posAuxB, vel: this.velAuxB }]; }

    resetPushRing() {
        this._pushSlot = 0;
    }

    _allocPush(passParam, iterIdx, sorOmega, paramF) {
        const slot = this._pushSlot++;
        if (slot >= PUSH_MAX_SLOTS) {
            throw new Error(`SimPush ring overflow (${slot} >= ${PUSH_MAX_SLOTS})`);
        }
        const w = (slot * PUSH_STRIDE) >> 2;
        this._pushI32[w + 0] = passParam | 0;
        this._pushI32[w + 1] = iterIdx | 0;
        this._pushF32[w + 2] = sorOmega;
        this._pushF32[w + 3] = paramF;
        return slot * PUSH_STRIDE;
    }

    flushPushRing() {
        if (this._pushSlot > 0) {
            this.device.queue.writeBuffer(this.pushBuf, 0, this._pushCpu, 0, this._pushSlot * PUSH_STRIDE);
        }
    }

    writeSimUbo({
        numParticles, frameIdx, scenarioId, flags, dt, simTime,
        airCoupling, gravity, blastPosStrength, blastDirRadius,
        tool, massScale,
    }) {
        const u = this._uboU32;
        const f = this._uboF32;
        const tStride = computeThickStride(numParticles);
        const spacing = 0.0175 * Math.cbrt(Math.max(1e-5, massScale));

        u[0] = numParticles >>> 0;
        u[1] = frameIdx >>> 0;
        u[2] = scenarioId >>> 0;
        u[3] = flags >>> 0;

        f[4] = dt;
        f[5] = simTime;
        f[6] = airCoupling;
        f[7] = gravity;

        f[8]  = blastPosStrength[0]; f[9]  = blastPosStrength[1]; f[10] = blastPosStrength[2]; f[11] = blastPosStrength[3];
        f[12] = blastDirRadius[0];   f[13] = blastDirRadius[1];   f[14] = blastDirRadius[2];   f[15] = blastDirRadius[3];

        f[16] = tool.pos[0]; f[17] = tool.pos[1]; f[18] = tool.pos[2]; f[19] = tool.radius;
        f[20] = tool.vel[0]; f[21] = tool.vel[1]; f[22] = tool.vel[2]; f[23] = tool.strength;
        u[24] = tool.mode >>> 0; u[25] = tool.active >>> 0; u[26] = tool.invert >>> 0; u[27] = tool.preview >>> 0;

        f[28] = massScale;
        f[29] = tStride * massScale;
        u[30] = (tStride - 1) >>> 0;
        f[31] = spacing;

        f[32] = tool.hoseAnchor[0];  f[33] = tool.hoseAnchor[1];  f[34] = tool.hoseAnchor[2];  f[35] = tool.hoseAnchor[3];
        f[36] = tool.hoseCtrl[0];    f[37] = tool.hoseCtrl[1];    f[38] = tool.hoseCtrl[2];    f[39] = tool.hoseCtrl[3];
        f[40] = tool.hoseCtrlVel[0]; f[41] = tool.hoseCtrlVel[1]; f[42] = tool.hoseCtrlVel[2]; f[43] = tool.hoseCtrlVel[3];
        f[44] = tool.hoseCtrl2[0];   f[45] = tool.hoseCtrl2[1];   f[46] = tool.hoseCtrl2[2];   f[47] = tool.hoseCtrl2[3];

        this.device.queue.writeBuffer(this.simUbo, 0, this._uboBufCpu);
    }

    dispatchParticles(pass, count) {
        if (count <= 0) return;
        const totalWg = Math.ceil(count / SIM.WG_PARTICLE_X);
        if (totalWg <= SIM.PARTICLE_DISPATCH_X_STRIDE) {
            pass.dispatchWorkgroups(totalWg, 1, 1);
        } else {
            const wgY = Math.ceil(totalWg / SIM.PARTICLE_DISPATCH_X_STRIDE);
            pass.dispatchWorkgroups(SIM.PARTICLE_DISPATCH_X_STRIDE, wgY, 1);
        }
    }

    async reset(uboParams) {
        const targetN = clamp(uboParams.numParticles, this.minParticles, this.maxParticles);
        if (targetN > this.capacity) {
            await this.device.queue.onSubmittedWorkDone();
            const newCap = this._chooseTierCapacity(targetN);
            const bytes = newCap * 8;
            this.posAuxA.destroy(); this.velAuxA.destroy();
            this.posAuxB.destroy(); this.velAuxB.destroy();
            this.posAuxA = this.gpu.createBuffer(bytes, GPUBufferUsage.STORAGE, 'pos_aux_a');
            this.velAuxA = this.gpu.createBuffer(bytes, GPUBufferUsage.STORAGE, 'vel_aux_a');
            this.posAuxB = this.gpu.createBuffer(bytes, GPUBufferUsage.STORAGE, 'pos_aux_b');
            this.velAuxB = this.gpu.createBuffer(bytes, GPUBufferUsage.STORAGE, 'vel_aux_b');
            this.capacity = newCap;
            this._buildParticleBindGroups();
            if (this._onCapacityChanged) this._onCapacityChanged();
        }

        this.numParticles = targetN;
        this.massScale = SIM.REFERENCE_PARTICLES / Math.max(this.numParticles, 1);
        this.airIdx = 0;
        this.particleBank = 0;
        this.stepsSinceSort = 0;

        this.writeSimUbo({
            ...uboParams,
            numParticles: this.numParticles,
            massScale: this.massScale,
            flags: 0,
        });

        const enc = this.device.createCommandEncoder({ label: 'sim_reset' });
        // Zero all grid scratch & coarse MG buffers via built-in GPU clearBuffer
        enc.clearBuffer(this.p2gAccum);
        enc.clearBuffer(this.gridFluidVel);
        enc.clearBuffer(this.gridMacNew);
        enc.clearBuffer(this.gridPressureRhs);
        enc.clearBuffer(this.mgPCoarse);
        enc.clearBuffer(this.mgRhsCoarse);

        const gx = this.grid.GRID_X / SIM.WG_GRID_X;
        const gy = this.grid.GRID_Y / SIM.WG_GRID_Y;
        const gz = this.grid.GRID_Z / SIM.WG_GRID_Z;

        const pass = enc.beginComputePass({ label: 'init_grid_and_particles' });
        pass.setPipeline(this.pipeInitGrid);
        pass.setBindGroup(0, this.bgInitGrid);
        pass.dispatchWorkgroups(gx, gy, gz);

        pass.setPipeline(this.pipeInitParticles);
        pass.setBindGroup(0, this.bgInitParticles[0]);
        this.dispatchParticles(pass, this.numParticles);
        pass.end();

        this.device.queue.submit([enc.finish()]);
    }

    recordSort(enc, sortShift = SIM.DEFAULT_SORT_SHIFT, profiler = null) {
        const s = sortShift === 2 ? 2 : 1;
        const numBins = (this.grid.GRID_X >> s) * (this.grid.GRID_Y >> s) * (this.grid.GRID_Z >> s);
        const numBlocks = Math.floor(numBins / SIM.SORT_BLOCK_SIZE);
        if (numBlocks < 1) return;

        enc.clearBuffer(this.sortCounts, 0, numBins * 4);

        const offHist = this._allocPush(s, 0, 0, 0);
        const offTop  = this._allocPush(numBlocks, 0, 0, 0);
        const offScat = this._allocPush(s, 0, 0, 0);
        const bk = this.particleBank;

        const ts = profiler?.timestampWrites('sort');
        const pass = enc.beginComputePass(ts ? { label: 'spatial_sort', timestampWrites: ts } : { label: 'spatial_sort' });
        pass.setPipeline(this.pipeSortHist);
        pass.setBindGroup(0, this.bgSortHist[bk], [offHist]);
        this.dispatchParticles(pass, this.numParticles);

        pass.setPipeline(this.pipeSortScanBlk);
        pass.setBindGroup(0, this.bgSortScanBlk);
        pass.dispatchWorkgroups(numBlocks, 1, 1);

        pass.setPipeline(this.pipeSortScanTop);
        pass.setBindGroup(0, this.bgSortScanTop, [offTop]);
        pass.dispatchWorkgroups(1, 1, 1);

        pass.setPipeline(this.pipeSortScatter);
        pass.setBindGroup(0, this.bgSortScatter[bk], [offScat]);
        this.dispatchParticles(pass, this.numParticles);
        pass.end();

        this.particleBank ^= 1;
        this.stepsSinceSort = 0;
    }

    recordResample(enc, nNew) {
        const targetN = clamp(nNew, this.minParticles, this.capacity);
        if (targetN === this.numParticles) return;

        const nOld = this.numParticles;
        const newMassScale = this.massScale * (nOld / targetN);
        const spacing = 0.0175 * Math.cbrt(newMassScale);
        const jitterR = 0.38 * spacing;
        const off = this._allocPush(nOld, targetN, jitterR, 0.0);

        const pass = enc.beginComputePass({ label: 'resample_particles' });
        pass.setPipeline(this.pipeResample);
        pass.setBindGroup(0, this.bgResample[this.particleBank], [off]);
        this.dispatchParticles(pass, targetN);
        pass.end();

        this.particleBank ^= 1;
        this.numParticles = targetN;
        this.massScale = newMassScale;
    }

    async growAndResample(uboParams, nNew, preserveVerbatim = false) {
        const targetN = clamp(nNew, this.minParticles, this.maxParticles);
        if (targetN <= this.capacity) return;

        await this.device.queue.onSubmittedWorkDone();
        const newCap = this._chooseTierCapacity(targetN);
        const newBytes = newCap * 8;
        const srcBank = this.particleBank;
        const oldPosSrc  = srcBank === 0 ? this.posAuxA : this.posAuxB;
        const oldVelSrc  = srcBank === 0 ? this.velAuxA : this.velAuxB;
        const oldPosIdle = srcBank === 0 ? this.posAuxB : this.posAuxA;
        const oldVelIdle = srcBank === 0 ? this.velAuxB : this.velAuxA;

        // 1. Free inactive old bank FIRST to minimize peak VRAM
        oldPosIdle.destroy();
        oldVelIdle.destroy();

        // 2. Allocate destination bank at newCap
        const newPosDst = this.gpu.createBuffer(newBytes, GPUBufferUsage.STORAGE, 'pos_aux_grow_dst');
        const newVelDst = this.gpu.createBuffer(newBytes, GPUBufferUsage.STORAGE, 'vel_aux_grow_dst');

        const nOld = this.numParticles;
        const nOut = preserveVerbatim ? nOld : targetN;
        const newMassScale = preserveVerbatim ? this.massScale : this.massScale * (nOld / nOut);
        const jitterR = preserveVerbatim ? 0.0 : 0.38 * (0.0175 * Math.cbrt(newMassScale));

        this.writeSimUbo({ ...uboParams, numParticles: nOut, massScale: newMassScale, flags: 0 });
        this.resetPushRing();
        const off = this._allocPush(nOld, nOut, jitterR, 0.0);
        this.flushPushRing();

        const tmpBg = this.device.createBindGroup({
            layout: this.bglResample,
            entries: [
                { binding: 0, resource: { buffer: this.simUbo } },
                { binding: 1, resource: { buffer: this.pushBuf, offset: 0, size: 16 } },
                { binding: 2, resource: { buffer: oldPosSrc } },
                { binding: 3, resource: { buffer: oldVelSrc } },
                { binding: 4, resource: { buffer: newPosDst } },
                { binding: 5, resource: { buffer: newVelDst } },
            ],
        });

        const enc = this.device.createCommandEncoder({ label: 'grow_resample' });
        const pass = enc.beginComputePass();
        pass.setPipeline(this.pipeResample);
        pass.setBindGroup(0, tmpBg, [off]);
        this.dispatchParticles(pass, nOut);
        pass.end();
        this.device.queue.submit([enc.finish()]);
        await this.device.queue.onSubmittedWorkDone();

        // 3. Destroy old active bank and allocate partner bank
        oldPosSrc.destroy();
        oldVelSrc.destroy();
        const newPosPartner = this.gpu.createBuffer(newBytes, GPUBufferUsage.STORAGE, 'pos_aux_grow_partner');
        const newVelPartner = this.gpu.createBuffer(newBytes, GPUBufferUsage.STORAGE, 'vel_aux_grow_partner');

        this.posAuxA = newPosDst;
        this.velAuxA = newVelDst;
        this.posAuxB = newPosPartner;
        this.velAuxB = newVelPartner;
        this.particleBank = 0;
        this.capacity = newCap;
        if (!preserveVerbatim) {
            this.numParticles = nOut;
            this.massScale = newMassScale;
        }
        this._buildParticleBindGroups();
        if (this._onCapacityChanged) this._onCapacityChanged();
    }

    computeHoseEmitCount(strength, radius, dt = 1.0 / 120.0) {
        if (strength <= 0 || this.numParticles >= this.maxParticles) return 0;
        const kMaxTankVolumeRef = 22_000_000.0;
        const ms = Math.max(1e-5, this.massScale);
        const curVol = this.numParticles * ms;
        if (curVol >= kMaxTankVolumeRef) return 0;
        const rRatio = clamp(radius, 0.15, 2.0) / 0.55;
        const dtScale = clamp(dt * 120.0, 0.5, 2.5);
        const rawEmit = 28000.0 * dtScale * strength * rRatio * rRatio / ms;
        const desired = Math.round(clamp(rawEmit, 512, 250000));
        const roomN = this.maxParticles - this.numParticles;
        const roomVol = Math.floor(Math.max(0, (kMaxTankVolumeRef - curVol) / ms));
        return Math.min(desired, roomN, roomVol);
    }

    recordPortalEmit(enc, emitCount, jetSpeed) {
        if (emitCount <= 0 || this.numParticles + emitCount > this.capacity) return;
        const startIdx = this.numParticles;
        const off = this._allocPush(startIdx, emitCount, jetSpeed, 0.0);

        const pass = enc.beginComputePass({ label: 'portal_emit' });
        pass.setPipeline(this.pipePortalEmit);
        pass.setBindGroup(0, this.bgPortalEmit[this.particleBank], [off]);
        this.dispatchParticles(pass, emitCount);
        pass.end();

        this.numParticles += emitCount;
    }

    recordPortalCompact(enc) {
        const nIn = this.numParticles;
        enc.clearBuffer(this.sortCounts, 0, 4);

        const off = this._allocPush(nIn, 0, 0.0, 0.0);
        const pass = enc.beginComputePass({ label: 'portal_compact' });
        pass.setPipeline(this.pipePortalCompact);
        pass.setBindGroup(0, this.bgPortalCompact[this.particleBank], [off]);
        this.dispatchParticles(pass, nIn);
        pass.end();

        enc.copyBufferToBuffer(this.sortCounts, 0, this.pumpReadback, 0, 4);
        this.particleBank ^= 1;
        return true;
    }

    async readPumpSurvivedCount() {
        await this.pumpReadback.mapAsync(GPUMapMode.READ);
        let cnt = this.numParticles;
        try {
            const view = new Uint32Array(this.pumpReadback.getMappedRange(0, 4));
            cnt = clamp(view[0], 1, this.numParticles);
        } finally {
            this.pumpReadback.unmap();
        }
        return cnt;
    }

    setActiveParticlesAfterPump(nSurvived) {
        this.numParticles = clamp(nSurvived, 1, this.capacity);
    }

    recordStep(enc, { dt, sorOmega = 1.55, mgMode = 'w1', bgRaster, profiler = null }) {
        const g = this.grid;
        const gx = g.GRID_X / SIM.WG_GRID_X; // 24 desktop, 12 mobile
        const gy = g.GRID_Y / SIM.WG_GRID_Y; // 16 desktop, 8 mobile
        const gz = g.GRID_Z / SIM.WG_GRID_Z; // 32 desktop, 16 mobile
        const ai = this.airIdx;
        const bk = this.particleBank;
        const prof = !!(profiler && profiler.active);

        let pass = prof
            ? enc.beginComputePass({ label: 'p2g', timestampWrites: profiler.timestampWrites('p2g') })
            : enc.beginComputePass({ label: 'sim_step' });

        // 1. P2G scatter
        pass.setPipeline(this.pipeP2g);
        pass.setBindGroup(0, this.bgP2g[bk]);
        this.dispatchParticles(pass, this.numParticles);

        if (prof) {
            pass.end();
            pass = enc.beginComputePass({ label: 'grid_norm_air', timestampWrites: profiler.timestampWrites('grid_norm_air') });
        }

        // 2. Grid normalize + clear p2g_accum + semi-Lagrangian air advection
        pass.setPipeline(this.pipeNormAir);
        pass.setBindGroup(0, this.bgNormAir[ai]);
        pass.dispatchWorkgroups(gx, gy, gz);

        if (prof) {
            pass.end();
            pass = enc.beginComputePass({ label: 'press_div', timestampWrites: profiler.timestampWrites('press_div') });
        }

        // 3. Coupled fluid+air divergence & compressibility RHS
        pass.setPipeline(this.pipePressDiv);
        pass.setBindGroup(0, this.bgPressDiv[ai]);
        pass.dispatchWorkgroups(gx, gy, gz);

        if (prof) {
            pass.end();
            pass = enc.beginComputePass({ label: 'mg_wcycle', timestampWrites: profiler.timestampWrites('mg_wcycle') });
        }

        // 4. 4-Level Geometric Multigrid Variant C W-cycle (use ceil so mobile L3=12 dispatches 2 WG along X!)
        const wgLvl = (lvl) => [
            Math.ceil((g.GRID_X >> lvl) / SIM.WG_GRID_X),
            Math.ceil((g.GRID_Y >> lvl) / SIM.WG_GRID_Y),
            Math.ceil((g.GRID_Z >> lvl) / SIM.WG_GRID_Z),
        ];
        const smoothLvl = (lvl, sweeps) => {
            const [wx, wy, wz] = wgLvl(lvl);
            const off = this._allocPush(lvl, sweeps, sorOmega, 0.0);
            pass.setPipeline(this.pipeMgSmooth);
            pass.setBindGroup(0, this.bgMg, [off]);
            pass.dispatchWorkgroups(wx, wy, wz);
        };
        const restrictTo = (coarseLvl) => {
            const [wx, wy, wz] = wgLvl(coarseLvl);
            const off = this._allocPush(coarseLvl, 0, 0.0, 0.0);
            pass.setPipeline(this.pipeMgRestrict);
            pass.setBindGroup(0, this.bgMg, [off]);
            pass.dispatchWorkgroups(wx, wy, wz);
        };
        const prolongTo = (fineLvl) => {
            const [wx, wy, wz] = wgLvl(fineLvl);
            const off = this._allocPush(fineLvl, 0, 0.0, 0.0);
            pass.setPipeline(this.pipeMgProlong);
            pass.setBindGroup(0, this.bgMg, [off]);
            pass.dispatchWorkgroups(wx, wy, wz);
        };
        const coarseVCycle = () => {
            smoothLvl(1, 2);
            restrictTo(2);
            smoothLvl(2, 3);
            restrictTo(3);
            smoothLvl(3, 4);
            smoothLvl(3, 4);
            prolongTo(2);
            smoothLvl(2, 3);
            prolongTo(1);
            smoothLvl(1, 2);
        };

        smoothLvl(0, 2);
        restrictTo(1);
        coarseVCycle();
        if (mgMode !== 'v1') {
            coarseVCycle();
        }
        prolongTo(0);
        smoothLvl(0, 2);

        if (prof) {
            pass.end();
            pass = enc.beginComputePass({ label: 'project', timestampWrites: profiler.timestampWrites('project') });
        }

        // 5. Pressure projection + two-way fluid-air drag/compression coupling
        pass.setPipeline(this.pipeProject);
        pass.setBindGroup(0, this.bgProject[ai]);
        pass.dispatchWorkgroups(gx, gy, gz);

        if (prof) {
            pass.end();
            pass = enc.beginComputePass({ label: 'g2p_raster', timestampWrites: profiler.timestampWrites('g2p_raster') });
        }

        // 6. Mega-fused G2P + RK2 Advection + 8M Compute Rasterization
        const offG2p = this._allocPush(0, 0, Math.exp(-0.15 * dt), Math.exp(-1.5 * dt));
        pass.setPipeline(this.pipeG2p);
        pass.setBindGroup(0, this.bgG2p[bk], [offG2p]);
        pass.setBindGroup(1, bgRaster);
        this.dispatchParticles(pass, this.numParticles);

        pass.end();
        this.stepsSinceSort++;
    }

    advancePingPong() {
        this.airIdx ^= 1;
    }
}
