// =============================================================================
// WebGPU Context, Limit Negotiation, Auto-Adapted Particle Budget & WGSL Loader
// Zero-extension Core WebGPU (works on Chrome, Safari, Edge, Firefox)
// =============================================================================

import { detectHardwareProfile } from './hardware_grader.js';
import { GRID_PROFILES, buildGridProfileWgsl } from './hose_physics.js';

export const PARTICLES_MIN = 250_000;
export const DEFAULT_PARTICLES = 8_000_000;
export const MAX_WEB_PARTICLES_CAP = 64_000_000; // 512 MB per 8B particle buffer max

export class GpuContext {
    constructor() {
        this.adapter = null;
        this.device = null;
        this.canvas = null;
        this.context = null;
        this.format = 'bgra8unorm';
        this.outputIsSrgb = false;
        this.limits = null;
        this.adapterInfo = 'WebGPU';
        this.maxParticles = DEFAULT_PARTICLES;
        this.defaultParticles = DEFAULT_PARTICLES;
        this.minParticles = PARTICLES_MIN;
        this.grid = GRID_PROFILES.DESKTOP;
        this.mobileFast = false;
        this.maxWorkgroupStorage = 16384;
        this.supportedFeatures = [];
        this.hasTimestampQuery = false;
        this.hasShaderF16 = false;
        this.hasSubgroups = false;
        this.profiler = null;
        this.hardwareProfile = null;
        this._shaderCache = new Map();
        this._commonWgsl = '';
        this._simPhysicsWgsl = '';
    }

    async init(canvas) {
        if (!navigator.gpu) {
            throw new Error(
                'WebGPU is not available in this browser. Try Chrome 113+, Edge 113+, Safari 18+ on macOS, Safari on iOS 26+, or Chrome 121+ on Android 12+.'
            );
        }

        this.canvas = canvas;
        this.adapter = await navigator.gpu.requestAdapter({
            powerPreference: 'high-performance',
        });
        if (!this.adapter) {
            throw new Error('No compatible WebGPU GPU adapter was found.');
        }

        // Probe optional WebGPU features (zero-extension Core WebGPU fallback preserved!)
        this.supportedFeatures = Array.from(this.adapter.features || []).sort();
        this.hasTimestampQuery = this.adapter.features?.has('timestamp-query') || false;
        this.hasShaderF16 = this.adapter.features?.has('shader-f16') || false;
        this.hasSubgroups = this.adapter.features?.has('subgroups') || false;

        const requiredFeatures = [];
        if (this.hasTimestampQuery) requiredFeatures.push('timestamp-query');

        const al = this.adapter.limits;
        // Request generous storage buffer & workgroup storage limits supported by the adapter
        const wantStorageBinding = Math.min(al.maxStorageBufferBindingSize, 512 * 1024 * 1024);
        const wantMaxBuffer = Math.min(al.maxBufferSize, 512 * 1024 * 1024);
        const wantWgStorage = Math.min(al.maxComputeWorkgroupStorageSize, 32768);
        const wantStoragePerStage = Math.min(al.maxStorageBuffersPerShaderStage, 10);

        const requiredLimits = {
            maxStorageBufferBindingSize: wantStorageBinding,
            maxBufferSize: wantMaxBuffer,
            maxComputeWorkgroupStorageSize: wantWgStorage,
            maxStorageBuffersPerShaderStage: wantStoragePerStage,
        };

        this.device = await this.adapter.requestDevice({ requiredFeatures, requiredLimits });
        this.limits = this.device.limits;
        this.maxWorkgroupStorage = this.limits.maxComputeWorkgroupStorageSize;
        this.profiler = new GpuProfiler(this.device, this.hasTimestampQuery);

        // Capture friendly adapter name if exposed
        try {
            const info = this.adapter.info || (this.adapter.requestAdapterInfo ? await this.adapter.requestAdapterInfo() : null);
            if (info) {
                const parts = [info.vendor, info.architecture, info.description].filter(Boolean);
                if (parts.length > 0) this.adapterInfo = parts.join(' · ');
            }
        } catch {
            // Optional API
        }

        // Static hardware tiering BEFORE VRAM allocation (keeps desktop at 8M & prevents mobile Jetsam OOM!)
        this.hardwareProfile = detectHardwareProfile({
            limits: this.limits,
            adapterInfo: this.adapterInfo,
        });
        this.maxParticles = this.hardwareProfile.maxParticles;
        this.defaultParticles = this.hardwareProfile.initialParticles;
        this.minParticles = this.hardwareProfile.minParticles;
        this.grid = this.hardwareProfile.grid;
        this.mobileFast = this.hardwareProfile.mobileFast;

        this.context = canvas.getContext('webgpu');
        if (!this.context) {
            throw new Error('Failed to acquire WebGPU canvas context.');
        }

        this.format = navigator.gpu.getPreferredCanvasFormat();
        this.outputIsSrgb = this.format.endsWith('-srgb');
        this.configureCanvas();

        // Surface uncaptured GPU validation errors prominently in console + hook
        this.device.addEventListener('uncapturederror', (ev) => {
            console.error('[WebGPU uncapturederror]', ev.error?.message || ev.error);
            if (typeof window !== 'undefined') {
                window.__webgpuErrors = window.__webgpuErrors || [];
                window.__webgpuErrors.push(ev.error?.message || String(ev.error));
            }
        });

        // Preload shared WGSL headers once; desktop 192x128x128 uses common.wgsl verbatim!
        [this._commonWgsl, this._simPhysicsWgsl] = await Promise.all([
            this._fetchText('./shaders/common.wgsl'),
            this._fetchText('./shaders/sim/sim_physics.wgsl'),
        ]);
        if (this.grid.GRID_X !== GRID_PROFILES.DESKTOP.GRID_X) {
            const re = /\/\/ >>> GRID_PROFILE_BEGIN >>>[\s\S]*?\/\/ <<< GRID_PROFILE_END <<</;
            if (!re.test(this._commonWgsl)) {
                throw new Error('Missing GRID_PROFILE_BEGIN/END markers in common.wgsl');
            }
            this._commonWgsl = this._commonWgsl.replace(re, buildGridProfileWgsl(this.grid));
        }
    }

    configureCanvas() {
        this.context.configure({
            device: this.device,
            format: this.format,
            alphaMode: 'opaque',
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
    }

    async _fetchText(url) {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) {
            throw new Error(`Failed to fetch shader ${url}: HTTP ${res.status}`);
        }
        return res.text();
    }

    async loadShaderModule(relPath, { includeSimPhysics = false, label = relPath } = {}) {
        const cacheKey = `${relPath}|${includeSimPhysics ? 1 : 0}`;
        if (this._shaderCache.has(cacheKey)) {
            return this._shaderCache.get(cacheKey);
        }
        const body = await this._fetchText(`./shaders/${relPath}`);
        const prefix = includeSimPhysics
            ? `${this._commonWgsl}\n// --- sim_physics.wgsl ---\n${this._simPhysicsWgsl}\n// --- ${relPath} ---\n`
            : `${this._commonWgsl}\n// --- ${relPath} ---\n`;
        const code = prefix + body;
        const mod = this.device.createShaderModule({ label, code });
        // Non-blocking compilation diagnostics (never stalls async pipeline compilation!)
        if (mod.getCompilationInfo) {
            mod.getCompilationInfo().then((info) => {
                for (const msg of info.messages) {
                    const tag = `[WGSL ${msg.type}] ${label}:${msg.lineNum}:${msg.linePos}: ${msg.message}`;
                    if (msg.type === 'error') {
                        console.error(tag);
                        if (typeof window !== 'undefined') {
                            window.__webgpuErrors = window.__webgpuErrors || [];
                            window.__webgpuErrors.push(tag);
                        }
                    } else if (msg.type === 'warning') {
                        console.warn(tag);
                    }
                }
            }).catch(() => {});
        }
        this._shaderCache.set(cacheKey, mod);
        return mod;
    }

    createBuffer(size, usage, label = '') {
        const aligned = Math.max(4, Math.ceil(size / 4) * 4);
        return this.device.createBuffer({ label, size: aligned, usage });
    }
}

// =============================================================================
// Optional Zero-Overhead WebGPU Timestamp-Query GPU Pass Profiler
// Inactive by default (0 overhead); enabled via ?profile=1 or setProfiling(true)
// =============================================================================
export const PROFILE_PASSES = [
    'clear_raster',
    'sort',
    'p2g',
    'grid_norm_air',
    'press_div',
    'mg_wcycle',
    'project',
    'g2p_raster',
    'pack_volume',
    'thick_blur',
    'depth_smooth',
    'air_raymarch',
    'fluid_composite',
];

const SIM_PASS_SET = new Set(['clear_raster', 'sort', 'p2g', 'grid_norm_air', 'press_div', 'mg_wcycle', 'project', 'g2p_raster']);

export class GpuProfiler {
    constructor(device, supported) {
        this.device = device;
        this.supported = !!supported;
        this.enabled = false;
        this.active = false;
        this._readbackInFlight = false;
        this._recordedMask = 0;
        this._pendingMask = 0;

        this._passIndex = new Map();
        PROFILE_PASSES.forEach((name, i) => this._passIndex.set(name, i));

        this._history = new Map();
        this._latest = new Map();
        for (const name of PROFILE_PASSES) {
            this._history.set(name, []);
            this._latest.set(name, 0);
        }
        this._samples = 0;
        this._sortSamples = 0;

        if (this.supported) {
            const count = 32;
            this.querySet = device.createQuerySet({ label: 'gpu_ts_queries', type: 'timestamp', count });
            this.resolveBuf = device.createBuffer({
                label: 'gpu_ts_resolve',
                size: count * 8,
                usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
            });
            this.readbackBuf = device.createBuffer({
                label: 'gpu_ts_readback',
                size: count * 8,
                usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
            });
        }
    }

    setEnabled(on) {
        this.enabled = !!on && this.supported;
        if (!this.enabled) this.active = false;
    }

    resetStats() {
        for (const name of PROFILE_PASSES) {
            this._history.set(name, []);
            this._latest.set(name, 0);
        }
        this._samples = 0;
        this._sortSamples = 0;
    }

    beginFrame() {
        this._recordedMask = 0;
        this.active = this.enabled && this.supported && !this._readbackInFlight;
        return this.active;
    }

    timestampWrites(name) {
        if (!this.active) return undefined;
        const idx = this._passIndex.get(name);
        if (idx === undefined) return undefined;
        this._recordedMask |= (1 << idx);
        return {
            querySet: this.querySet,
            beginningOfPassWriteIndex: idx * 2,
            endOfPassWriteIndex: idx * 2 + 1,
        };
    }

    resolve(enc) {
        if (!this.active || this._recordedMask === 0) {
            this._pendingMask = 0;
            return;
        }
        const nSlots = PROFILE_PASSES.length * 2;
        enc.resolveQuerySet(this.querySet, 0, nSlots, this.resolveBuf, 0);
        enc.copyBufferToBuffer(this.resolveBuf, 0, this.readbackBuf, 0, nSlots * 8);
        this._pendingMask = this._recordedMask;
        this.active = false;
    }

    afterSubmit() {
        if (!this._pendingMask || this._readbackInFlight) return;
        const mask = this._pendingMask;
        this._pendingMask = 0;
        this._readbackInFlight = true;
        const nSlots = PROFILE_PASSES.length * 2;

        this.readbackBuf.mapAsync(GPUMapMode.READ, 0, nSlots * 8).then(() => {
            try {
                const ts = new BigUint64Array(this.readbackBuf.getMappedRange(0, nSlots * 8));
                this._samples++;
                for (let i = 0; i < PROFILE_PASSES.length; i++) {
                    if ((mask & (1 << i)) === 0) continue;
                    const t0 = ts[i * 2];
                    const t1 = ts[i * 2 + 1];
                    if (t1 >= t0) {
                        const ms = Number(t1 - t0) * 1e-6;
                        if (ms >= 0 && ms < 500) {
                            const name = PROFILE_PASSES[i];
                            this._latest.set(name, ms);
                            const arr = this._history.get(name);
                            arr.push(ms);
                            if (arr.length > 30) arr.shift();
                            if (name === 'sort') this._sortSamples++;
                        }
                    }
                }
            } finally {
                this.readbackBuf.unmap();
                this._readbackInFlight = false;
            }
        }).catch(() => {
            this._readbackInFlight = false;
        });
    }

    getSummary() {
        const passes = {};
        let simAvgMs = 0;
        let renderAvgMs = 0;
        for (const name of PROFILE_PASSES) {
            const arr = this._history.get(name);
            const avg = arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
            const latest = this._latest.get(name) || 0;
            passes[name] = {
                avgMs: Number(avg.toFixed(3)),
                latestMs: Number(latest.toFixed(3)),
                samples: arr.length,
            };
            if (name === 'sort') continue; // amortized separately (runs every 64 frames)
            if (SIM_PASS_SET.has(name)) simAvgMs += avg;
            else renderAvgMs += avg;
        }
        return {
            supported: this.supported,
            enabled: this.enabled,
            samples: this._samples,
            sortSamples: this._sortSamples,
            simAvgMs: Number(simAvgMs.toFixed(3)),
            renderAvgMs: Number(renderAvgMs.toFixed(3)),
            totalAvgMs: Number((simAvgMs + renderAvgMs).toFixed(3)),
            passes,
        };
    }
}
