// =============================================================================
// WebGPU Context, Limit Negotiation, Auto-Adapted Particle Budget & WGSL Loader
// Zero-extension Core WebGPU (works on Chrome, Safari, Edge, Firefox)
// =============================================================================

export const PARTICLES_MIN = 500_000;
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
        this.maxWorkgroupStorage = 16384;
        this._shaderCache = new Map();
        this._commonWgsl = '';
        this._simPhysicsWgsl = '';
    }

    async init(canvas) {
        if (!navigator.gpu) {
            throw new Error(
                'WebGPU is not available in this browser. Try Chrome 113+, Edge 113+, or Safari 18+ on Apple Silicon / desktop GPU.'
            );
        }

        this.canvas = canvas;
        this.adapter = await navigator.gpu.requestAdapter({
            powerPreference: 'high-performance',
        });
        if (!this.adapter) {
            throw new Error('No compatible WebGPU GPU adapter was found.');
        }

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

        this.device = await this.adapter.requestDevice({ requiredLimits });
        this.limits = this.device.limits;
        this.maxWorkgroupStorage = this.limits.maxComputeWorkgroupStorageSize;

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

        // Compute safe particle budget: each particle buffer is 8 bytes/particle (pos_aux & vel_aux)
        const maxBindingBytes = Math.min(
            this.limits.maxStorageBufferBindingSize,
            this.limits.maxBufferSize
        );
        const byLimit = Math.floor(maxBindingBytes / 8);
        // Reserve headroom so 4 banks (A/B pos+vel) + ~150MB grid never exceed browser memory
        this.maxParticles = Math.max(
            PARTICLES_MIN,
            Math.min(MAX_WEB_PARTICLES_CAP, byLimit)
        );
        // Round maxParticles cleanly to 1M (or 250k)
        if (this.maxParticles >= 1_000_000) {
            this.maxParticles = Math.floor(this.maxParticles / 1_000_000) * 1_000_000;
        }
        // Default 8,000,000 whenever storage binding >= 64 MB, else auto-scale cleanly
        if (maxBindingBytes >= DEFAULT_PARTICLES * 8) {
            this.defaultParticles = DEFAULT_PARTICLES;
        } else {
            this.defaultParticles = Math.max(
                PARTICLES_MIN,
                Math.floor((this.maxParticles * 0.5) / 250_000) * 250_000
            );
        }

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

        // Preload shared WGSL headers once
        [this._commonWgsl, this._simPhysicsWgsl] = await Promise.all([
            this._fetchText('./shaders/common.wgsl'),
            this._fetchText('./shaders/sim/sim_physics.wgsl'),
        ]);
    }

    configureCanvas() {
        this.context.configure({
            device: this.device,
            format: this.format,
            alphaMode: 'opaque',
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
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
        // Check compilation messages immediately so any WGSL error reports exact filename & line
        if (mod.getCompilationInfo) {
            const info = await mod.getCompilationInfo();
            for (const msg of info.messages) {
                const tag = `[WGSL ${msg.type}] ${label}:${msg.lineNum}:${msg.linePos}: ${msg.message}`;
                if (msg.type === 'error') {
                    console.error(tag);
                    if (typeof window !== 'undefined') {
                        window.__webgpuErrors = window.__webgpuErrors || [];
                        window.__webgpuErrors.push(tag);
                    }
                    throw new Error(tag);
                } else if (msg.type === 'warning') {
                    console.warn(tag);
                }
            }
        }
        this._shaderCache.set(cacheKey, mod);
        return mod;
    }

    createBuffer(size, usage, label = '') {
        const aligned = Math.max(4, Math.ceil(size / 4) * 4);
        return this.device.createBuffer({ label, size: aligned, usage });
    }
}
