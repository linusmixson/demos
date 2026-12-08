// =============================================================================
// WebGPU 8,000,000+ Particle Coupled Fluid + Compressible Air Pressure Sim
// 1:1 Desktop FluidSim.app Parity: defaults, HUD, titlebar & keyboard shortcuts
// =============================================================================

import { GpuContext } from './gpu_context.js';
import {
    SIM,
    OrbitCamera,
    ElasticHoseSpring,
    clamp,
    effectiveToolMode,
    isApertureHardwareTool,
    internalToolFromUi,
    particleNormFromCount,
    particleCountFromNorm,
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

function rgbToHex(r, g, b) {
    const toHex = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Exact 1:1 port of toolAccentColor() from vulkan-fluid-sim/shaders/render/fluid_composite.frag
function toolAccentRgb(mode, invert) {
    const eff = effectiveToolMode(mode, invert ? 1 : 0);
    if (eff === SIM.TOOL_STIR)    return [0.30, 0.96, 1.00];
    if (eff === SIM.TOOL_AIRJET)  return [1.00, 0.67, 0.13];
    if (eff === SIM.TOOL_VORTEX)  return invert ? [0.76, 0.34, 1.00] : [0.14, 0.88, 1.00];
    if (eff === SIM.TOOL_HOSE)    return [1.00, 0.48, 0.08];
    if (eff === SIM.TOOL_PUMP)    return [0.10, 0.66, 1.00];
    if (eff === SIM.TOOL_AIR_VAC) return [0.55, 0.40, 1.00];
    return invert ? [0.22, 0.76, 1.00] : [1.00, 0.32, 0.10];
}

function formatDesktopParticles(n) {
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

class FluidApp {
    constructor() {
        this.canvas = document.getElementById('gpu-canvas');
        this.gpu = new GpuContext();
        this.cam = new OrbitCamera();
        this.hoseSpring = new ElasticHoseSpring();

        // Exact 1:1 Desktop FluidSim.app simulation & visual defaults
        this.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
        this.vizMode = SIM.VIZ_COMBINED;
        this.dt = 1.0 / 120.0;
        this.gravity = -9.81;
        this.airCoupling = 1.0;
        this.pressureScale = 2.0;  // matches vulkan-fluid-sim/src/main.cpp:865
        this.airOpacity = 1.55;    // matches vulkan-fluid-sim/src/main.cpp:866
        this.sliceZ = 0.50;
        this.sorOmega = 1.55;      // matches vulkan-fluid-sim/src/main.cpp:864
        this.sortEvery = SIM.DEFAULT_SORT_EVERY;
        this.sortShift = SIM.DEFAULT_SORT_SHIFT;

        this.uiTool = SIM.UI_TOOL_STIR;
        this.hoseAir = false;
        this.invertLatched = false;
        this.toolStrength = 1.0;
        this.toolRadius = 0.55;

        this.frameIdx = 0;
        this.simTime = 0.0;
        this.paused = false;
        this.stepOnceFlag = false;
        this.showHud = true;
        this.dropdownOpen = false;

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

        // Particle slider state
        this.desiredParticles = 8_000_000;
        this.draggingParticles = false;
        this.lastParticleDragMs = 0;
        this._busy = false;
        this._resetGen = 0;

        // Telemetry
        this.fps = 0;
        this.frameMs = 0;
        this._fpsFrames = 0;
        this._fpsLastTs = performance.now();
        this._lastFrameTs = performance.now();
        this._frameWaiters = [];
        this._pendingScreenshot = false;
    }

    async start() {
        const loadingEl = document.getElementById('loading-overlay');
        const loadingText = document.getElementById('loading-status');
        const errEl = document.getElementById('error-overlay');
        const errMsg = document.getElementById('error-message');

        try {
            loadingText.textContent = 'Initializing WebGPU & compiling 25 WGSL shaders…';
            await this.gpu.init(this.canvas);
            this._resizeCanvasToDisplay();

            this.renderer = new Renderer(this.gpu);
            await this.renderer.init(this.canvas.width, this.canvas.height);

            this.sim = new SimPipeline(this.gpu);
            await this.sim.init(this.renderer.bglRaster);
            this.renderer.attachSim(this.sim);

            this.desiredParticles = this.sim.numParticles;

            loadingText.textContent = `Seeding ${formatDesktopParticles(this.sim.numParticles)} particles on GPU…`;
            await this.resetSimulation();

            this._bindUi();
            this._bindInput();
            this._syncUiAll();
            this._exposeDebugApi();

            loadingEl.classList.add('hidden');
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
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(2, this.canvas.clientWidth || window.innerWidth);
        const cssH = Math.max(2, this.canvas.clientHeight || window.innerHeight);
        let w = Math.round(cssW * dpr);
        let h = Math.round(cssH * dpr);
        const maxPixels = 1920 * 1080;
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
    }

    _makeSimUboParams(tool, massScale, flags = 0) {
        const blastPosStrength = [3.0, 2.0, 2.0, 0.0];
        const blastDirRadius = [0.0, -1.0, 0.0, 0.75];
        if (this.spaceBlast) {
            const eye = this.cam.position();
            const d = normalize3(this.cam.target[0] - eye[0], this.cam.target[1] - eye[1], this.cam.target[2] - eye[2]);
            blastPosStrength[0] = 3.0 - d[0] * 0.4;
            blastPosStrength[1] = 2.6;
            blastPosStrength[2] = 2.0 - d[2] * 0.4;
            blastPosStrength[3] = 24.0 * this.toolStrength;
            blastDirRadius[0] = d[0] * 0.35;
            blastDirRadius[1] = -0.94;
            blastDirRadius[2] = d[2] * 0.35;
            blastDirRadius[3] = 0.78;
        }
        return {
            numParticles: this.sim.numParticles,
            frameIdx: this.frameIdx,
            scenarioId: this.scenarioId,
            flags,
            dt: this.dt,
            simTime: this.simTime,
            airCoupling: this.airCoupling,
            gravity: this.gravity,
            blastPosStrength,
            blastDirRadius,
            tool,
            massScale,
        };
    }

    async resetSimulation() {
        this._resetGen++;
        this.frameIdx = 0;
        this.simTime = 0.0;
        const idle = makeDefaultTool();
        const targetN = clamp(this.desiredParticles, SIM.PARTICLES_MIN, this.sim.maxParticles);
        const ms = SIM.REFERENCE_PARTICLES / Math.max(targetN, 1);
        await this.sim.reset({
            ...this._makeSimUboParams(idle, ms, 0),
            numParticles: targetN,
        });
        this.desiredParticles = this.sim.numParticles;
        this._syncParticleSliderUi();
        this._updateDocumentTitle();
    }

    async _frameLoop(nowTs) {
        requestAnimationFrame((ts) => this._frameLoop(ts));
        if (this._busy) return;

        this._resizeCanvasToDisplay();

        const dtWall = clamp((nowTs - this._lastFrameTs) * 0.001, 1 / 240, 0.05);
        this._lastFrameTs = nowTs;

        const cssW = Math.max(1, this.canvas.clientWidth || window.innerWidth);
        const cssH = Math.max(1, this.canvas.clientHeight || window.innerHeight);

        const internalMode = internalToolFromUi(this.uiTool, this.hoseAir);
        const momentaryInvert = this.altHeld || this.xInvert;
        const invertFlag = (this.invertLatched !== momentaryInvert) ? 1 : 0;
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

        const tool = makeDefaultTool();
        tool.mode = internalMode;
        tool.radius = this.toolRadius;
        tool.invert = invertFlag;
        tool.pos = [...hit];

        const effTool = effectiveToolMode(tool.mode, tool.invert);
        const hoseDir = normalize3(rayDir[0] * 0.25, -0.95, rayDir[2] * 0.25);
        const blowerDir = normalize3(rayDir[0] * 0.45, Math.min(rayDir[1], -0.55), rayDir[2] * 0.45);
        const isAperture = isApertureHardwareTool(effTool);

        if (activeDrag) {
            if (this.toolJustStarted) {
                this.prevToolHit = [...hit];
                this.smoothToolVel = [0, 0, 0];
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
                this.prevToolHit = [...hit];
            }
            tool.active = 1;
            tool.preview = 1;
            tool.strength = this.toolStrength;
            if (isAperture) {
                const swayX = clamp(this.smoothToolVel[0] * 0.14, -0.75, 0.75);
                const swayZ = clamp(this.smoothToolVel[2] * 0.14, -0.75, 0.75);
                if (effTool === SIM.TOOL_AIRJET) {
                    tool.vel = [blowerDir[0] + swayX, blowerDir[1], blowerDir[2] + swayZ];
                } else {
                    tool.vel = [
                        (effTool === SIM.TOOL_HOSE ? hoseDir[0] : 0.0) + swayX,
                        -0.95,
                        (effTool === SIM.TOOL_HOSE ? hoseDir[2] : 0.0) + swayZ,
                    ];
                }
            } else {
                tool.vel = [...this.smoothToolVel];
            }
        } else {
            const decay = Math.exp(-9.0 * dtWall);
            this.smoothToolVel[0] *= decay;
            this.smoothToolVel[1] *= decay;
            this.smoothToolVel[2] *= decay;
            tool.active = 0;
            tool.strength = 0.0;
            tool.preview = ((this.shiftHeld && overTank) || previewForce) ? 1 : 0;
            if (isAperture) {
                const swayX = clamp(this.smoothToolVel[0] * 0.14, -0.75, 0.75);
                const swayZ = clamp(this.smoothToolVel[2] * 0.14, -0.75, 0.75);
                if (effTool === SIM.TOOL_AIRJET) {
                    tool.vel = [blowerDir[0] + swayX, blowerDir[1], blowerDir[2] + swayZ];
                } else {
                    tool.vel = [
                        (effTool === SIM.TOOL_HOSE ? hoseDir[0] : 0.0) + swayX,
                        -0.95,
                        (effTool === SIM.TOOL_HOSE ? hoseDir[2] : 0.0) + swayZ,
                    ];
                }
            }
        }

        // Tactile Aperture spring-mass ceiling drop-down + 2-node draping elastic hose
        const renderTool = {
            ...tool,
            pos: [...tool.pos],
            vel: [...tool.vel],
            hoseAnchor: [...tool.hoseAnchor],
            hoseCtrl: [...tool.hoseCtrl],
            hoseCtrlVel: [...tool.hoseCtrlVel],
            hoseCtrl2: [...tool.hoseCtrl2],
        };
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
        if (doStep) this.simTime += this.dt;

        // Live zero-reset particle resolution scaling
        let doResampleInCmd = false;
        let resampleTarget = this.sim.numParticles;
        const desiredClamped = clamp(this.desiredParticles, SIM.PARTICLES_MIN, this.sim.maxParticles);
        if (desiredClamped !== this.sim.numParticles) {
            if (desiredClamped <= this.sim.capacity) {
                resampleTarget = desiredClamped;
                doResampleInCmd = true;
            } else if (!this.draggingParticles || (nowTs - this.lastParticleDragMs) >= 120) {
                this._busy = true;
                try {
                    const nextMs = this.sim.massScale * (this.sim.numParticles / desiredClamped);
                    await this.sim.growAndResample(this._makeSimUboParams(tool, nextMs, 0), desiredClamped, false);
                    this._syncParticleSliderUi();
                } finally {
                    this._busy = false;
                }
                return;
            }
        }

        // Aperture Water Hose emission / Pump drain setup
        let hoseEmitCount = 0;
        if (doStep && !doResampleInCmd && tool.active && effTool === SIM.TOOL_HOSE) {
            hoseEmitCount = this.sim.computeHoseEmitCount(tool.strength, tool.radius);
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
        const flipZ = this.cam.position()[2] >= 0.5 * (SIM.DOMAIN_MIN_Z + SIM.DOMAIN_MAX_Z);
        const simFlags = (doStep ? SIM.SIM_FLAG_FUSED_RASTER : 0) | (flipZ ? SIM.SIM_FLAG_FLIP_Z_ORDER : 0);

        const uboParams = this._makeSimUboParams(tool, effectiveMs, simFlags);
        uboParams.numParticles = postEmitN;
        this.sim.writeSimUbo(uboParams);

        this.renderer.uploadRenderUbo(this.cam, {
            vizMode: this.vizMode,
            scenarioId: this.scenarioId,
            numParticles: postEmitN,
            maxParticles: this.sim.maxParticles,
            massScale: effectiveMs,
            simTime: this.simTime,
            pressureScale: this.pressureScale,
            airOpacity: this.airOpacity,
            sliceZ: this.sliceZ,
            blastPosStrength: uboParams.blastPosStrength,
            tool: renderTool,
            uiTool: this.uiTool,
        });

        this.sim.resetPushRing();
        const enc = this.gpu.device.createCommandEncoder({ label: 'frame' });
        let pumpCopied = false;

        if (doStep) {
            const doSort = !doResampleInCmd && !pumpActive && this.sortEvery > 0 &&
                this.frameIdx >= 16 && ((this.frameIdx - 16) % this.sortEvery === 0);

            if (doResampleInCmd) {
                this.sim.recordResample(enc, resampleTarget);
            } else if (doSort) {
                this.sim.recordSort(enc, this.sortShift);
            }
            if (hoseEmitCount > 0) {
                this.sim.recordPortalEmit(enc, hoseEmitCount, 5.5 + 2.8 * tool.strength);
                this.desiredParticles = this.sim.numParticles;
                this._syncParticleSliderUi();
            }

            this.renderer.recordClearRasterBuffers(enc);
            this.sim.recordStep(enc, {
                dt: this.dt,
                sorOmega: this.sorOmega,
                bgRaster: this.renderer.bgRaster,
            });

            if (pumpActive) {
                pumpCopied = this.sim.recordPortalCompact(enc);
            }
        } else if (doResampleInCmd) {
            this.sim.recordResample(enc, resampleTarget);
        }

        const swapView = this.gpu.context.getCurrentTexture().createView();
        this.renderer.recordRender(enc, {
            vizMode: this.vizMode,
            alreadyRasterized: doStep,
            swapTextureView: swapView,
        });

        this.sim.flushPushRing();
        this.gpu.device.queue.submit([enc.finish()]);

        if (pumpCopied) {
            const gen = this._resetGen;
            this._busy = true;
            try {
                const survived = await this.sim.readPumpSurvivedCount();
                if (gen === this._resetGen) {
                    this.sim.setActiveParticlesAfterPump(survived);
                    if (!this.draggingParticles) {
                        this.desiredParticles = survived;
                        this._syncParticleSliderUi();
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

        // FPS & titlebar telemetry update (4 Hz — exact desktop FluidSim.app style)
        this._fpsFrames++;
        const elapsed = nowTs - this._fpsLastTs;
        if (elapsed >= 250) {
            this.fps = (this._fpsFrames * 1000) / elapsed;
            this.frameMs = elapsed / this._fpsFrames;
            this._fpsFrames = 0;
            this._fpsLastTs = nowTs;
            this._updateDocumentTitle();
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

    _downloadCanvasPng() {
        const a = document.createElement('a');
        a.download = `webgpu-fluid-${this.frameIdx}.png`;
        a.href = this.canvas.toDataURL('image/png');
        a.click();
    }

    _updateDocumentTitle() {
        const inv = this.invertLatched !== (this.altHeld || this.xInvert);
        const fpsStr = this.fps > 0 ? `${this.fps.toFixed(1)} FPS (${this.frameMs.toFixed(1)} ms)` : '-- FPS';
        document.title = `FluidSim WebGPU | ${scenarioLabel(this.scenarioId)} | ${vizLabel(this.vizMode)} | ${fpsStr} | ${formatDesktopParticles(this.sim.numParticles)} | Tool: ${titleToolLabel(this.uiTool, this.hoseAir, inv)} | AirOp: ${this.airOpacity.toFixed(2)} | Coupling: ${this.airCoupling.toFixed(1)}`;
    }

    // -------------------------------------------------------------------------
    // Exact Desktop HUD Binding & Sync
    // -------------------------------------------------------------------------
    _bindUi() {
        const $ = (id) => document.getElementById(id);
        this.elPanel = $('hud-panel');
        this.elDropBtn = $('tool-dropdown-btn');
        this.elDropMenu = $('tool-dropdown-menu');
        this.elToolLabel = $('tool-label');
        this.elMenuRows = Array.from(document.querySelectorAll('.hud-menu-row'));

        this.elStrength = $('slider-strength');
        this.elStrengthVal = $('val-strength');
        this.elRadius = $('slider-radius');
        this.elRadiusVal = $('val-radius');

        this.elInvertBtn = $('btn-invert');
        this.elInvertLbl = $('lbl-invert');
        this.elMediumBtn = $('btn-medium');
        this.elMediumLbl = $('lbl-medium');

        this.elParticles = $('slider-particles');
        this.elParticlesVal = $('val-particles');

        this.elLegend = $('pressure-legend');
        this.elLegendTitle = $('legend-title');
        this.elLegendBar = $('legend-bar');
        this.elLegendTick = $('legend-zero-tick');
        this.elLegendLo = $('legend-lbl-lo');
        this.elLegendMid = $('legend-lbl-mid');
        this.elLegendHi = $('legend-lbl-hi');

        this.elDropBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this._setDropdownOpen(!this.dropdownOpen);
        });

        this.elMenuRows.forEach((row) => {
            row.addEventListener('click', (e) => {
                e.stopPropagation();
                this.uiTool = parseInt(row.dataset.uiTool, 10) || 0;
                this._setDropdownOpen(false);
                this._syncToolControlsUi();
                this._updateDocumentTitle();
            });
        });

        window.addEventListener('pointerdown', (e) => {
            if (this.dropdownOpen && !this.elDropMenu.contains(e.target) && !this.elDropBtn.contains(e.target)) {
                this._setDropdownOpen(false);
            }
        });

        this.elStrength.addEventListener('input', () => {
            this.toolStrength = parseFloat(this.elStrength.value);
            this._syncSliderVisuals();
        });

        this.elRadius.addEventListener('input', () => {
            this.toolRadius = parseFloat(this.elRadius.value);
            this._syncSliderVisuals();
        });

        this.elInvertBtn.addEventListener('click', () => {
            this.invertLatched = !this.invertLatched;
            this._syncToolControlsUi();
            this._updateDocumentTitle();
        });

        this.elMediumBtn.addEventListener('click', () => {
            this.hoseAir = !this.hoseAir;
            this._syncToolControlsUi();
            this._updateDocumentTitle();
        });

        this.elParticles.addEventListener('pointerdown', () => { this.draggingParticles = true; });
        window.addEventListener('pointerup', () => { this.draggingParticles = false; });
        this.elParticles.addEventListener('input', () => {
            const t = parseFloat(this.elParticles.value);
            this.desiredParticles = particleCountFromNorm(t, this.sim.maxParticles);
            this.lastParticleDragMs = performance.now();
            this._syncParticleSliderUi();
        });
    }

    _setDropdownOpen(open) {
        this.dropdownOpen = !!open;
        this.elDropBtn.classList.toggle('open', this.dropdownOpen);
        this.elDropBtn.setAttribute('aria-expanded', String(this.dropdownOpen));
        this.elDropMenu.classList.toggle('hidden', !this.dropdownOpen);
    }

    _syncToolControlsUi() {
        const inv = this.invertLatched !== (this.altHeld || this.xInvert);
        const internalMode = internalToolFromUi(this.uiTool, this.hoseAir);
        const acc = toolAccentRgb(internalMode, inv);
        const accHex = rgbToHex(acc[0], acc[1], acc[2]);
        const accTextHex = rgbToHex(acc[0] * 0.55 + 0.45, acc[1] * 0.55 + 0.45, acc[2] * 0.55 + 0.45);
        const accDarkHex = rgbToHex(acc[0] * 0.72, acc[1] * 0.72, acc[2] * 0.72);

        const root = document.documentElement.style;
        root.setProperty('--tool-accent', accHex);
        root.setProperty('--tool-accent-text', accTextHex);
        root.setProperty('--tool-accent-dark', accDarkHex);

        // Closed dropdown label — exact match to desktop uiToolNameChar()
        let closedLabel = 'STIR PADDLE';
        if (this.uiTool === SIM.UI_TOOL_VORTEX) {
            closedLabel = 'VORTEX';
        } else if (this.uiTool === SIM.UI_TOOL_BLAST) {
            closedLabel = inv ? 'SUCTION' : 'BLAST';
        } else if (this.uiTool === SIM.UI_TOOL_HOSE) {
            if (!this.hoseAir) closedLabel = inv ? 'HOSE: PUMP' : 'HOSE: POUR';
            else closedLabel = inv ? 'HOSE: SUCK' : 'HOSE: BLOW';
        }
        this.elToolLabel.textContent = closedLabel;

        // Per-row selection & colored dots in open 4-row dropdown menu
        this.elMenuRows.forEach((row) => {
            const urow = parseInt(row.dataset.uiTool, 10) || 0;
            const rowInt = internalToolFromUi(urow, this.hoseAir);
            const rowInv = (urow === SIM.UI_TOOL_BLAST || urow === SIM.UI_TOOL_HOSE) ? inv : false;
            const rAcc = toolAccentRgb(rowInt, rowInv);
            row.style.setProperty('--row-accent', rgbToHex(rAcc[0], rAcc[1], rAcc[2]));
            row.classList.toggle('selected', urow === this.uiTool);
        });

        // Toggle 1: Flow / Invert pill (exact desktop labels!)
        let invLabel = inv ? 'MODE: INVERT' : 'MODE: NORMAL';
        if (this.uiTool === SIM.UI_TOOL_HOSE) {
            if (!this.hoseAir) invLabel = inv ? 'FLOW: PUMP' : 'FLOW: POUR';
            else invLabel = inv ? 'FLOW: SUCK' : 'FLOW: BLOW';
        }
        this.elInvertLbl.textContent = invLabel;
        this.elInvertBtn.classList.toggle('on', inv);
        this.elInvertBtn.setAttribute('aria-pressed', String(inv));

        // Toggle 2: Medium pill ("MEDIUM: WATER" / "MEDIUM: AIR") — always visible like desktop!
        this.elMediumLbl.textContent = this.hoseAir ? 'MEDIUM: AIR' : 'MEDIUM: WATER';
        this.elMediumBtn.classList.toggle('on', this.hoseAir);
        this.elMediumBtn.setAttribute('aria-pressed', String(this.hoseAir));
        const isHose = this.uiTool === SIM.UI_TOOL_HOSE;
        this.elMediumBtn.classList.toggle('hose-water', isHose && !this.hoseAir);
        this.elMediumBtn.classList.toggle('hose-air-blow', isHose && this.hoseAir && !inv);
        this.elMediumBtn.classList.toggle('hose-air-suck', isHose && this.hoseAir && inv);

        this._syncSliderVisuals();
    }

    _syncSliderVisuals() {
        this.elStrength.value = String(this.toolStrength);
        this.elStrengthVal.textContent = `${this.toolStrength.toFixed(1)}X`;
        const strPct = ((this.toolStrength - SIM.TOOL_STRENGTH_MIN) / (SIM.TOOL_STRENGTH_MAX - SIM.TOOL_STRENGTH_MIN)) * 100;
        this.elStrength.style.setProperty('--fill-pct', `${clamp(strPct, 0, 100).toFixed(2)}%`);

        this.elRadius.value = String(this.toolRadius);
        this.elRadiusVal.textContent = `${this.toolRadius.toFixed(2)}M`;
        const radPct = ((this.toolRadius - SIM.TOOL_RADIUS_MIN) / (SIM.TOOL_RADIUS_MAX - SIM.TOOL_RADIUS_MIN)) * 100;
        this.elRadius.style.setProperty('--fill-pct', `${clamp(radPct, 0, 100).toFixed(2)}%`);
    }

    _syncParticleSliderUi() {
        if (!this.elParticles) return;
        const n = this.draggingParticles ? this.desiredParticles : this.sim.numParticles;
        const norm = particleNormFromCount(n, this.sim.maxParticles);
        this.elParticles.value = String(norm);
        this.elParticles.style.setProperty('--fill-pct', `${(norm * 100).toFixed(2)}%`);
        this.elParticlesVal.textContent = formatDesktopParticles(n);

        // Exact desktop emerald-teal -> warm-gold interpolation
        const pr = 0.18 + (1.00 - 0.18) * norm;
        const pg = 0.88 + (0.72 - 0.88) * norm;
        const pb = 0.74 + (0.18 - 0.74) * norm;
        const tr = 0.32 + (1.00 - 0.32) * norm;
        const tg = 0.96 + (0.80 - 0.96) * norm;
        const tb = 0.80 + (0.34 - 0.80) * norm;
        document.documentElement.style.setProperty('--part-accent', rgbToHex(pr, pg, pb));
        document.documentElement.style.setProperty('--part-text', rgbToHex(tr, tg, tb));
    }

    _syncLegendUi() {
        if (!this.elLegend) return;
        const hide = this.vizMode === SIM.VIZ_FLUID_ONLY;
        this.elLegend.classList.toggle('hidden', hide);
        const isPart = this.vizMode === SIM.VIZ_PRESSURE_PARTICLES;
        this.elLegendTitle.textContent = isPart ? 'SPEED / PRESSURE' : 'AIR PRESSURE';
        this.elLegendBar.classList.toggle('mode-particles', isPart);
        this.elLegendTick.classList.toggle('hidden', isPart);
        this.elLegendLo.textContent = isPart ? '0' : '-DP';
        this.elLegendMid.textContent = isPart ? '' : '0';
        this.elLegendHi.textContent = isPart ? '+V' : '+DP';
    }

    _syncUiAll() {
        this.elPanel.classList.toggle('hidden', !this.showHud);
        this._syncToolControlsUi();
        this._syncParticleSliderUi();
        this._syncLegendUi();
        this._updateDocumentTitle();
    }

    // -------------------------------------------------------------------------
    // Pointer, Wheel & Keyboard Input (1:1 Desktop FluidSim.app Hotkeys)
    // -------------------------------------------------------------------------
    _bindInput() {
        const c = this.canvas;
        c.addEventListener('contextmenu', (e) => e.preventDefault());

        c.addEventListener('pointerdown', (e) => {
            const rect = c.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;
            c.setPointerCapture(e.pointerId);

            if (this.dropdownOpen) this._setDropdownOpen(false);

            if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
                this.toolDrag = true;
                this.toolJustStarted = true;
            } else if (e.button === 0) {
                this.orbitDrag = true;
                this.prevOrbitX = e.clientX;
                this.prevOrbitY = e.clientY;
            }
        });

        c.addEventListener('pointermove', (e) => {
            const rect = c.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;

            if (this.orbitDrag) {
                const dx = e.clientX - this.prevOrbitX;
                const dy = e.clientY - this.prevOrbitY;
                this.prevOrbitX = e.clientX;
                this.prevOrbitY = e.clientY;
                this.cam.yawDeg -= dx * 0.35;
                this.cam.pitchDeg = clamp(this.cam.pitchDeg + dy * 0.35, -80.0, 80.0);
            }
        });

        const endPointer = () => {
            this.orbitDrag = false;
            this.toolDrag = false;
        };
        c.addEventListener('pointerup', endPointer);
        c.addEventListener('pointercancel', endPointer);

        c.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) / 120;
            this.cam.distance = clamp(this.cam.distance + delta * 0.65, 3.0, 24.0);
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
            this.shiftHeld = e.shiftKey;
            this.altHeld = e.altKey;
            if (e.repeat && !['ArrowUp', 'ArrowDown', 'Equal', 'Minus', 'BracketLeft', 'BracketRight'].includes(e.code)) return;

            switch (e.code) {
                case 'Escape':
                    if (this.dropdownOpen) this._setDropdownOpen(false);
                    break;
                case 'Space':
                    e.preventDefault();
                    this.spaceBlast = true;
                    break;
                case 'KeyX':
                    this.xInvert = true;
                    this._syncToolControlsUi();
                    this._updateDocumentTitle();
                    break;
                case 'AltLeft':
                case 'AltRight':
                    this._syncToolControlsUi();
                    this._updateDocumentTitle();
                    break;
                case 'KeyT':
                    this.uiTool = (this.uiTool + 1) % 4;
                    this._syncToolControlsUi();
                    this._updateDocumentTitle();
                    break;
                case 'KeyM':
                    this.hoseAir = !this.hoseAir;
                    this._syncToolControlsUi();
                    this._updateDocumentTitle();
                    break;
                case 'KeyH':
                    this.showHud = !this.showHud;
                    if (!this.showHud) this._setDropdownOpen(false);
                    this.elPanel.classList.toggle('hidden', !this.showHud);
                    break;
                case 'Digit1':
                    this.scenarioId = SIM.SCENARIO_DAM_CHAMBER;
                    this.resetSimulation();
                    break;
                case 'Digit2':
                    this.scenarioId = SIM.SCENARIO_AIR_CANNON;
                    this.resetSimulation();
                    break;
                case 'Digit3':
                    this.scenarioId = SIM.SCENARIO_PRESSURE_DROP;
                    this.resetSimulation();
                    break;
                case 'KeyV':
                    this.vizMode = (this.vizMode + 1) % 4;
                    this._syncLegendUi();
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
                    this.toolRadius = clamp(this.toolRadius + 0.08, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                    this._syncSliderVisuals();
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.toolRadius = clamp(this.toolRadius - 0.08, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                    this._syncSliderVisuals();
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
                this._syncToolControlsUi();
                this._updateDocumentTitle();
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
                const mode = internalToolFromUi(this.uiTool, this.hoseAir);
                const inv = this.invertLatched ? 1 : 0;
                return {
                    fps: Number(this.fps.toFixed(2)),
                    frameMs: Number(this.frameMs.toFixed(2)),
                    frameIdx: this.frameIdx,
                    simTime: Number(this.simTime.toFixed(4)),
                    numParticles: this.sim.numParticles,
                    capacity: this.sim.capacity,
                    maxParticles: this.sim.maxParticles,
                    scenarioId: this.scenarioId,
                    vizMode: this.vizMode,
                    uiTool: this.uiTool,
                    toolMode: mode,
                    effTool: effectiveToolMode(mode, inv),
                    hoseAir: this.hoseAir,
                    invert: this.invertLatched,
                    dropdownOpen: this.dropdownOpen,
                    showHud: this.showHud,
                    paused: this.paused,
                    coupling: this.airCoupling,
                    pressureScale: this.pressureScale,
                    airOpacity: this.airOpacity,
                    sorOmega: this.sorOmega,
                    width: this.canvas.width,
                    height: this.canvas.height,
                    adapterInfo: this.gpu.adapterInfo,
                    webgpuErrors: [...(window.__webgpuErrors || [])],
                };
            },
            setScenario: async (id) => {
                this.scenarioId = id | 0;
                await this.resetSimulation();
            },
            setViz: (mode) => {
                this.vizMode = mode & 3;
                this._syncLegendUi();
                this._updateDocumentTitle();
            },
            setTool: (uiTool, opts = {}) => {
                this.uiTool = uiTool | 0;
                if (opts.hoseAir !== undefined) this.hoseAir = !!opts.hoseAir;
                if (opts.invert !== undefined) this.invertLatched = !!opts.invert;
                if (opts.strength !== undefined) this.toolStrength = clamp(opts.strength, SIM.TOOL_STRENGTH_MIN, SIM.TOOL_STRENGTH_MAX);
                if (opts.radius !== undefined) this.toolRadius = clamp(opts.radius, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
                this._syncToolControlsUi();
                this._updateDocumentTitle();
            },
            setDropdownOpen: (open) => {
                this._setDropdownOpen(!!open);
            },
            setHudVisible: (show) => {
                this.showHud = !!show;
                if (!this.showHud) this._setDropdownOpen(false);
                this.elPanel.classList.toggle('hidden', !this.showHud);
            },
            setParticles: (n) => {
                this.desiredParticles = clamp(n | 0, SIM.PARTICLES_MIN, this.sim.maxParticles);
                this.draggingParticles = false;
                this._syncParticleSliderUi();
            },
            setPaused: (p) => {
                this.paused = !!p;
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
