// =============================================================================
// Active Closed-Loop Hardware Auto-Grader & Mobile/Desktop Device Profiler
// - Static startup tiering BEFORE VRAM allocation (prevents iOS Jetsam OOM!)
// - Runtime closed-loop EMA frame-time grading with hysteresis, cooldown &
//   oscillation lock (live zero-reset GPU particle resampling + DPR + MG)
// - Desktop browsers stay 100% unchanged at 8.0M unless sustained < 32 FPS
// =============================================================================

import { SIM, GRID_PROFILES, clamp } from './hose_physics.js';

// Phone tiers run on the 8x-faster 96x64x64 mobile grid (~19 MB grid VRAM, 350K = 2.8M desktop density!)
// Keep canvas DPR crisp (>= 1.25, start 1.50 on Retina OLED) — trade particles/MG/volumetrics, NEVER crush sharpness!
const PHONE_TIERS = [
    { particles: 150_000,   dpr: 1.25, mgMode: 'v1', sortEvery: 0,  label: 'P0 · 150K' },
    { particles: 250_000,   dpr: 1.35, mgMode: 'v1', sortEvery: 0,  label: 'P1 · 250K' },
    { particles: 350_000,   dpr: 1.50, mgMode: 'v1', sortEvery: 0,  label: 'P2 · 350K' },
    { particles: 500_000,   dpr: 1.50, mgMode: 'v1', sortEvery: 0,  label: 'P3 · 500K' },
    { particles: 750_000,   dpr: 1.75, mgMode: 'w1', sortEvery: 96, label: 'P4 · 750K' },
    { particles: 1_000_000, dpr: 1.75, mgMode: 'w1', sortEvery: 96, label: 'P5 · 1.0M' },
    { particles: 1_500_000, dpr: 2.00, mgMode: 'w1', sortEvery: 64, label: 'P6 · 1.5M' },
];

// Tablet tiers run on the 96x64x64 grid (750K = 6.0M desktop density, crisp Retina DPR, Jetsam-safe across all iPads!)
const TABLET_TIERS = [
    { particles: 250_000,   dpr: 1.25, mgMode: 'v1', sortEvery: 0,  label: 'T0 · 250K' },
    { particles: 500_000,   dpr: 1.35, mgMode: 'v1', sortEvery: 0,  label: 'T1 · 500K' },
    { particles: 750_000,   dpr: 1.50, mgMode: 'v1', sortEvery: 96, label: 'T2 · 750K' },
    { particles: 1_000_000, dpr: 1.50, mgMode: 'w1', sortEvery: 64, label: 'T3 · 1.0M' },
    { particles: 1_500_000, dpr: 1.75, mgMode: 'w1', sortEvery: 64, label: 'T4 · 1.5M' },
    { particles: 2_000_000, dpr: 2.00, mgMode: 'w1', sortEvery: 64, label: 'T5 · 2.0M' },
];

const DESKTOP_TIERS = [
    { particles: 250_000,   dpr: 0.85, mgMode: 'v1', sortEvery: 128, label: 'D0 · 250K' },
    { particles: 500_000,   dpr: 1.00, mgMode: 'v1', sortEvery: 96,  label: 'D1 · 500K' },
    { particles: 1_000_000, dpr: 1.15, mgMode: 'w1', sortEvery: 64,  label: 'D2 · 1.0M' },
    { particles: 2_000_000, dpr: 1.25, mgMode: 'w1', sortEvery: 64,  label: 'D3 · 2.0M' },
    { particles: 4_000_000, dpr: 1.50, mgMode: 'w1', sortEvery: 64,  label: 'D4 · 4.0M' },
    { particles: 6_000_000, dpr: 1.75, mgMode: 'w1', sortEvery: 64,  label: 'D5 · 6.0M' },
    { particles: 8_000_000, dpr: 2.00, mgMode: 'w1', sortEvery: 64,  label: 'D6 · 8.0M' },
];

export function detectHardwareProfile({ limits, adapterInfo = '', searchParams = null }) {
    const qs = searchParams || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams());
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const maxTouch = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints || 0) : 0;
    const coarse = typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(pointer: coarse)').matches
        : false;
    const isTouch = maxTouch > 0 || coarse;

    const sw = typeof window !== 'undefined' ? (window.screen?.width || window.innerWidth || 1280) : 1280;
    const sh = typeof window !== 'undefined' ? (window.screen?.height || window.innerHeight || 720) : 720;
    const vw = typeof window !== 'undefined' ? (window.innerWidth || sw) : sw;
    const vh = typeof window !== 'undefined' ? (window.innerHeight || sh) : sh;
    const minDim = Math.min(Math.min(sw, sh), Math.min(vw, vh));

    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (ua.includes('Macintosh') && maxTouch > 1);
    const isIPad = /iPad/i.test(ua) || (ua.includes('Macintosh') && maxTouch > 1);
    const isPhoneUA = /iPhone|iPod|Android.*Mobile|Mobile Safari/i.test(ua);
    const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);

    const mobileParam = qs.get('mobile');
    const forceMobile = mobileParam === '1' || mobileParam === 'true' || mobileParam === 'phone';
    const forceTablet = mobileParam === 'tablet';
    const forceDesktop = mobileParam === '0' || mobileParam === 'false';

    const deviceMemory = typeof navigator !== 'undefined' ? (navigator.deviceMemory || 0) : 0;
    const maxBindingBytes = Math.min(
        limits?.maxStorageBufferBindingSize || (128 * 1024 * 1024),
        limits?.maxBufferSize || (256 * 1024 * 1024)
    );
    const maxWgStorage = limits?.maxComputeWorkgroupStorageSize || 16384;
    const adapterLower = String(adapterInfo || '').toLowerCase();
    const isSoftwareGpu = /swiftshader|llvmpipe|lavapipe|basic render/i.test(adapterLower);

    // Determine primary device class
    let deviceClass = 'desktop';
    if (!forceDesktop) {
        if (forceMobile || isPhoneUA || (isTouch && minDim < 600)) {
            deviceClass = 'phone';
        } else if (forceTablet || isIPad || isAndroidTablet || (isTouch && minDim >= 600 && minDim <= 1100)) {
            deviceClass = 'tablet';
        }
    }
    if (deviceClass === 'desktop') {
        const constrainedDesktop =
            isSoftwareGpu ||
            maxBindingBytes < 64 * 1024 * 1024 ||
            maxWgStorage < 16384 ||
            (deviceMemory > 0 && deviceMemory <= 4);
        if (constrainedDesktop) {
            deviceClass = 'desktop-constrained';
        }
    }

    // Safe VRAM particle budget & grid profile selection (desktop stays 100% 192x128x128 @ 8M!)
    const limitParticles = Math.floor(maxBindingBytes / 8);
    let maxParticlesCap = 64_000_000;
    let maxPixels = 1920 * 1080;
    let targetFpsLow = 32;
    let targetFpsHigh = 56;
    let allowUpgrade = false;
    let isMobileUI = false;
    let mobileFast = false;
    let grid = GRID_PROFILES.DESKTOP;
    let rawTiers = DESKTOP_TIERS;
    let startParticles = 8_000_000;

    if (deviceClass === 'phone') {
        isMobileUI = true;
        mobileFast = true;
        grid = GRID_PROFILES.MOBILE;
        maxParticlesCap = 2_000_000; // 2M on 96x64x64 == 16M desktop density, <40 MB total VRAM!
        maxPixels = 1920 * 1080;     // Never silently crush 1.5x-2.0x Super Retina canvas sharpness!
        targetFpsLow = 45;
        targetFpsHigh = 56;
        allowUpgrade = true;
        rawTiers = PHONE_TIERS;
        startParticles = (deviceMemory > 0 && deviceMemory <= 4) ? 250_000 : 350_000;
    } else if (deviceClass === 'tablet') {
        isMobileUI = true;
        mobileFast = false;
        grid = GRID_PROFILES.MOBILE;
        maxParticlesCap = 4_000_000;
        maxPixels = 1920 * 1200;
        targetFpsLow = 45;
        targetFpsHigh = 56;
        allowUpgrade = true;
        rawTiers = TABLET_TIERS;
        startParticles = 750_000;
    } else if (deviceClass === 'desktop-constrained') {
        isMobileUI = false;
        mobileFast = false;
        grid = GRID_PROFILES.DESKTOP;
        maxParticlesCap = Math.min(16_000_000, limitParticles);
        maxPixels = 1920 * 1080;
        targetFpsLow = 32;
        targetFpsHigh = 56;
        allowUpgrade = true;
        rawTiers = DESKTOP_TIERS;
        startParticles = isSoftwareGpu ? 500_000 : (maxBindingBytes < 64 * 1024 * 1024 ? 2_000_000 : 4_000_000);
    }

    // Explicit query overrides for QA benchmarking (?grid=96|192, ?mobileFast=0|1)
    const gridParam = qs.get('grid');
    if (gridParam === '96') {
        grid = GRID_PROFILES.MOBILE;
    } else if (gridParam === '192') {
        grid = GRID_PROFILES.DESKTOP;
    }
    const fastParam = qs.get('mobileFast');
    if (fastParam === '1' || fastParam === 'true') mobileFast = true;
    else if (fastParam === '0' || fastParam === 'false') mobileFast = false;

    const minParticles = grid.PARTICLES_MIN;
    let maxParticles = Math.max(minParticles, Math.min(maxParticlesCap, limitParticles));
    if (maxParticles >= 1_000_000) {
        maxParticles = Math.floor(maxParticles / 1_000_000) * 1_000_000;
    }

    // Filter tier ladder to strictly fit adapter's safe maxParticles
    const tiers = rawTiers
        .filter((t) => t.particles >= minParticles && t.particles <= maxParticles)
        .map((t) => ({ ...t }));
    if (tiers.length === 0) {
        tiers.push({ particles: minParticles, dpr: 1.0, mgMode: 'v1', sortEvery: 0, label: `MIN · ${Math.round(minParticles / 1000)}K` });
    }

    // Choose starting tier closest to startParticles (without exceeding startParticles)
    let startTierIdx = 0;
    for (let i = 0; i < tiers.length; i++) {
        if (tiers[i].particles <= startParticles) startTierIdx = i;
    }

    // Honor explicit URL query overrides (?particles=N, ?autoGrade=0)
    const pParam = qs.get('particles');
    let userLocked = false;
    let initialParticles = tiers[startTierIdx].particles;
    if (pParam !== null) {
        const parsed = parseInt(pParam, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
            initialParticles = clamp(parsed, minParticles, maxParticles);
            userLocked = true;
        }
    }
    const autoParam = qs.get('autoGrade');
    const autoGradeEnabled = !(autoParam === '0' || autoParam === 'false');

    return {
        deviceClass,
        isMobileUI,
        mobileFast,
        grid,
        minParticles,
        isTouch: isTouch || forceMobile || forceTablet,
        isIOS,
        deviceMemory,
        maxBindingBytes,
        maxParticles,
        maxPixels,
        tiers,
        startTierIdx,
        initialParticles,
        targetFpsLow,
        targetFpsHigh,
        allowUpgrade,
        autoGradeEnabled,
        userLocked,
        adapterInfo,
    };
}

export class HardwareGrader {
    constructor(profile) {
        this.profile = profile;
        this.tiers = profile.tiers;
        this.tierIdx = profile.startTierIdx;
        this.enabled = profile.autoGradeEnabled;
        this.userLocked = profile.userLocked;
        this.oscillationLocked = false;

        this.targetFpsLow = profile.targetFpsLow;
        this.targetFpsHigh = profile.targetFpsHigh;
        this.allowUpgrade = profile.allowUpgrade;

        // Closed-loop EMA & hysteresis parameters
        this.emaFrameMs = 16.67;
        this.emaGpuMs = 0.0;
        this._windowMs = 0.0;
        this._windowFrames = 0;
        this._lastChangeTs = 0.0;
        this._cooldownMs = 4000.0;
        this._windowMinMs = 2000.0;
        this._windowMinFrames = 24;

        // Anti-oscillation tracking: max 2 direction reversals -> lock stable tier
        this._lastDir = 0; // -1 = down, +1 = up
        this._reversals = 0;
        this._transitions = [];
        this._simClockMs = 0.0;
    }

    currentTier() {
        return this.tiers[clamp(this.tierIdx, 0, this.tiers.length - 1)];
    }

    setEnabled(on) {
        this.enabled = !!on;
        if (this.enabled) {
            this.oscillationLocked = false;
            this._reversals = 0;
            this._lastDir = 0;
            this._windowMs = 0;
            this._windowFrames = 0;
        }
    }

    lockByUser() {
        this.userLocked = true;
    }

    resetWindow(nowMs = performance.now()) {
        this._windowMs = 0;
        this._windowFrames = 0;
        this._lastChangeTs = nowMs;
    }

    // Feed real frame timing; returns new tier object ONLY when a transition should apply!
    observeFrame(frameMs, { nowMs = performance.now(), skip = false, gpuMs = 0 } = {}) {
        if (skip || !Number.isFinite(frameMs) || frameMs <= 0.5 || frameMs > 250) {
            return null;
        }
        // Smooth EMA update (tracks real sustained performance)
        const alpha = this._windowFrames < 8 ? 0.22 : 0.08;
        this.emaFrameMs = this.emaFrameMs * (1 - alpha) + frameMs * alpha;
        if (gpuMs > 0) {
            this.emaGpuMs = this.emaGpuMs > 0 ? (this.emaGpuMs * 0.90 + gpuMs * 0.10) : gpuMs;
        }

        if (!this.enabled || this.userLocked || this.oscillationLocked) {
            return null;
        }

        this._windowMs += frameMs;
        this._windowFrames += 1;

        if (this._windowMs < this._windowMinMs || this._windowFrames < this._windowMinFrames) {
            return null;
        }
        if (this._lastChangeTs > 0 && (nowMs - this._lastChangeTs) < this._cooldownMs) {
            return null;
        }

        return this._evaluateTransition(nowMs, 'runtime');
    }

    // Deterministic QA hook: feeds synthetic frame time ms through the exact closed-loop controller
    simulateFrameTime(ms, steps = 36) {
        const clampedMs = clamp(Number(ms) || 16.67, 2.0, 200.0);
        // Advance past cooldown so deterministic test invokes cleanly
        this._simClockMs += Math.max(this._cooldownMs + 100.0, steps * clampedMs);
        let applied = null;
        const n = Math.max(this._windowMinFrames, Math.ceil(this._windowMinMs / clampedMs) + 4, steps | 0);
        for (let i = 0; i < n; i++) {
            this._simClockMs += clampedMs;
            const t = this.observeFrame(clampedMs, { nowMs: this._simClockMs, skip: false, gpuMs: clampedMs * 0.72 });
            if (t) {
                applied = t;
                break;
            }
        }
        return {
            transitioned: !!applied,
            tier: this.currentTier(),
            state: this.getState(),
        };
    }

    _evaluateTransition(nowMs, reason) {
        const emaFps = 1000.0 / Math.max(this.emaFrameMs, 0.5);
        let dir = 0;

        if (emaFps < this.targetFpsLow && this.tierIdx > 0) {
            dir = -1;
        } else if (
            this.allowUpgrade &&
            emaFps >= this.targetFpsHigh &&
            this.tierIdx < this.tiers.length - 1 &&
            (this.emaGpuMs <= 0 || this.emaGpuMs < 13.5)
        ) {
            dir = +1;
        }

        this._windowMs = 0;
        this._windowFrames = 0;
        if (dir === 0) return null;

        // Track reversals to guarantee zero ping-pong oscillation
        if (this._lastDir !== 0 && dir !== this._lastDir) {
            this._reversals += 1;
            if (this._reversals >= 2) {
                // Lock on the lower safe tier
                if (dir === -1 && this.tierIdx > 0) {
                    this.tierIdx -= 1;
                    this._lastChangeTs = nowMs;
                    this._transitions.push({ dir, tierIdx: this.tierIdx, emaFps: Number(emaFps.toFixed(1)), reason: `${reason}:lock` });
                }
                this.oscillationLocked = true;
                return dir === -1 ? this.currentTier() : null;
            }
        }

        this._lastDir = dir;
        this.tierIdx = clamp(this.tierIdx + dir, 0, this.tiers.length - 1);
        this._lastChangeTs = nowMs;
        const nextTier = this.currentTier();
        this._transitions.push({
            dir,
            tierIdx: this.tierIdx,
            label: nextTier.label,
            emaFps: Number(emaFps.toFixed(1)),
            reason,
        });
        if (this._transitions.length > 16) this._transitions.shift();
        return nextTier;
    }

    getState() {
        const tier = this.currentTier();
        const emaFps = 1000.0 / Math.max(this.emaFrameMs, 0.5);
        return {
            deviceClass: this.profile.deviceClass,
            isMobileUI: this.profile.isMobileUI,
            isTouch: this.profile.isTouch,
            enabled: this.enabled,
            userLocked: this.userLocked,
            oscillationLocked: this.oscillationLocked,
            reversals: this._reversals,
            tierIdx: this.tierIdx,
            tierCount: this.tiers.length,
            tierLabel: tier.label,
            targetParticles: tier.particles,
            dprCap: tier.dpr,
            mgMode: tier.mgMode,
            sortEvery: tier.sortEvery,
            emaFrameMs: Number(this.emaFrameMs.toFixed(2)),
            emaFps: Number(emaFps.toFixed(1)),
            targetFpsLow: this.targetFpsLow,
            targetFpsHigh: this.targetFpsHigh,
            allowUpgrade: this.allowUpgrade,
            maxParticles: this.profile.maxParticles,
            maxPixels: this.profile.maxPixels,
            transitions: this._transitions.slice(-6),
        };
    }
}
