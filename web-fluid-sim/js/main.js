// =============================================================================
// WebGPU 8,000,000+ Particle Coupled Fluid + Compressible Air Pressure Sim
// 100% Pure-Shader Desktop FluidSim.app HUD Hit-Testing, Hover, Drag & Controls
// =============================================================================

import { GpuContext } from './gpu_context.js';
import { HardwareGrader } from './hardware_grader.js';
import {
    SIM,
    OrbitCamera,
    ElasticHoseSpring,
    clamp,
    effectiveToolMode,
    isApertureHardwareTool,
    internalToolFromUi,
    particleCountFromNorm,
    hudHasInvert,
    hudHasMedium,
    hudPanelH,
    hudParticlesY0,
    hudParticlesY1,
} from './hose_physics.js';
import { SimPipeline } from './sim_pipeline.js';
import { Renderer } from './renderer.js';

function normalize3(x, y, z) {
    const l = Math.hypot(x, y, z);
    return l > 1e-8 ? [x / l, y / l, z / l] : [0, -1, 0];
}

function makeDefaultTool() {
    return {
        pos: [3.0, 1.45, 2.0],
        radius: 0.55,
        vel: [0.0, 0.0, 0.0],
        strength: 0.0,
        mode: SIM.TOOL_STIR,
        active: 0,
        invert: 0,
        preview: 0,
        hoseAnchor: [3.0, SIM.DOMAIN_MAX_Y + 2.2, 2.0, 1.0],
        hoseCtrl: [3.0, 3.6, 2.0, 0.0],
        hoseCtrlVel: [0.0, 0.0, 0.0, 0.25],
        hoseCtrl2: [3.0, 4.9, 2.0, 0.0],
    };
}

function formatDesktopParticles(n) {
    if (n < 995_000) {
        return `${Math.max(1, Math.round(n / 1000))}K`;
    }
    const m = Math.max(n * 1e-6, 0.05);
    if (m >= 99.95) return `${Math.round(m)}M`;
    return `${m.toFixed(1)}M`;
}

function scenarioLabel(id) {
    if (id === SIM.SCENARIO_AIR_CANNON) return 'air_cannon';
    if (id === SIM.SCENARIO_PRESSURE_DROP) return 'pressure_drop';
    return 'dam_chamber';
}

function vizLabel(id) {
    if (id === SIM.VIZ_FLUID_ONLY) return 'Fluid';
    if (id === SIM.VIZ_AIR_VOLUME) return 'AirVolume';
    if (id === SIM.VIZ_PRESSURE_PARTICLES) return 'PressureParticles';
    return 'Combined';
}

function titleToolLabel(uiTool, hoseAir, invert) {
    if (uiTool === SIM.UI_TOOL_STIR) return 'Stir';
    if (uiTool === SIM.UI_TOOL_VORTEX) return invert ? 'Vortex(CCW)' : 'Vortex';
    if (uiTool === SIM.UI_TOOL_BLAST) return invert ? 'Suction' : 'Blast';
    if (hoseAir) return invert ? 'AirVacuum' : 'AirBlower';
    return invert ? 'Pump' : 'Hose';
}

// Exact 1:1 port of vulkan-fluid-sim/src/main.cpp logical-pixel HUD hit-testing
function hudHitTest(mx, my, hud) {
    if (!hud.showHud) return SIM.HUD_HOVER_NONE;
    if (
        hud.dropdownOpen &&
        mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
        my >= SIM.HUD_MENU_Y0 && my < SIM.HUD_MENU_Y0 + SIM.UI_TOOL_COUNT * SIM.HUD_MENU_ROW_H
    ) {
        const row = clamp(Math.floor((my - SIM.HUD_MENU_Y0) / SIM.HUD_MENU_ROW_H), 0, SIM.UI_TOOL_COUNT - 1);
        return SIM.HUD_HOVER_ITEM_0 + row;
    }
    if (mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
        my >= SIM.HUD_DROPDOWN_Y0 && my <= SIM.HUD_DROPDOWN_Y1) {
        return SIM.HUD_HOVER_DROPDOWN;
    }
    if (!hud.dropdownOpen) {
        if (mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
            my >= SIM.HUD_STRENGTH_Y0 && my <= SIM.HUD_STRENGTH_Y1) {
            return SIM.HUD_HOVER_STRENGTH;
        }
        if (mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
            my >= SIM.HUD_RADIUS_Y0 && my <= SIM.HUD_RADIUS_Y1) {
            return SIM.HUD_HOVER_RADIUS;
        }
        if (hudHasInvert(hud.uiTool) &&
            mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
            my >= SIM.HUD_INVERT_Y0 && my <= SIM.HUD_INVERT_Y1) {
            return SIM.HUD_HOVER_INVERT;
        }
        if (hudHasMedium(hud.uiTool) &&
            mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
            my >= SIM.HUD_MEDIUM_Y0 && my <= SIM.HUD_MEDIUM_Y1) {
            return SIM.HUD_HOVER_MEDIUM;
        }
        if (mx >= SIM.HUD_INNER_X0 && mx <= SIM.HUD_INNER_X1 &&
            my >= hudParticlesY0(hud.uiTool) && my <= hudParticlesY1(hud.uiTool)) {
            return SIM.HUD_HOVER_PARTICLES;
        }
    }
    return SIM.HUD_HOVER_NONE;
}

function hudInPanel(mx, my, hud) {
    if (!hud.showHud) return false;
    return mx >= SIM.HUD_PANEL_X && mx <= SIM.HUD_PANEL_X + SIM.HUD_PANEL_W &&
           my >= SIM.HUD_PANEL_Y && my <= SIM.HUD_PANEL_Y + hudPanelH(hud.uiTool);
}

function hudSliderNormFromX(mx) {
    return clamp((mx - SIM.HUD_TRACK_X0) / (SIM.HUD_TRACK_X1 - SIM.HUD_TRACK_X0), 0.0, 1.0);
}

class FluidApp {
    constructor() {
        this.canvas = document.getElementById('gpu-canvas');
        this.gpu = new GpuContext();
        this.cam = new OrbitCamera();
        this.hoseSpring = new ElasticHoseSpring();

        // Exact 1:1 Desktop FluidSim.app simulation & visual defaults
        this.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
        this.vizMode = SIM.VIZ_COMBINED;
        // Real-time 1.0x pacing: adaptive smoothed wall-clock dt clamped to [1/144, 1/55]
        // (60 Hz -> 1/60s = 1.0x real-time; 120 Hz -> 1/120s = 1.0x real-time; ?dt= pins fixed dt)
        this.dt = 1.0 / 60.0;
        this._emaStepDt = 1.0 / 60.0;
        this.fixedDt = null;
        this.gravity = -9.81;
        this.airCoupling = 1.0;
        this.pressureScale = 2.0;
        this.airOpacity = 1.55;
        this.sliceZ = 0.50;
        this.sorOmega = 1.55;
        this.mgMode = 'w1';
        this.sortEvery = SIM.DEFAULT_SORT_EVERY;
        this.sortShift = SIM.DEFAULT_SORT_SHIFT;
        this.dprCap = 2.0;
        this.maxPixels = 1920 * 1080;
        this.isMobileUI = false;
        this.touchMode = 'tool'; // Mobile 1-finger default: 'tool' (instant splash) or 'orbit'
        this._hudCssScale = 1.0;
        this._activePointers = new Map();
        this._pinchPrevDist = 0;
        this._pinchPrevMidX = 0;
        this._pinchPrevMidY = 0;
        this.grader = null;

        // Exact 1:1 Desktop HudUiState (rendered directly in fluid_composite.wgsl)
        this.hud = {
            showHud: true,
            isMobileUI: false,
            dropdownOpen: false,
            invertLatched: false,
            hoseAir: false,
            draggingStrength: false,
            draggingRadius: false,
            draggingParticles: false,
            hoverId: SIM.HUD_HOVER_NONE,
            uiTool: SIM.UI_TOOL_STIR,
            strength: 1.0,
            radius: 0.55,
            dpiScaleX100: 100,
            particles: 8_000_000,
            maxParticles: 64_000_000,
        };

        this.frameIdx = 0;
        this.simTime = 0.0;
        this.paused = false;
        this.stepOnceFlag = false;

        // Interactive pointer/keyboard flags
        this.orbitDrag = false;
        this.toolDrag = false;
        this.toolJustStarted = false;
        this.spaceBlast = false;
        this.xInvert = false;
        this.shiftHeld = false;
        this.altHeld = false;
        this.mouseX = 640;
        this.mouseY = 360;
        this.prevOrbitX = 0;
        this.prevOrbitY = 0;
        this.prevToolHit = [3.0, 1.45, 2.0];
        this.smoothToolVel = [0.0, 0.0, 0.0];
        this.apertureWasVisible = false;

        // Scripted tool override (for automated verification)
        this.scriptedTool = null;

        this.lastParticleDragMs = 0;
        this._busy = false;
        this._resetGen = 0;

        // Telemetry
        this.fps = 0;
        this.frameMs = 0;
        this.simTimePerSec = 0;
        this._fpsFrames = 0;
        this._simTimeWindow = 0;
        this._fpsLastTs = performance.now();
        this._lastFrameTs = performance.now();
        this._frameWaiters = [];
        this._pendingScreenshot = false;
        this.startupTimings = {};

        // Pre-allocated scratch objects to keep _frameLoop 100% zero-GC
        this._toolScratch = makeDefaultTool();
        this._renderToolScratch = makeDefaultTool();
        this._blastPosStrength = [3.0, 2.0, 2.0, 0.0];
        this._blastDirRadius = [0.0, -1.0, 0.0, 0.75];
        this._hudRenderScratch = { ...this.hud };
        this._simUboParamsScratch = {
            numParticles: 0, frameIdx: 0, scenarioId: 0, flags: 0,
            dt: this.dt, simTime: 0, airCoupling: 1.0, gravity: this.gravity,
            blastPosStrength: this._blastPosStrength, blastDirRadius: this._blastDirRadius,
            tool: this._toolScratch, massScale: 1.0,
        };
        this._renParamsScratch = {
            vizMode: 0, scenarioId: 0, numParticles: 0, maxParticles: 0, minParticles: SIM.PARTICLES_MIN,
            massScale: 1.0, simTime: 0, pressureScale: 2.0, airOpacity: 1.55,
            sliceZ: 0.5, blastPosStrength: this._blastPosStrength,
            tool: this._renderToolScratch, hud: this._hudRenderScratch,
        };
        this._stepParamsScratch = { dt: this.dt, sorOmega: this.sorOmega, mgMode: 'w1', bgRaster: null, profiler: null };
        this._renderCallScratch = { vizMode: 0, alreadyRasterized: true, hasTool: false, swapTextureView: null, profiler: null };
    }

    async start() {
        const loadingEl = document.getElementById('loading-overlay');
        const loadingText = document.getElementById('loading-status');
        const loadingBar = document.getElementById('loading-bar');
        const loadingBadge = document.getElementById('loading-count-badge');
        const errEl = document.getElementById('error-overlay');
        const errMsg = document.getElementById('error-message');

        const qs = new URLSearchParams(window.location.search);
        const previewLoading = qs.get('preview-loading') === '1';
        const dtParam = qs.get('dt');
        if (dtParam) {
            let parsedDt = NaN;
            if (dtParam.includes('/')) {
                const parts = dtParam.split('/');
                if (parts.length === 2) {
                    const num = Number(parts[0]);
                    const den = Number(parts[1]);
                    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
                        parsedDt = num / den;
                    }
                }
            } else {
                parsedDt = Number(dtParam);
            }
            if (Number.isFinite(parsedDt) && parsedDt > 0) {
                this.fixedDt = clamp(parsedDt, 1 / 240, 1 / 30);
                this.dt = this.fixedDt;
                this._emaStepDt = this.fixedDt;
            }
        }

        const setStage = (pct, msg) => {
            if (loadingText) loadingText.textContent = msg;
            if (loadingBar) loadingBar.style.setProperty('--progress', `${pct}%`);
        };

        try {
            const tStart = performance.now();
            setStage(18, 'INITIALIZING WEBGPU ADAPTER…');
            await this.gpu.init(this.canvas);
            const tGpu = performance.now();
            if (qs.get('profile') === '1' && this.gpu.profiler) {
                this.gpu.profiler.setEnabled(true);
            }

            // Configure hardware auto-grader & static tier BEFORE allocating buffers/textures
            const profile = this.gpu.hardwareProfile;
            this.grader = new HardwareGrader(profile);
            const initTier = this.grader.currentTier();
            this.isMobileUI = profile.isMobileUI;
            this.hud.isMobileUI = profile.isMobileUI;
            this.dprCap = initTier.dpr;
            this.maxPixels = profile.maxPixels;
            this.mgMode = initTier.mgMode;
            this.sortEvery = initTier.sortEvery;

            if (this.isMobileUI) {
                document.body.classList.add('is-mobile');
                this.hud.showHud = false; // Keep 3D tank unobstructed on phones; tap HUD to open
            }
            if (loadingBadge) {
                if (profile.shouldCalibrate && profile.isMobileUI) {
                    loadingBadge.textContent = 'CAL…';
                    loadingBadge.classList.add('loading-count-text');
                } else if (profile.initialParticles !== SIM.REFERENCE_PARTICLES) {
                    loadingBadge.textContent = formatDesktopParticles(profile.initialParticles);
                    loadingBadge.classList.add('loading-count-text');
                }
            }

            this._resizeCanvasToDisplay();

            // Create bind group layouts synchronously so Renderer & SimPipeline compile all 26 shaders in parallel!
            setStage(48, 'COMPILING 26 WGSL SHADERS…');
            this.renderer = new Renderer(this.gpu);
            this.renderer.createLayouts();
            this.sim = new SimPipeline(this.gpu);
            await Promise.all([
                this.renderer.init(this.canvas.width, this.canvas.height),
                this.sim.init(this.renderer.bglRaster),
            ]);
            const tPipes = performance.now();
            this.renderer.attachSim(this.sim);

            this.hud.particles = this.sim.numParticles;
            this.hud.maxParticles = this.sim.maxParticles;

            // Empirical 2-point affine offscreen GPU calibration (~250-450 ms, un-VSynced)
            const tCalStart = performance.now();
            if (profile.shouldCalibrate) {
                await this._runPreActivationCalibration(setStage, loadingBadge);
            } else {
                const reason = profile.userLocked ? 'url_particles' : (!profile.benchEnabled ? 'url_bench_off' : 'url_autograde_off');
                this.grader.markCalibrationSkipped(reason);
            }
            const tCalEnd = performance.now();

            setStage(92, `SEEDING ${formatDesktopParticles(this.hud.particles)} PARTICLES ON GPU…`);
            await this.resetSimulation();
            await this.gpu.device.queue.onSubmittedWorkDone();
            const tEnd = performance.now();
            this.startupTimings = {
                gpuInitMs: Number((tGpu - tStart).toFixed(1)),
                pipelinesParallelMs: Number((tPipes - tGpu).toFixed(1)),
                calibrationMs: Number((tCalEnd - tCalStart).toFixed(1)),
                resetMs: Number((tEnd - tCalEnd).toFixed(1)),
                totalStartupMs: Number((tEnd - tStart).toFixed(1)),
            };

            this._bindInput();
            this._bindMobileDock();
            this._updateDocumentTitle();
            this._updateMobileDock();
            this._exposeDebugApi();

            if (previewLoading) {
                setStage(68, 'COMPILING 26 WGSL SHADERS…');
            } else {
                setStage(100, `READY · ${formatDesktopParticles(this.sim.numParticles)} PARTICLES`);
                loadingEl.classList.add('fade-out');
                setTimeout(() => loadingEl.classList.add('hidden'), 150);
            }
            this._lastFrameTs = performance.now();
            this._fpsLastTs = this._lastFrameTs;
            requestAnimationFrame((ts) => this._frameLoop(ts));
        } catch (err) {
            console.error(err);
            loadingEl.classList.add('hidden');
            errMsg.textContent = err?.message || String(err);
            errEl.classList.remove('hidden');
        }
    }

    _resizeCanvasToDisplay() {
        const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
        const cssW = Math.max(2, this.canvas.clientWidth || window.innerWidth);
        const cssH = Math.max(2, this.canvas.clientHeight || window.innerHeight);
        let w = Math.round(cssW * dpr);
        let h = Math.round(cssH * dpr);
        const maxPixels = this.maxPixels || (1920 * 1080);
        if (w * h > maxPixels) {
            const s = Math.sqrt(maxPixels / (w * h));
            w = Math.max(2, Math.round(w * s));
            h = Math.max(2, Math.round(h * s));
        }
        w &= ~1;
        h &= ~1;
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
            if (this.renderer) {
                this.renderer.resize(w, h);
            }
        }
        // Keep desktop 1:1 (scale = 1.0); gracefully fit pure-shader HUD on narrow portrait mobile screens
        this._hudCssScale = this.isMobileUI ? clamp((cssW - 24) / 280.0, 0.72, 1.0) : 1.0;
        const scale = (this.canvas.width / Math.max(cssW, 1)) * this._hudCssScale;
        this.hud.dpiScaleX100 = clamp(Math.round(scale * 100), 50, 400);
    }

    async _runPreActivationCalibration(setStage, loadingBadge) {
        const profile = this.gpu.hardwareProfile;
        const bench = profile.bench;
        const dev = this.gpu.device;
        const profiler = this.gpu.profiler;
        const wasProfilerEnabled = !!(profiler && profiler.enabled);
        // Disable pass-splitting profiler during calibration so we measure exact unsplit production cost
        if (profiler && wasProfilerEnabled) profiler.setEnabled(false);

        const tCalStart = performance.now();
        const calDt = 1.0 / 60.0;
        const savedDt = this.dt;
        const savedScenario = this.scenarioId;
        const savedViz = this.vizMode;
        const savedHudParticles = this.hud.particles;
        const idleTool = makeDefaultTool();

        const makeBenchTex = () => dev.createTexture({
            label: 'calibration_offscreen_target',
            size: [this.canvas.width, this.canvas.height, 1],
            format: this.gpu.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });

        let benchTex = makeBenchTex();
        let benchView = benchTex.createView();

        const submitOffscreenFrame = (doRender, mgMode) => {
            this.simTime += calDt;
            const aspect = this.canvas.width / Math.max(this.canvas.height, 1);
            const flipZ = this.cam.position(aspect)[2] >= 0.5 * (SIM.DOMAIN_MIN_Z + SIM.DOMAIN_MAX_Z);
            const simFlags = (doRender ? SIM.SIM_FLAG_FUSED_RASTER : 0) | (flipZ ? SIM.SIM_FLAG_FLIP_Z_ORDER : 0);

            const uboParams = this._makeSimUboParams(idleTool, this.sim.massScale, simFlags);
            uboParams.dt = calDt;
            uboParams.numParticles = this.sim.numParticles;
            this.sim.writeSimUbo(uboParams);

            const rp = this._renParamsScratch;
            rp.vizMode = SIM.VIZ_COMBINED;
            rp.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
            rp.numParticles = this.sim.numParticles;
            rp.maxParticles = this.sim.maxParticles;
            rp.minParticles = this.sim.minParticles;
            rp.massScale = this.sim.massScale;
            rp.simTime = this.simTime;
            rp.pressureScale = this.pressureScale;
            rp.airOpacity = this.airOpacity;
            rp.sliceZ = this.sliceZ;
            rp.blastPosStrength = uboParams.blastPosStrength;
            rp.tool = idleTool;
            rp.hud = this.hud;
            this.renderer.uploadRenderUbo(this.cam, rp);

            this.sim.resetPushRing();
            const enc = dev.createCommandEncoder({ label: 'cal_frame' });
            if (doRender) {
                this.renderer.recordClearRasterBuffers(enc, null);
            }
            this._stepParamsScratch.dt = calDt;
            this._stepParamsScratch.sorOmega = this.sorOmega;
            this._stepParamsScratch.mgMode = mgMode;
            this._stepParamsScratch.bgRaster = this.renderer.bgRaster;
            this._stepParamsScratch.profiler = null;
            this.sim.recordStep(enc, this._stepParamsScratch);

            if (doRender) {
                this.renderer.recordRender(enc, {
                    vizMode: SIM.VIZ_COMBINED,
                    alreadyRasterized: true,
                    hasTool: false,
                    swapTextureView: benchView,
                    overrideTargetView: benchView,
                    profiler: null,
                });
            }
            this.sim.flushPushRing();
            dev.queue.submit([enc.finish()]);
            this.sim.advancePingPong();
            this.frameIdx++;
        };

        const measureBatchMs = async (frames, mgMode) => {
            const t0 = performance.now();
            for (let i = 0; i < frames; i++) {
                submitOffscreenFrame(true, mgMode);
            }
            await dev.queue.onSubmittedWorkDone();
            return (performance.now() - t0) / frames;
        };

        try {
            this.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
            this.vizMode = SIM.VIZ_COMBINED;
            this.dt = calDt;

            const nLo = bench.nLo;
            const nHi = bench.nHi;
            const probeMg = (profile.deviceClass === 'phone' || profile.deviceClass === 'tablet') ? 'v1' : 'w1';

            // Step 1: Warmup + Mid-Splash state at N_lo (4 sim steps + 2 full offscreen renders to warm Metal/DVFS)
            setStage(66, 'CALIBRATING GPU…');
            this.hud.particles = nLo;
            await this.resetSimulation();
            for (let i = 0; i < 4; i++) submitOffscreenFrame(false, probeMg);
            submitOffscreenFrame(true, probeMg);
            submitOffscreenFrame(true, probeMg);
            await dev.queue.onSubmittedWorkDone();

            // Step 2: Probe A at N_lo (K = 4 consecutive full sim+render frames, un-VSynced)
            setStage(72, `CALIBRATING GPU · ${formatDesktopParticles(nLo)}…`);
            let msLo = await measureBatchMs(4, probeMg);

            // Step 3: Optional Phone DPR step-down (1.50 -> 1.25) if fixed pixel cost is already tight
            if (profile.deviceClass === 'phone' && this.dprCap > bench.minCalDpr && msLo > bench.targetBudgetMs * 0.92) {
                this.dprCap = bench.minCalDpr;
                this._resizeCanvasToDisplay();
                benchTex.destroy();
                benchTex = makeBenchTex();
                benchView = benchTex.createView();
                // 1 warmup frame at new size + 3 timed frames
                submitOffscreenFrame(true, probeMg);
                await dev.queue.onSubmittedWorkDone();
                msLo = await measureBatchMs(3, probeMg);
            }

            const resampleForProbe = async (targetN) => {
                if (targetN > this.sim.capacity) {
                    const nextMs = this.sim.massScale * (this.sim.numParticles / targetN);
                    const uboGrow = this._makeSimUboParams(idleTool, nextMs, 0);
                    uboGrow.dt = calDt;
                    await this.sim.growAndResample(uboGrow, targetN, false);
                } else {
                    const nextMs = this.sim.massScale * (this.sim.numParticles / targetN);
                    const uboRes = this._makeSimUboParams(idleTool, nextMs, 0);
                    uboRes.dt = calDt;
                    uboRes.numParticles = targetN;
                    this.sim.writeSimUbo(uboRes);
                    this.sim.resetPushRing();
                    const enc = dev.createCommandEncoder({ label: 'cal_resample' });
                    this.sim.recordResample(enc, targetN);
                    this.sim.flushPushRing();
                    dev.queue.submit([enc.finish()]);
                }
            };

            // Step 4: Probe B at N_hi via instant GPU resample (<1 ms)
            let msHi = null;
            if (nHi > nLo && msLo < bench.targetBudgetMs * 1.15) {
                setStage(79, `CALIBRATING GPU · ${formatDesktopParticles(nHi)}…`);
                await resampleForProbe(nHi);
                // 1 warmup frame + K = 4 timed frames
                submitOffscreenFrame(true, probeMg);
                await dev.queue.onSubmittedWorkDone();
                msHi = await measureBatchMs(4, probeMg);
            }

            // Step 4b: Adaptive Probe C for fast GPUs (captures true post-SLC memory bandwidth curve!)
            let nProbeC = this.grader.chooseProbeC({ nLo, msLo, nHi, msHi });
            let msProbeC = null;
            if (nProbeC !== null) {
                setStage(86, `VERIFYING PEAK · ${formatDesktopParticles(nProbeC)}…`);
                await resampleForProbe(nProbeC);
                // 1 warmup frame + K = 4 timed frames
                submitOffscreenFrame(true, probeMg);
                await dev.queue.onSubmittedWorkDone();
                msProbeC = await measureBatchMs(4, probeMg);
            }

            // Step 5: Exact piecewise-linear anti-overshoot solve & lock (no upward runtime stepping!)
            const cal = this.grader.solveAndApplyCalibration({
                nLo,
                msLo,
                nHi,
                msHi,
                nProbeC,
                msProbeC,
                chosenDpr: this.dprCap,
                elapsedMs: performance.now() - tCalStart,
            });
            this.dprCap = cal.chosenDpr;
            this.mgMode = cal.chosenMgMode;
            this.sortEvery = cal.chosenSortEvery;
            this.hud.particles = cal.chosenParticles;
            this._resizeCanvasToDisplay();

            if (loadingBadge && cal.chosenParticles !== SIM.REFERENCE_PARTICLES) {
                loadingBadge.textContent = formatDesktopParticles(cal.chosenParticles);
                loadingBadge.classList.add('loading-count-text');
            }
        } catch (err) {
            console.warn('[Calibration] Fallback to static tier:', err);
            this.hud.particles = savedHudParticles;
            this.grader.markCalibrationSkipped('error');
        } finally {
            if (benchTex) benchTex.destroy();
            this.dt = savedDt;
            this.scenarioId = savedScenario;
            this.vizMode = savedViz;
            if (profiler && wasProfilerEnabled) {
                profiler.resetStats();
                profiler.setEnabled(true);
            }
        }
    }

    _applyHardwareTier(tier) {
        if (!tier) return;
        this.dprCap = tier.dpr;
        this.mgMode = tier.mgMode;
        this.sortEvery = tier.sortEvery;
        if (!this.grader.userLocked) {
            this.hud.particles = clamp(tier.particles, this.sim.minParticles, this.sim.maxParticles);
        }
        this._resizeCanvasToDisplay();
        this._updateMobileDock();
        this._updateDocumentTitle();
    }

    _makeSimUboParams(tool, massScale, flags = 0) {
        const blastPosStrength = this._blastPosStrength;
        const blastDirRadius = this._blastDirRadius;
        blastPosStrength[0] = 3.0; blastPosStrength[1] = 2.0; blastPosStrength[2] = 2.0; blastPosStrength[3] = 0.0;
        blastDirRadius[0] = 0.0; blastDirRadius[1] = -1.0; blastDirRadius[2] = 0.0; blastDirRadius[3] = 0.75;
        if (this.spaceBlast) {
            const aspect = this.canvas.width / Math.max(this.canvas.height, 1);
            const eye = this.cam.position(aspect);
            const d = normalize3(this.cam.target[0] - eye[0], this.cam.target[1] - eye[1], this.cam.target[2] - eye[2]);
            blastPosStrength[0] = 3.0 - d[0] * 0.4;
            blastPosStrength[1] = 2.6;
            blastPosStrength[2] = 2.0 - d[2] * 0.4;
            blastPosStrength[3] = 24.0 * this.hud.strength;
            blastDirRadius[0] = d[0] * 0.35;
            blastDirRadius[1] = -0.94;
            blastDirRadius[2] = d[2] * 0.35;
            blastDirRadius[3] = 0.78;
        }
        const out = this._simUboParamsScratch;
        out.numParticles = this.sim.numParticles;
        out.frameIdx = this.frameIdx;
        out.scenarioId = this.scenarioId;
        out.flags = flags;
        out.dt = this.dt;
        out.simTime = this.simTime;
        out.airCoupling = this.airCoupling;
        out.gravity = this.gravity;
        out.tool = tool;
        out.massScale = massScale;
        return out;
    }

    async resetSimulation() {
        this._resetGen++;
        this.frameIdx = 0;
        this.simTime = 0.0;
        this._simTimeWindow = 0.0;
        const idle = makeDefaultTool();
        const targetN = clamp(this.hud.particles, this.sim.minParticles, this.sim.maxParticles);
        const ms = SIM.REFERENCE_PARTICLES / Math.max(targetN, 1);
        await this.sim.reset({
            ...this._makeSimUboParams(idle, ms, 0),
            numParticles: targetN,
        });
        this.hud.particles = this.sim.numParticles;
        this._lastFrameTs = performance.now();
        this._updateDocumentTitle();
    }

    async _frameLoop(nowTs) {
        requestAnimationFrame((ts) => this._frameLoop(ts));
        if (this._busy) return;

        this._resizeCanvasToDisplay();

        const rawFrameMs = nowTs - this._lastFrameTs;
        const dtWall = clamp(rawFrameMs * 0.001, 1 / 240, 0.05);
        this._lastFrameTs = nowTs;

        if (this.fixedDt !== null) {
            this.dt = this.fixedDt;
        } else {
            if (!this.paused && !document.hidden && rawFrameMs > 0 && rawFrameMs <= 100) {
                const dtTarget = clamp(rawFrameMs * 0.001, 1 / 144, 1 / 55);
                this._emaStepDt = this._emaStepDt * 0.85 + dtTarget * 0.15;
            }
            this.dt = clamp(this._emaStepDt, 1 / 144, 1 / 55);
        }

        const cssW = Math.max(1, this.canvas.clientWidth || window.innerWidth);
        const cssH = Math.max(1, this.canvas.clientHeight || window.innerHeight);

        const invHud = 1.0 / Math.max(this._hudCssScale, 0.25);
        this.hud.hoverId = hudHitTest(this.mouseX * invHud, this.mouseY * invHud, this.hud);
        this._updateCursorStyle();

        const internalMode = internalToolFromUi(this.hud.uiTool, this.hud.hoseAir);
        const momentaryInvert = this.altHeld || this.xInvert;
        const invertFlag = (this.hud.invertLatched !== momentaryInvert) ? 1 : 0;
        const effToolPre = effectiveToolMode(internalMode, invertFlag);
        const allowLift = isApertureHardwareTool(effToolPre);

        let mx = this.mouseX;
        let my = this.mouseY;
        let activeDrag = this.toolDrag;
        let previewForce = false;

        if (this.scriptedTool) {
            mx = this.scriptedTool.nx * cssW;
            my = this.scriptedTool.ny * cssH;
            activeDrag = !!this.scriptedTool.active;
            previewForce = !!this.scriptedTool.preview;
        }

        const { hit, rayDir, overTank } = this.cam.raycastTankPlane(mx, my, cssW, cssH, allowLift);

        const tool = this._toolScratch;
        tool.mode = internalMode;
        tool.radius = this.hud.radius;
        tool.invert = invertFlag;
        tool.pos[0] = hit[0]; tool.pos[1] = hit[1]; tool.pos[2] = hit[2];
        tool.vel[0] = 0.0; tool.vel[1] = 0.0; tool.vel[2] = 0.0;
        tool.hoseAnchor[0] = 3.0; tool.hoseAnchor[1] = SIM.DOMAIN_MAX_Y + 2.2; tool.hoseAnchor[2] = 2.0; tool.hoseAnchor[3] = 1.0;
        tool.hoseCtrl[0] = 3.0; tool.hoseCtrl[1] = 3.6; tool.hoseCtrl[2] = 2.0; tool.hoseCtrl[3] = 0.0;
        tool.hoseCtrlVel[0] = 0.0; tool.hoseCtrlVel[1] = 0.0; tool.hoseCtrlVel[2] = 0.0; tool.hoseCtrlVel[3] = 0.25;
        tool.hoseCtrl2[0] = 3.0; tool.hoseCtrl2[1] = 4.9; tool.hoseCtrl2[2] = 2.0; tool.hoseCtrl2[3] = 0.0;

        const effTool = effectiveToolMode(tool.mode, tool.invert);
        const hoseDir = normalize3(rayDir[0] * 0.25, -0.95, rayDir[2] * 0.25);
        const blowerDir = normalize3(rayDir[0] * 0.45, Math.min(rayDir[1], -0.55), rayDir[2] * 0.45);
        const isAperture = isApertureHardwareTool(effTool);

        if (activeDrag) {
            if (this.toolJustStarted) {
                this.prevToolHit[0] = hit[0]; this.prevToolHit[1] = hit[1]; this.prevToolHit[2] = hit[2];
                this.smoothToolVel[0] = 0; this.smoothToolVel[1] = 0; this.smoothToolVel[2] = 0;
                this.toolJustStarted = false;
            } else {
                const invDt = 1.0 / dtWall;
                const rvx = (hit[0] - this.prevToolHit[0]) * invDt;
                const rvy = (hit[1] - this.prevToolHit[1]) * invDt;
                const rvz = (hit[2] - this.prevToolHit[2]) * invDt;
                this.smoothToolVel[0] = this.smoothToolVel[0] * 0.62 + rvx * 0.38;
                this.smoothToolVel[1] = this.smoothToolVel[1] * 0.62 + rvy * 0.38;
                this.smoothToolVel[2] = this.smoothToolVel[2] * 0.62 + rvz * 0.38;
                const spd = Math.hypot(this.smoothToolVel[0], this.smoothToolVel[1], this.smoothToolVel[2]);
                if (spd > 14.0) {
                    const sc = 14.0 / spd;
                    this.smoothToolVel[0] *= sc;
                    this.smoothToolVel[1] *= sc;
                    this.smoothToolVel[2] *= sc;
                }
                this.prevToolHit[0] = hit[0]; this.prevToolHit[1] = hit[1]; this.prevToolHit[2] = hit[2];
            }
            tool.active = 1;
            tool.preview = 1;
            tool.strength = this.hud.strength;
            if (isAperture) {
                const swayX = clamp(this.smoothToolVel[0] * 0.14, -0.75, 0.75);
                const swayZ = clamp(this.smoothToolVel[2] * 0.14, -0.75, 0.75);
                if (effTool === SIM.TOOL_AIRJET) {
                    tool.vel[0] = blowerDir[0] + swayX; tool.vel[1] = blowerDir[1]; tool.vel[2] = blowerDir[2] + swayZ;
                } else {
                    tool.vel[0] = (effTool === SIM.TOOL_HOSE ? hoseDir[0] : 0.0) + swayX;
                    tool.vel[1] = -0.95;
                    tool.vel[2] = (effTool === SIM.TOOL_HOSE ? hoseDir[2] : 0.0) + swayZ;
                }
            } else {
                tool.vel[0] = this.smoothToolVel[0]; tool.vel[1] = this.smoothToolVel[1]; tool.vel[2] = this.smoothToolVel[2];
            }
        } else {
            const decay = Math.exp(-9.0 * dtWall);
            this.smoothToolVel[0] *= decay;
            this.smoothToolVel[1] *= decay;
            this.smoothToolVel[2] *= decay;
            tool.active = 0;
            tool.strength = 0.0;
            tool.preview = previewForce ? 1 : 0;
            if (isAperture) {
                const swayX = clamp(this.smoothToolVel[0] * 0.14, -0.75, 0.75);
                const swayZ = clamp(this.smoothToolVel[2] * 0.14, -0.75, 0.75);
                if (effTool === SIM.TOOL_AIRJET) {
                    tool.vel[0] = blowerDir[0] + swayX; tool.vel[1] = blowerDir[1]; tool.vel[2] = blowerDir[2] + swayZ;
                } else {
                    tool.vel[0] = (effTool === SIM.TOOL_HOSE ? hoseDir[0] : 0.0) + swayX;
                    tool.vel[1] = -0.95;
                    tool.vel[2] = (effTool === SIM.TOOL_HOSE ? hoseDir[2] : 0.0) + swayZ;
                }
            }
        }

        // Tactile Aperture spring-mass ceiling drop-down + 2-node draping elastic hose (zero per-frame allocs!)
        const renderTool = this._renderToolScratch;
        renderTool.mode = tool.mode;
        renderTool.radius = tool.radius;
        renderTool.strength = tool.strength;
        renderTool.active = tool.active;
        renderTool.invert = tool.invert;
        renderTool.preview = tool.preview;
        renderTool.pos[0] = tool.pos[0]; renderTool.pos[1] = tool.pos[1]; renderTool.pos[2] = tool.pos[2];
        renderTool.vel[0] = tool.vel[0]; renderTool.vel[1] = tool.vel[1]; renderTool.vel[2] = tool.vel[2];
        for (let i = 0; i < 4; i++) {
            renderTool.hoseAnchor[i] = tool.hoseAnchor[i];
            renderTool.hoseCtrl[i] = tool.hoseCtrl[i];
            renderTool.hoseCtrlVel[i] = tool.hoseCtrlVel[i];
            renderTool.hoseCtrl2[i] = tool.hoseCtrl2[i];
        }
        const apertureVisible = isAperture && (tool.active !== 0 || tool.preview !== 0);
        if (apertureVisible) {
            if (!this.apertureWasVisible) {
                this.hoseSpring.resetForDrop(hit, renderTool.radius);
            }
            this.hoseSpring.updateInteractive(renderTool, tool, hit, effTool, this.scenarioId, dtWall);
        } else {
            this.hoseSpring.initialized = false;
        }
        this.apertureWasVisible = apertureVisible;

        const doStep = !this.paused || this.stepOnceFlag;
        this.stepOnceFlag = false;
        if (doStep) {
            this.simTime += this.dt;
            this._simTimeWindow += this.dt;
        }

        // Live zero-reset particle resolution scaling
        let doResampleInCmd = false;
        let resampleTarget = this.sim.numParticles;
        const desiredClamped = clamp(this.hud.particles, this.sim.minParticles, this.sim.maxParticles);
        if (desiredClamped !== this.sim.numParticles) {
            if (desiredClamped <= this.sim.capacity) {
                resampleTarget = desiredClamped;
                doResampleInCmd = true;
            } else if (!this.hud.draggingParticles || (nowTs - this.lastParticleDragMs) >= 120) {
                this._busy = true;
                try {
                    const nextMs = this.sim.massScale * (this.sim.numParticles / desiredClamped);
                    await this.sim.growAndResample(this._makeSimUboParams(tool, nextMs, 0), desiredClamped, false);
                } finally {
                    this._busy = false;
                }
                return;
            }
        }

        // Aperture Water Hose emission / Pump drain setup
        let hoseEmitCount = 0;
        if (doStep && !doResampleInCmd && tool.active && effTool === SIM.TOOL_HOSE) {
            hoseEmitCount = this.sim.computeHoseEmitCount(tool.strength, tool.radius, this.dt);
            if (hoseEmitCount > 0) {
                const needed = this.sim.numParticles + hoseEmitCount;
                if (needed > this.sim.capacity) {
                    this._busy = true;
                    try {
                        await this.sim.growAndResample(this._makeSimUboParams(tool, this.sim.massScale, 0), needed, true);
                    } finally {
                        this._busy = false;
                    }
                    return;
                }
            }
        }
        const pumpActive = doStep && !doResampleInCmd && tool.active !== 0 &&
            effTool === SIM.TOOL_PUMP && this.sim.numParticles > SIM.PUMP_MIN_PARTICLES;

        const effectiveMs = doResampleInCmd
            ? this.sim.massScale * (this.sim.numParticles / resampleTarget)
            : this.sim.massScale;
        const postEmitN = doResampleInCmd ? resampleTarget : (this.sim.numParticles + hoseEmitCount);
        const aspect = this.canvas.width / Math.max(this.canvas.height, 1);
        const flipZ = this.cam.position(aspect)[2] >= 0.5 * (SIM.DOMAIN_MIN_Z + SIM.DOMAIN_MAX_Z);
        const simFlags = (doStep ? SIM.SIM_FLAG_FUSED_RASTER : 0) | (flipZ ? SIM.SIM_FLAG_FLIP_Z_ORDER : 0);

        const uboParams = this._makeSimUboParams(tool, effectiveMs, simFlags);
        uboParams.numParticles = postEmitN;
        this.sim.writeSimUbo(uboParams);

        // Pass effective invert state to pure-shader HUD pill display (zero per-frame allocs!)
        const hudRender = this._hudRenderScratch;
        hudRender.showHud = this.hud.showHud;
        hudRender.isMobileUI = this.isMobileUI;
        hudRender.dropdownOpen = this.hud.dropdownOpen;
        hudRender.invertLatched = invertFlag !== 0;
        hudRender.hoseAir = this.hud.hoseAir;
        hudRender.draggingStrength = this.hud.draggingStrength;
        hudRender.draggingRadius = this.hud.draggingRadius;
        hudRender.draggingParticles = this.hud.draggingParticles;
        hudRender.hoverId = this.hud.hoverId;
        hudRender.uiTool = this.hud.uiTool;
        hudRender.strength = this.hud.strength;
        hudRender.radius = this.hud.radius;
        hudRender.dpiScaleX100 = this.hud.dpiScaleX100;
        hudRender.particles = this.hud.draggingParticles ? this.hud.particles : postEmitN;
        hudRender.maxParticles = this.hud.maxParticles;

        const rp = this._renParamsScratch;
        rp.vizMode = this.vizMode;
        rp.scenarioId = this.scenarioId;
        rp.numParticles = postEmitN;
        rp.maxParticles = this.sim.maxParticles;
        rp.minParticles = this.sim.minParticles;
        rp.massScale = effectiveMs;
        rp.simTime = this.simTime;
        rp.pressureScale = this.pressureScale;
        rp.airOpacity = this.airOpacity;
        rp.sliceZ = this.sliceZ;
        rp.blastPosStrength = uboParams.blastPosStrength;
        rp.tool = renderTool;
        rp.hud = hudRender;
        this.renderer.uploadRenderUbo(this.cam, rp);

        this.sim.resetPushRing();
        const profiler = this.gpu.profiler;
        if (profiler) profiler.beginFrame();
        const enc = this.gpu.device.createCommandEncoder({ label: 'frame' });
        let pumpCopied = false;

        if (doStep) {
            const doSort = !doResampleInCmd && !pumpActive && this.sortEvery > 0 &&
                this.frameIdx >= 16 && ((this.frameIdx - 16) % this.sortEvery === 0);

            if (doResampleInCmd) {
                this.sim.recordResample(enc, resampleTarget);
            } else if (doSort) {
                this.sim.recordSort(enc, this.sortShift, profiler);
            }
            if (hoseEmitCount > 0) {
                this.sim.recordPortalEmit(enc, hoseEmitCount, 5.5 + 2.8 * tool.strength);
                this.hud.particles = this.sim.numParticles;
            }

            this.renderer.recordClearRasterBuffers(enc, profiler);
            this._stepParamsScratch.dt = this.dt;
            this._stepParamsScratch.sorOmega = this.sorOmega;
            this._stepParamsScratch.mgMode = this.mgMode;
            this._stepParamsScratch.bgRaster = this.renderer.bgRaster;
            this._stepParamsScratch.profiler = profiler;
            this.sim.recordStep(enc, this._stepParamsScratch);

            if (pumpActive) {
                pumpCopied = this.sim.recordPortalCompact(enc);
            }
        } else if (doResampleInCmd) {
            this.sim.recordResample(enc, resampleTarget);
        }

        const swapView = this.gpu.context.getCurrentTexture().createView();
        this._renderCallScratch.vizMode = this.vizMode;
        this._renderCallScratch.alreadyRasterized = doStep;
        this._renderCallScratch.hasTool = (renderTool.active !== 0 || renderTool.preview !== 0 || uboParams.blastPosStrength[3] > 0.01);
        this._renderCallScratch.swapTextureView = swapView;
        this._renderCallScratch.profiler = profiler;
        this.renderer.recordRender(enc, this._renderCallScratch);

        if (profiler) profiler.resolve(enc);
        this.sim.flushPushRing();
        this.gpu.device.queue.submit([enc.finish()]);
        if (profiler) profiler.afterSubmit();

        if (pumpCopied) {
            const gen = this._resetGen;
            this._busy = true;
            try {
                const survived = await this.sim.readPumpSurvivedCount();
                if (gen === this._resetGen) {
                    this.sim.setActiveParticlesAfterPump(survived);
                    if (!this.hud.draggingParticles) {
                        this.hud.particles = survived;
                    }
                }
            } finally {
                this._busy = false;
            }
        }

        if (this._pendingScreenshot) {
            this._pendingScreenshot = false;
            this._downloadCanvasPng();
        }

        if (doStep) {
            this.sim.advancePingPong();
            this.frameIdx++;
        }

        // Active closed-loop hardware grading (skips paused/hidden/interactive drag/hose frames!)
        if (this.grader) {
            const skipGrade = this.paused || document.hidden || this.orbitDrag || this.toolDrag ||
                this.hud.draggingParticles || hoseEmitCount > 0 || pumpActive || this.frameIdx < 20;
            const gpuMs = (profiler && profiler.enabled) ? profiler.getSummary().totalAvgMs : 0;
            const nextTier = this.grader.observeFrame(rawFrameMs, { nowMs: nowTs, skip: skipGrade, gpuMs });
            if (nextTier) {
                this._applyHardwareTier(nextTier);
            }
        }

        // FPS & titlebar telemetry update (4 Hz — exact desktop FluidSim.app style)
        this._fpsFrames++;
        const elapsed = nowTs - this._fpsLastTs;
        if (elapsed >= 250) {
            this.fps = (this._fpsFrames * 1000) / elapsed;
            this.frameMs = elapsed / this._fpsFrames;
            this.simTimePerSec = (this._simTimeWindow * 1000) / elapsed;
            this._fpsFrames = 0;
            this._simTimeWindow = 0;
            this._fpsLastTs = nowTs;
            this._updateDocumentTitle();
            if (this.isMobileUI) this._updateMobileDock();
        }

        if (this._frameWaiters.length > 0) {
            const rem = [];
            for (const w of this._frameWaiters) {
                w.left--;
                if (w.left <= 0) w.resolve();
                else rem.push(w);
            }
            this._frameWaiters = rem;
        }
    }

    _updateCursorStyle() {
        const h = this.hud.hoverId;
        if (this.hud.draggingStrength || this.hud.draggingRadius || this.hud.draggingParticles) {
            this.canvas.style.cursor = 'ew-resize';
        } else if (this.orbitDrag) {
            this.canvas.style.cursor = 'grabbing';
        } else if (this.toolDrag) {
            this.canvas.style.cursor = 'crosshair';
        } else if (h === SIM.HUD_HOVER_STRENGTH || h === SIM.HUD_HOVER_RADIUS || h === SIM.HUD_HOVER_PARTICLES) {
            this.canvas.style.cursor = 'ew-resize';
        } else if (h !== SIM.HUD_HOVER_NONE) {
            this.canvas.style.cursor = 'pointer';
        } else if (hudInPanel(this.mouseX / Math.max(this._hudCssScale, 0.25), this.mouseY / Math.max(this._hudCssScale, 0.25), this.hud)) {
            this.canvas.style.cursor = 'default';
        } else {
            this.canvas.style.cursor = this.shiftHeld ? 'grab' : 'crosshair';
        }
    }

    _downloadCanvasPng() {
        const a = document.createElement('a');
        a.download = `webgpu-fluid-${this.frameIdx}.png`;
        a.href = this.canvas.toDataURL('image/png');
        a.click();
    }

    _updateDocumentTitle() {
        const inv = this.hud.invertLatched !== (this.altHeld || this.xInvert);
        const fpsStr = this.fps > 0 ? `${this.fps.toFixed(1)} FPS (${this.frameMs.toFixed(1)} ms)` : '-- FPS';
        document.title = `FluidSim WebGPU | ${scenarioLabel(this.scenarioId)} | ${vizLabel(this.vizMode)} | ${fpsStr} | ${formatDesktopParticles(this.sim.numParticles)} | Tool: ${titleToolLabel(this.hud.uiTool, this.hud.hoseAir, inv)} | AirOp: ${this.airOpacity.toFixed(2)} | Coupling: ${this.airCoupling.toFixed(1)}`;
    }

    _bindMobileDock() {
        const btnTool = document.getElementById('mb-tool');
        const btnInvert = document.getElementById('mb-invert');
        const btnMedium = document.getElementById('mb-medium');
        const btnHud = document.getElementById('mb-hud');
        const btnTouch = document.getElementById('mb-touch');
        const btnScene = document.getElementById('mb-scene');
        const btnReset = document.getElementById('mb-reset');

        if (btnTool) {
            btnTool.addEventListener('click', () => {
                this.hud.uiTool = (this.hud.uiTool + 1) % SIM.UI_TOOL_COUNT;
                this.hud.dropdownOpen = false;
                this._updateDocumentTitle();
                this._updateMobileDock();
            });
        }
        if (btnInvert) {
            btnInvert.addEventListener('click', () => {
                if (!hudHasInvert(this.hud.uiTool)) return;
                this.hud.invertLatched = !this.hud.invertLatched;
                this._updateDocumentTitle();
                this._updateMobileDock();
            });
        }
        if (btnMedium) {
            btnMedium.addEventListener('click', () => {
                if (!hudHasMedium(this.hud.uiTool)) return;
                this.hud.hoseAir = !this.hud.hoseAir;
                this._updateDocumentTitle();
                this._updateMobileDock();
            });
        }
        if (btnHud) {
            btnHud.addEventListener('click', () => {
                this.hud.showHud = !this.hud.showHud;
                if (!this.hud.showHud) this.hud.dropdownOpen = false;
                this._updateMobileDock();
            });
        }
        if (btnTouch) {
            btnTouch.addEventListener('click', () => {
                this.touchMode = this.touchMode === 'tool' ? 'orbit' : 'tool';
                this._updateMobileDock();
            });
        }
        if (btnScene) {
            btnScene.addEventListener('click', () => {
                this.scenarioId = (this.scenarioId + 1) % 3;
                this.resetSimulation();
                this._updateMobileDock();
            });
        }
        if (btnReset) {
            btnReset.addEventListener('click', () => {
                this.resetSimulation();
            });
        }
    }

    _updateMobileDock() {
        if (!this.isMobileUI) return;
        const badge = document.getElementById('mobile-grade-badge');
        const fpsEl = document.getElementById('mobile-fps-badge');
        const btnTool = document.getElementById('mb-tool');
        const btnInvert = document.getElementById('mb-invert');
        const btnMedium = document.getElementById('mb-medium');
        const btnHud = document.getElementById('mb-hud');
        const btnTouch = document.getElementById('mb-touch');
        const btnScene = document.getElementById('mb-scene');

        if (badge && this.sim) {
            const pStr = formatDesktopParticles(this.sim.numParticles);
            const gState = this.grader
                ? (this.grader.userLocked
                    ? 'USER'
                    : (this.grader.thermalThrottled
                        ? 'THRM'
                        : (this.grader.calibrated ? 'CAL' : (this.grader.enabled ? 'AUTO' : 'FIXED'))))
                : 'AUTO';
            const mgTag = this.mgMode.toUpperCase();
            badge.textContent = `${pStr} · ${gState} · ${mgTag}`;
        }
        if (fpsEl) {
            fpsEl.textContent = this.fps > 0 ? `${Math.round(this.fps)} FPS` : '-- FPS';
        }
        const uiTool = this.hud.uiTool;
        const hasInv = hudHasInvert(uiTool);
        const hasMed = hudHasMedium(uiTool);
        const inv = this.hud.invertLatched !== (this.altHeld || this.xInvert);

        if (btnTool) {
            const toolName = uiTool === SIM.UI_TOOL_VORTEX
                ? 'VORTEX'
                : (uiTool === SIM.UI_TOOL_BLAST ? 'BLAST' : (uiTool === SIM.UI_TOOL_HOSE ? 'HOSE' : 'STIR'));
            btnTool.textContent = `TOOL: ${toolName}`;
        }
        if (btnInvert) {
            btnInvert.disabled = !hasInv;
            btnInvert.classList.toggle('mb-btn-disabled', !hasInv);
            btnInvert.classList.toggle('mb-btn-invert-on', hasInv && inv);
            btnInvert.setAttribute('aria-pressed', hasInv && inv ? 'true' : 'false');
            if (!hasInv) {
                btnInvert.textContent = 'MODE: --';
            } else if (uiTool === SIM.UI_TOOL_VORTEX) {
                btnInvert.textContent = inv ? 'CCW' : 'CW';
            } else if (uiTool === SIM.UI_TOOL_BLAST) {
                btnInvert.textContent = inv ? 'SUCTION' : 'BLAST';
            } else if (this.hud.hoseAir) {
                btnInvert.textContent = inv ? 'SUCK' : 'BLOW';
            } else {
                btnInvert.textContent = inv ? 'PUMP' : 'POUR';
            }
        }
        if (btnMedium) {
            btnMedium.disabled = !hasMed;
            btnMedium.classList.toggle('mb-btn-disabled', !hasMed);
            btnMedium.classList.toggle('mb-btn-active', hasMed && this.hud.hoseAir);
            btnMedium.setAttribute('aria-pressed', hasMed && this.hud.hoseAir ? 'true' : 'false');
            btnMedium.textContent = !hasMed ? 'MED: --' : (this.hud.hoseAir ? 'AIR' : 'WATER');
        }
        if (btnHud) {
            btnHud.classList.toggle('mb-btn-active', !!this.hud.showHud);
            btnHud.setAttribute('aria-pressed', this.hud.showHud ? 'true' : 'false');
        }
        if (btnTouch) {
            btnTouch.textContent = this.touchMode === 'tool' ? 'TOUCH: TOOL' : 'TOUCH: ORBIT';
            btnTouch.classList.toggle('mb-btn-active', this.touchMode === 'tool');
        }
        if (btnScene) {
            btnScene.textContent = this.scenarioId === SIM.SCENARIO_AIR_CANNON
                ? 'CANNON'
                : (this.scenarioId === SIM.SCENARIO_PRESSURE_DROP ? 'DROP' : 'DAM');
        }
    }

    // -------------------------------------------------------------------------
    // Desktop Mouse + Mobile Multi-Touch (1-Finger Tool/Orbit, 2-Finger Pinch/Orbit)
    // -------------------------------------------------------------------------
    _bindInput() {
        const c = this.canvas;
        c.addEventListener('contextmenu', (e) => e.preventDefault());

        const hudCoords = (mx, my) => {
            const inv = 1.0 / Math.max(this._hudCssScale, 0.25);
            return [mx * inv, my * inv];
        };

        const handleHudDown = (hx, hy) => {
            const hit = hudHitTest(hx, hy, this.hud);
            if (hit === SIM.HUD_HOVER_DROPDOWN) {
                this.hud.dropdownOpen = !this.hud.dropdownOpen;
                return true;
            }
            if (hit >= SIM.HUD_HOVER_ITEM_0 && hit <= SIM.HUD_HOVER_ITEM_3) {
                this.hud.uiTool = hit - SIM.HUD_HOVER_ITEM_0;
                this.hud.dropdownOpen = false;
                this._updateDocumentTitle();
                this._updateMobileDock();
                return true;
            }
            if (hit === SIM.HUD_HOVER_STRENGTH) {
                this.hud.draggingStrength = true;
                const t = hudSliderNormFromX(hx);
                this.hud.strength = SIM.TOOL_STRENGTH_MIN + t * (SIM.TOOL_STRENGTH_MAX - SIM.TOOL_STRENGTH_MIN);
                return true;
            }
            if (hit === SIM.HUD_HOVER_RADIUS) {
                this.hud.draggingRadius = true;
                const t = hudSliderNormFromX(hx);
                this.hud.radius = SIM.TOOL_RADIUS_MIN + t * (SIM.TOOL_RADIUS_MAX - SIM.TOOL_RADIUS_MIN);
                return true;
            }
            if (hit === SIM.HUD_HOVER_INVERT) {
                this.hud.invertLatched = !this.hud.invertLatched;
                this._updateDocumentTitle();
                this._updateMobileDock();
                return true;
            }
            if (hit === SIM.HUD_HOVER_MEDIUM) {
                this.hud.hoseAir = !this.hud.hoseAir;
                this._updateDocumentTitle();
                this._updateMobileDock();
                return true;
            }
            if (hit === SIM.HUD_HOVER_PARTICLES) {
                this.hud.draggingParticles = true;
                const t = hudSliderNormFromX(hx);
                this.hud.particles = particleCountFromNorm(t, this.sim.maxParticles, this.sim.minParticles);
                this.lastParticleDragMs = performance.now();
                if (this.grader) this.grader.lockByUser();
                this._updateMobileDock();
                return true;
            }
            if (this.hud.dropdownOpen) {
                this.hud.dropdownOpen = false;
                return true;
            }
            return hudInPanel(hx, hy, this.hud);
        };

        c.addEventListener('pointerdown', (e) => {
            const rect = c.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;
            try { c.setPointerCapture(e.pointerId); } catch {}

            if (e.pointerType === 'touch') {
                this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (this._activePointers.size >= 2) {
                    // 2-finger gesture ALWAYS performs Pinch-to-Zoom + 2-finger Orbit
                    this.toolDrag = false;
                    this.orbitDrag = false;
                    this.hud.draggingStrength = false;
                    this.hud.draggingRadius = false;
                    this.hud.draggingParticles = false;
                    const pts = Array.from(this._activePointers.values());
                    this._pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                    this._pinchPrevMidX = 0.5 * (pts[0].x + pts[1].x);
                    this._pinchPrevMidY = 0.5 * (pts[0].y + pts[1].y);
                    return;
                }
                const [hx, hy] = hudCoords(this.mouseX, this.mouseY);
                if (!handleHudDown(hx, hy)) {
                    if (this.touchMode === 'tool') {
                        this.toolDrag = true;
                        this.toolJustStarted = true;
                    } else {
                        this.orbitDrag = true;
                        this.prevOrbitX = e.clientX;
                        this.prevOrbitY = e.clientY;
                    }
                }
                this.hud.hoverId = hudHitTest(hx, hy, this.hud);
                this._updateCursorStyle();
                return;
            }

            // Desktop mouse pointer: Left-Drag = 3D Tool (outside HUD); Right-Drag / Shift+Left-Drag = Orbit camera
            const [hx, hy] = hudCoords(this.mouseX, this.mouseY);
            if (e.button === 0 && !e.shiftKey) {
                if (!handleHudDown(hx, hy)) {
                    this.toolDrag = true;
                    this.toolJustStarted = true;
                }
            } else if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
                this.hud.dropdownOpen = false;
                this.orbitDrag = true;
                this.prevOrbitX = e.clientX;
                this.prevOrbitY = e.clientY;
            }
            this.hud.hoverId = hudHitTest(hx, hy, this.hud);
            this._updateCursorStyle();
        });

        c.addEventListener('pointermove', (e) => {
            const rect = c.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;

            if (e.pointerType === 'touch' && this._activePointers.has(e.pointerId)) {
                this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (this._activePointers.size >= 2) {
                    const pts = Array.from(this._activePointers.values());
                    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                    const midX = 0.5 * (pts[0].x + pts[1].x);
                    const midY = 0.5 * (pts[0].y + pts[1].y);
                    if (this._pinchPrevDist > 10 && dist > 10) {
                        const ratio = this._pinchPrevDist / dist;
                        this.cam.distance = clamp(this.cam.distance * ratio, 3.0, 24.0);
                    }
                    const dx = midX - this._pinchPrevMidX;
                    const dy = midY - this._pinchPrevMidY;
                    this.cam.yawDeg -= dx * 0.32;
                    this.cam.pitchDeg = clamp(this.cam.pitchDeg + dy * 0.32, -80.0, 80.0);
                    this._pinchPrevDist = dist;
                    this._pinchPrevMidX = midX;
                    this._pinchPrevMidY = midY;
                    return;
                }
            }

            const [hx, hy] = hudCoords(this.mouseX, this.mouseY);
            if (this.hud.draggingStrength) {
                const t = hudSliderNormFromX(hx);
                this.hud.strength = SIM.TOOL_STRENGTH_MIN + t * (SIM.TOOL_STRENGTH_MAX - SIM.TOOL_STRENGTH_MIN);
            } else if (this.hud.draggingRadius) {
                const t = hudSliderNormFromX(hx);
                this.hud.radius = SIM.TOOL_RADIUS_MIN + t * (SIM.TOOL_RADIUS_MAX - SIM.TOOL_RADIUS_MIN);
            } else if (this.hud.draggingParticles) {
                const t = hudSliderNormFromX(hx);
                this.hud.particles = particleCountFromNorm(t, this.sim.maxParticles, this.sim.minParticles);
                this.lastParticleDragMs = performance.now();
                if (this.grader) this.grader.lockByUser();
                this._updateMobileDock();
            } else if (this.orbitDrag) {
                const dx = e.clientX - this.prevOrbitX;
                const dy = e.clientY - this.prevOrbitY;
                this.prevOrbitX = e.clientX;
                this.prevOrbitY = e.clientY;
                this.cam.yawDeg -= dx * 0.35;
                this.cam.pitchDeg = clamp(this.cam.pitchDeg + dy * 0.35, -80.0, 80.0);
            }
            this.hud.hoverId = hudHitTest(hx, hy, this.hud);
            this._updateCursorStyle();
        });

        const endPointer = (e) => {
            if (e && e.pointerType === 'touch') {
                this._activePointers.delete(e.pointerId);
                if (this._activePointers.size >= 2) {
                    const pts = Array.from(this._activePointers.values());
                    this._pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                    this._pinchPrevMidX = 0.5 * (pts[0].x + pts[1].x);
                    this._pinchPrevMidY = 0.5 * (pts[0].y + pts[1].y);
                    return;
                }
            }
            this.orbitDrag = false;
            this.toolDrag = false;
            this.hud.draggingStrength = false;
            this.hud.draggingRadius = false;
            this.hud.draggingParticles = false;
            this._updateCursorStyle();
        };
        c.addEventListener('pointerup', endPointer);
        c.addEventListener('pointercancel', endPointer);
        window.addEventListener('pointerup', endPointer);

        c.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) / 120;
            this.cam.distance = clamp(this.cam.distance + delta * 0.65, 3.0, 24.0);
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;
            if (e.repeat && !['ArrowUp', 'ArrowDown', 'Equal', 'Minus', 'BracketLeft', 'BracketRight'].includes(e.code)) return;

            switch (e.code) {
                case 'Escape':
                    if (this.hud.dropdownOpen) this.hud.dropdownOpen = false;
                    break;
                case 'Space':
                    e.preventDefault();
                    this.spaceBlast = true;
                    break;
                case 'KeyX':
                    this.xInvert = true;
                    this._updateDocumentTitle();
                    this._updateMobileDock();
                    break;
                case 'AltLeft':
                case 'AltRight':
                    this._updateDocumentTitle();
                    this._updateMobileDock();
                    break;
                case 'KeyT':
                    this.hud.uiTool = (this.hud.uiTool + 1) % SIM.UI_TOOL_COUNT;
                    this._updateDocumentTitle();
                    this._updateMobileDock();
                    break;
                case 'KeyM':
                    this.hud.hoseAir = !this.hud.hoseAir;
                    this._updateDocumentTitle();
                    this._updateMobileDock();
                    break;
                case 'KeyH':
                    this.hud.showHud = !this.hud.showHud;
                    if (!this.hud.showHud) this.hud.dropdownOpen = false;
                    this._updateMobileDock();
                    break;
                case 'Digit1':
                    this.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
                    this.resetSimulation();
                    this._updateMobileDock();
                    break;
                case 'Digit2':
                    this.scenarioId = SIM.SCENARIO_AIR_CANNON;
                    this.resetSimulation();
                    this._updateMobileDock();
                    break;
                case 'Digit3':
                    this.scenarioId = SIM.SCENARIO_PRESSURE_DROP;
                    this.resetSimulation();
                    this._updateMobileDock();
                    break;
                case 'KeyV':
                    this.vizMode = (this.vizMode + 1) % 4;
                    this._updateDocumentTitle();
                    break;
                case 'KeyC':
                    this.airCoupling = this.airCoupling > 0.5 ? 0.0 : 1.0;
                    this._updateDocumentTitle();
                    break;
                case 'Equal':
                case 'NumpadAdd':
                    this.airOpacity = clamp(this.airOpacity + 0.20, 0.20, 3.50);
                    this._updateDocumentTitle();
                    break;
                case 'Minus':
                case 'NumpadSubtract':
                    this.airOpacity = clamp(this.airOpacity - 0.20, 0.20, 3.50);
                    this._updateDocumentTitle();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.hud.radius = clamp(this.hud.radius + 0.08, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.hud.radius = clamp(this.hud.radius - 0.08, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                    break;
                case 'BracketLeft':
                    this.sliceZ = clamp(this.sliceZ - 0.05, 0.05, 0.95);
                    break;
                case 'BracketRight':
                    this.sliceZ = clamp(this.sliceZ + 0.05, 0.05, 0.95);
                    break;
                case 'Enter':
                    this.paused = !this.paused;
                    break;
                case 'Period':
                    if (this.paused) this.stepOnceFlag = true;
                    break;
                case 'KeyR':
                    this.resetSimulation();
                    break;
                case 'KeyP':
                    this._pendingScreenshot = true;
                    break;
                default:
                    break;
            }
        });

        window.addEventListener('keyup', (e) => {
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;
            if (e.code === 'Space') this.spaceBlast = false;
            if (e.code === 'KeyX' || e.code === 'AltLeft' || e.code === 'AltRight') {
                if (e.code === 'KeyX') this.xInvert = false;
                this._updateDocumentTitle();
                this._updateMobileDock();
            }
        });

        window.addEventListener('resize', () => this._resizeCanvasToDisplay());
    }

    // -------------------------------------------------------------------------
    // Verification & Inspection Hook (window.__fluidSim)
    // -------------------------------------------------------------------------
    _exposeDebugApi() {
        window.__webgpuErrors = window.__webgpuErrors || [];
        window.__fluidSim = {
            getState: () => {
                const mode = internalToolFromUi(this.hud.uiTool, this.hud.hoseAir);
                const inv = this.hud.invertLatched ? 1 : 0;
                return {
                    fps: Number(this.fps.toFixed(2)),
                    frameMs: Number(this.frameMs.toFixed(2)),
                    dt: Number(this.dt.toFixed(6)),
                    fixedDt: this.fixedDt,
                    simTimePerSec: Number(this.simTimePerSec.toFixed(3)),
                    frameIdx: this.frameIdx,
                    simTime: Number(this.simTime.toFixed(4)),
                    numParticles: this.sim.numParticles,
                    capacity: this.sim.capacity,
                    minParticles: this.sim.minParticles,
                    maxParticles: this.sim.maxParticles,
                    grid: this.gpu.grid.label,
                    gridDim: [this.gpu.grid.GRID_X, this.gpu.grid.GRID_Y, this.gpu.grid.GRID_Z],
                    mobileFast: this.gpu.mobileFast,
                    scenarioId: this.scenarioId,
                    vizMode: this.vizMode,
                    uiTool: this.hud.uiTool,
                    toolMode: mode,
                    effTool: effectiveToolMode(mode, inv),
                    hoseAir: this.hud.hoseAir,
                    invert: this.hud.invertLatched,
                    strength: Number(this.hud.strength.toFixed(3)),
                    radius: Number(this.hud.radius.toFixed(3)),
                    dropdownOpen: this.hud.dropdownOpen,
                    showHud: this.hud.showHud,
                    hoverId: this.hud.hoverId,
                    dpiScaleX100: this.hud.dpiScaleX100,
                    paused: this.paused,
                    coupling: this.airCoupling,
                    pressureScale: this.pressureScale,
                    airOpacity: this.airOpacity,
                    sorOmega: this.sorOmega,
                    width: this.canvas.width,
                    height: this.canvas.height,
                    dpr: window.devicePixelRatio || 1,
                    dprCap: this.dprCap,
                    mgMode: this.mgMode,
                    sortEvery: this.sortEvery,
                    deviceClass: this.grader ? this.grader.profile.deviceClass : 'desktop',
                    isMobileUI: this.isMobileUI,
                    touchMode: this.touchMode,
                    camYaw: Number(this.cam.yawDeg.toFixed(2)),
                    camPitch: Number(this.cam.pitchDeg.toFixed(2)),
                    camDist: Number(this.cam.distance.toFixed(2)),
                    orbitDrag: this.orbitDrag,
                    toolDrag: this.toolDrag,
                    adapterInfo: this.gpu.adapterInfo,
                    gpuFeatures: {
                        timestampQuery: this.gpu.hasTimestampQuery,
                        shaderF16: this.gpu.hasShaderF16,
                        subgroups: this.gpu.hasSubgroups,
                        all: this.gpu.supportedFeatures,
                    },
                    startupTimings: this.startupTimings,
                    webgpuErrors: [...(window.__webgpuErrors || [])],
                };
            },
            getHardwareGrade: () => (this.grader ? this.grader.getState() : null),
            setAutoGrade: (on) => {
                if (this.grader) {
                    this.grader.setEnabled(!!on);
                    this._updateMobileDock();
                }
            },
            simulateFrameTime: (ms, steps = 36) => {
                if (!this.grader) return null;
                const res = this.grader.simulateFrameTime(ms, steps);
                if (res.transitioned) {
                    this._applyHardwareTier(res.tier);
                }
                return res;
            },
            setTouchMode: (m) => {
                this.touchMode = m === 'orbit' ? 'orbit' : 'tool';
                this._updateMobileDock();
            },
            getPassTimings: () => (this.gpu.profiler ? this.gpu.profiler.getSummary() : { supported: false, enabled: false }),
            setProfiling: (on, reset = true) => {
                if (this.gpu.profiler) {
                    this.gpu.profiler.setEnabled(!!on);
                    if (reset) this.gpu.profiler.resetStats();
                }
            },
            getStartupTimings: () => ({ ...this.startupTimings }),
            getHudState: () => ({ ...this.hud }),
            setScenario: async (id) => {
                this.scenarioId = id | 0;
                await this.resetSimulation();
                this._updateMobileDock();
            },
            setViz: (mode) => {
                this.vizMode = mode & 3;
                this._updateDocumentTitle();
            },
            setTool: (uiTool, opts = {}) => {
                this.hud.uiTool = uiTool | 0;
                if (opts.hoseAir !== undefined) this.hud.hoseAir = !!opts.hoseAir;
                if (opts.invert !== undefined) this.hud.invertLatched = !!opts.invert;
                if (opts.strength !== undefined) this.hud.strength = clamp(opts.strength, SIM.TOOL_STRENGTH_MIN, SIM.TOOL_STRENGTH_MAX);
                if (opts.radius !== undefined) this.hud.radius = clamp(opts.radius, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                this._updateDocumentTitle();
                this._updateMobileDock();
            },
            setDropdownOpen: (open) => {
                this.hud.dropdownOpen = !!open;
            },
            setHudVisible: (show) => {
                this.hud.showHud = !!show;
                if (!this.hud.showHud) this.hud.dropdownOpen = false;
                this._updateMobileDock();
            },
            setParticles: (n) => {
                this.hud.particles = clamp(n | 0, this.sim.minParticles, this.sim.maxParticles);
                this.hud.draggingParticles = false;
                if (this.grader) this.grader.lockByUser();
                this._updateMobileDock();
            },
            setPaused: (p) => {
                this.paused = !!p;
            },
            setDt: (val) => {
                if (val === null || val === undefined || val === false) {
                    this.fixedDt = null;
                } else {
                    const n = Number(val);
                    if (Number.isFinite(n) && n > 0) {
                        this.fixedDt = clamp(n, 1 / 240, 1 / 30);
                        this.dt = this.fixedDt;
                        this._emaStepDt = this.fixedDt;
                    }
                }
            },
            setCamera: (yaw, pitch, dist) => {
                if (yaw !== undefined) this.cam.yawDeg = yaw;
                if (pitch !== undefined) this.cam.pitchDeg = pitch;
                if (dist !== undefined) this.cam.distance = dist;
            },
            setScriptedTool: (cfg) => {
                this.scriptedTool = cfg;
                if (cfg && cfg.active) this.toolJustStarted = true;
            },
            fireBlast: (active) => { this.spaceBlast = !!active; },
            reset: () => this.resetSimulation(),
            waitFrames: (n = 1) => new Promise((resolve) => {
                this._frameWaiters.push({ left: Math.max(1, n | 0), resolve });
            }),
        };
    }
}

const app = new FluidApp();
app.start();
