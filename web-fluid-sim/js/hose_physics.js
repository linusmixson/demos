// =============================================================================
// Shared Simulation Constants, Orbit Camera, Raycaster & 8-Substep Elastic Hose
// 1:1 port of vulkan-fluid-sim/include/sim_shared.h & src/main.cpp
// =============================================================================

export const GRID_PROFILES = {
    DESKTOP: {
        key: 'desktop',
        label: '192x128x128',
        GRID_X: 192,
        GRID_Y: 128,
        GRID_Z: 128,
        GRID_CELLS: 192 * 128 * 128,
        VOL_X: 96,
        VOL_Y: 64,
        VOL_Z: 64,
        MG_L1_CELLS: 96 * 64 * 64,
        MG_L2_CELLS: 48 * 32 * 32,
        MG_L3_CELLS: 24 * 16 * 16,
        MG_OFF_L1: 0,
        MG_OFF_L2: 96 * 64 * 64,
        MG_OFF_L3: 96 * 64 * 64 + 48 * 32 * 32,
        MG_COARSE_CELLS: 96 * 64 * 64 + 48 * 32 * 32 + 24 * 16 * 16,
        CELL_SIZE: 0.03125,
        INV_CELL_SIZE: 32.0,
        GRID_VOL_RATIO: 1.0,
        SORT_MAX_BINS: 393216,
        SORT_MAX_BLOCKS: 384,
        PARTICLES_MIN: 250_000,
    },
    MOBILE: {
        key: 'mobile',
        label: '96x64x64',
        GRID_X: 96,
        GRID_Y: 64,
        GRID_Z: 64,
        GRID_CELLS: 96 * 64 * 64,
        VOL_X: 48,
        VOL_Y: 32,
        VOL_Z: 32,
        MG_L1_CELLS: 48 * 32 * 32,
        MG_L2_CELLS: 24 * 16 * 16,
        MG_L3_CELLS: 12 * 8 * 8,
        MG_OFF_L1: 0,
        MG_OFF_L2: 48 * 32 * 32,
        MG_OFF_L3: 48 * 32 * 32 + 24 * 16 * 16,
        MG_COARSE_CELLS: 48 * 32 * 32 + 24 * 16 * 16 + 12 * 8 * 8,
        CELL_SIZE: 0.0625,
        INV_CELL_SIZE: 16.0,
        GRID_VOL_RATIO: 8.0,
        SORT_MAX_BINS: 49152,
        SORT_MAX_BLOCKS: 48,
        PARTICLES_MIN: 150_000,
    },
};

export function buildGridProfileWgsl(g) {
    const lx1 = g.GRID_X >> 1, ly1 = g.GRID_Y >> 1, lz1 = g.GRID_Z >> 1;
    const lx2 = g.GRID_X >> 2, ly2 = g.GRID_Y >> 2, lz2 = g.GRID_Z >> 2;
    const lx3 = g.GRID_X >> 3, ly3 = g.GRID_Y >> 3, lz3 = g.GRID_Z >> 3;
    return [
        '// >>> GRID_PROFILE_BEGIN >>>',
        `const GRID_X: u32 = ${g.GRID_X}u;`,
        `const GRID_Y: u32 = ${g.GRID_Y}u;`,
        `const GRID_Z: u32 = ${g.GRID_Z}u;`,
        `const GRID_CELLS: u32 = ${g.GRID_CELLS}u;`,
        `const VOL_X: u32 = ${g.VOL_X}u;`,
        `const VOL_Y: u32 = ${g.VOL_Y}u;`,
        `const VOL_Z: u32 = ${g.VOL_Z}u;`,
        `const VOL_DIM: vec3<i32> = vec3<i32>(${g.VOL_X}, ${g.VOL_Y}, ${g.VOL_Z});`,
        `const MG_DIM_L0: vec3<i32> = vec3<i32>(${g.GRID_X}, ${g.GRID_Y}, ${g.GRID_Z});`,
        `const MG_DIM_L1: vec3<i32> = vec3<i32>(${lx1}, ${ly1}, ${lz1});`,
        `const MG_DIM_L2: vec3<i32> = vec3<i32>(${lx2}, ${ly2}, ${lz2});`,
        `const MG_DIM_L3: vec3<i32> = vec3<i32>(${lx3}, ${ly3}, ${lz3});`,
        `const MG_OFF_L1: u32 = ${g.MG_OFF_L1}u;`,
        `const MG_OFF_L2: u32 = ${g.MG_OFF_L2}u;`,
        `const MG_OFF_L3: u32 = ${g.MG_OFF_L3}u;`,
        `const MG_COARSE_CELLS: u32 = ${g.MG_COARSE_CELLS}u;`,
        `const GRID_DIM: vec3<i32> = vec3<i32>(${g.GRID_X}, ${g.GRID_Y}, ${g.GRID_Z});`,
        'const DOMAIN_MIN: vec3<f32> = vec3<f32>(0.0, 0.0, 0.0);',
        'const DOMAIN_MAX: vec3<f32> = vec3<f32>(6.0, 4.0, 4.0);',
        `const CELL_SIZE: f32 = ${g.CELL_SIZE};`,
        `const INV_CELL_SIZE: f32 = ${g.INV_CELL_SIZE.toFixed(1)};`,
        `const GRID_VOL_RATIO: f32 = ${g.GRID_VOL_RATIO.toFixed(1)};`,
        `const SORT_MAX_BINS: u32   = ${g.SORT_MAX_BINS}u;`,
        `const SORT_MAX_BLOCKS: u32 = ${g.SORT_MAX_BLOCKS}u;`,
        '// <<< GRID_PROFILE_END <<<',
    ].join('\n');
}

export const SIM = {
    GRID_X: 192,
    GRID_Y: 128,
    GRID_Z: 128,
    GRID_CELLS: 192 * 128 * 128, // 3,145,728

    VOL_X: 96,
    VOL_Y: 64,
    VOL_Z: 64,

    MG_L1_CELLS: 96 * 64 * 64,
    MG_L2_CELLS: 48 * 32 * 32,
    MG_L3_CELLS: 24 * 16 * 16,
    MG_COARSE_CELLS: 96 * 64 * 64 + 48 * 32 * 32 + 24 * 16 * 16, // 448,512

    DOMAIN_MIN_X: 0.0,
    DOMAIN_MIN_Y: 0.0,
    DOMAIN_MIN_Z: 0.0,
    DOMAIN_MAX_X: 6.0,
    DOMAIN_MAX_Y: 4.0,
    DOMAIN_MAX_Z: 4.0,
    CELL_SIZE: 0.03125,

    REFERENCE_PARTICLES: 8_000_000,
    PARTICLES_MIN: 250_000,
    PUMP_MIN_PARTICLES: 50_000,

    WG_PARTICLE_X: 256,
    PARTICLE_DISPATCH_X_STRIDE: 32768,
    WG_GRID_X: 8,
    WG_GRID_Y: 8,
    WG_GRID_Z: 4,
    WG_IMAGE_X: 16,
    WG_IMAGE_Y: 16,

    SORT_BLOCK_SIZE: 1024,
    SORT_MAX_BINS: 393216,
    SORT_MAX_BLOCKS: 384,
    DEFAULT_SORT_SHIFT: 2, // 4^3 = 49,152 bins (48 blocks)
    DEFAULT_SORT_EVERY: 64,

    SCENARIO_DAM_CHAMBER: 0,
    SCENARIO_AIR_CANNON: 1,
    SCENARIO_PRESSURE_DROP: 2,

    VIZ_COMBINED: 0,
    VIZ_FLUID_ONLY: 1,
    VIZ_AIR_VOLUME: 2,
    VIZ_PRESSURE_PARTICLES: 3,

    TOOL_STIR: 0,
    TOOL_AIRJET: 1,
    TOOL_VORTEX: 2,
    TOOL_BLAST: 3,
    TOOL_HOSE: 4,
    TOOL_PUMP: 5,
    TOOL_AIR_VAC: 6,

    UI_TOOL_STIR: 0,
    UI_TOOL_VORTEX: 1,
    UI_TOOL_BLAST: 2,
    UI_TOOL_HOSE: 3,
    UI_TOOL_COUNT: 4,

    // Pure-shader HUD flags, hover IDs & logical-pixel layout (1:1 with shaders/common.wgsl)
    HUD_FLAG_SHOW: 1 << 0,
    HUD_FLAG_DROPDOWN: 1 << 1,
    HUD_FLAG_INVERT: 1 << 2,
    HUD_FLAG_DRAG_STRENGTH: 1 << 3,
    HUD_FLAG_DRAG_RADIUS: 1 << 4,
    HUD_FLAG_DRAG_PARTICLES: 1 << 5,
    HUD_FLAG_HOSE_AIR: 1 << 6,
    HUD_FLAG_MOBILE: 1 << 7,

    HUD_HOVER_NONE: 0,
    HUD_HOVER_DROPDOWN: 1,
    HUD_HOVER_ITEM_0: 2,
    HUD_HOVER_ITEM_1: 3,
    HUD_HOVER_ITEM_2: 4,
    HUD_HOVER_ITEM_3: 5,
    HUD_HOVER_STRENGTH: 6,
    HUD_HOVER_RADIUS: 7,
    HUD_HOVER_INVERT: 8,
    HUD_HOVER_MEDIUM: 9,
    HUD_HOVER_PARTICLES: 10,

    HUD_PANEL_X: 18.0,
    HUD_PANEL_Y: 18.0,
    HUD_PANEL_W: 244.0,
    HUD_PANEL_H: 278.0,
    HUD_INNER_X0: 30.0,
    HUD_INNER_X1: 250.0,
    HUD_TRACK_X0: 36.0,
    HUD_TRACK_X1: 244.0,
    HUD_DROPDOWN_Y0: 40.0,
    HUD_DROPDOWN_Y1: 68.0,
    HUD_MENU_Y0: 70.0,
    HUD_MENU_ROW_H: 30.0,
    HUD_STRENGTH_Y0: 92.0,
    HUD_STRENGTH_Y1: 114.0,
    HUD_RADIUS_Y0: 138.0,
    HUD_RADIUS_Y1: 160.0,
    HUD_INVERT_Y0: 172.0,
    HUD_INVERT_Y1: 198.0,
    HUD_MEDIUM_Y0: 206.0,
    HUD_MEDIUM_Y1: 232.0,
    HUD_PARTICLES_Y0: 256.0,
    HUD_PARTICLES_Y1: 278.0,
    HUD_PARTICLES_LABEL_Y: 242.0,
    HUD_TOGGLE_ROW_STEP: 34.0,

    TOOL_STRENGTH_MIN: 0.20,
    TOOL_STRENGTH_MAX: 3.00,
    TOOL_RADIUS_MIN: 0.25,
    TOOL_RADIUS_MAX: 1.25,

    APERTURE_HOSE_BODY_R_FACTOR: 0.42,
    APERTURE_PUMP_BODY_R_FACTOR: 0.46,
    APERTURE_BODY_LEN_FACTOR: 0.90,
    APERTURE_HOSE_TUBE_R_FACTOR: 0.135,

    SIM_FLAG_STATS: 1 << 0,
    SIM_FLAG_FUSED_RASTER: 1 << 1,
    SIM_FLAG_FLIP_Z_ORDER: 1 << 2,

    DAM_BAFFLE_MIN: [3.65, 1.15, 0.0],
    DAM_BAFFLE_MAX: [3.85, 4.00, 4.0],

    CANNON_NOZZLE_POS: [2.35, 3.55, 2.00],
    CANNON_NOZZLE_DIR: [0.3192252, -0.9476789, 0.0],
    CANNON_NOZZLE_RADIUS: 0.38,
};

export function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

export function effectiveToolMode(mode, invert) {
    if (invert) {
        if (mode === SIM.TOOL_HOSE) return SIM.TOOL_PUMP;
        if (mode === SIM.TOOL_PUMP) return SIM.TOOL_HOSE;
        if (mode === SIM.TOOL_AIRJET) return SIM.TOOL_AIR_VAC;
        if (mode === SIM.TOOL_AIR_VAC) return SIM.TOOL_AIRJET;
    }
    return mode;
}

export function isApertureHardwareTool(effTool) {
    return (
        effTool === SIM.TOOL_AIRJET ||
        effTool === SIM.TOOL_HOSE ||
        effTool === SIM.TOOL_PUMP ||
        effTool === SIM.TOOL_AIR_VAC
    );
}

export function internalToolFromUi(uiTool, hoseAir) {
    switch (uiTool) {
        case SIM.UI_TOOL_STIR: return SIM.TOOL_STIR;
        case SIM.UI_TOOL_VORTEX: return SIM.TOOL_VORTEX;
        case SIM.UI_TOOL_BLAST: return SIM.TOOL_BLAST;
        case SIM.UI_TOOL_HOSE: return hoseAir ? SIM.TOOL_AIRJET : SIM.TOOL_HOSE;
        default: return SIM.TOOL_HOSE;
    }
}

// Context-sensitive HUD layout helpers (1:1 with shaders/common.wgsl & vulkan-fluid-sim)
// STIR omits INVERT + MEDIUM (panel_h=210); VORTEX/BLAST omit MEDIUM (panel_h=244); HOSE shows all (panel_h=278)
export function hudHasInvert(uiTool) {
    return uiTool !== SIM.UI_TOOL_STIR;
}

export function hudHasMedium(uiTool) {
    return uiTool === SIM.UI_TOOL_HOSE;
}

export function hudRowShift(uiTool) {
    return (hudHasInvert(uiTool) ? 0.0 : SIM.HUD_TOGGLE_ROW_STEP)
         + (hudHasMedium(uiTool) ? 0.0 : SIM.HUD_TOGGLE_ROW_STEP);
}

export function hudPanelH(uiTool) {
    return SIM.HUD_PANEL_H - hudRowShift(uiTool);
}

export function hudParticlesY0(uiTool) {
    return SIM.HUD_PARTICLES_Y0 - hudRowShift(uiTool);
}

export function hudParticlesY1(uiTool) {
    return SIM.HUD_PARTICLES_Y1 - hudRowShift(uiTool);
}

export function hudParticlesLabelY(uiTool) {
    return SIM.HUD_PARTICLES_LABEL_Y - hudRowShift(uiTool);
}

export function computeThickStride(numParticles) {
    let target = Math.floor((numParticles + 1_000_000) / 2_000_000);
    if (target < 1) target = 1;
    let p2 = 1;
    while (p2 < target && p2 < 1024) p2 <<= 1;
    return p2;
}

export function particleNormFromCount(n, nMax, nMin = SIM.PARTICLES_MIN) {
    const lo = nMin;
    const hi = Math.max(lo * 2, nMax);
    const cur = clamp(n, lo, hi);
    return clamp(Math.log(cur / lo) / Math.log(hi / lo), 0, 1);
}

export function particleCountFromNorm(t, nMax, nMin = SIM.PARTICLES_MIN) {
    const lo = nMin;
    const hi = Math.max(lo * 2, nMax);
    const raw = lo * Math.pow(hi / lo, clamp(t, 0, 1));
    let step = 50_000;
    if (raw >= 50_000_000) step = 2_000_000;
    else if (raw >= 10_000_000) step = 1_000_000;
    else if (raw >= 2_000_000) step = 250_000;
    else if (raw >= 1_000_000) step = 100_000;
    return Math.round(clamp(Math.round(raw / step) * step, lo, hi));
}

export function formatParticleCount(n) {
    const m = n * 1e-6;
    if (m >= 100) return `${m.toFixed(0)}M`;
    if (m >= 10) return `${m.toFixed(1)}M`;
    return `${m.toFixed(2)}M`;
}

// -----------------------------------------------------------------------------
// 3D Vector Math Helpers
// -----------------------------------------------------------------------------
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ];
}
function normalize3(v) {
    const len = Math.hypot(v[0], v[1], v[2]);
    if (len < 1e-8) return [0, 0, -1];
    return [v[0] / len, v[1] / len, v[2] / len];
}

export function apertureUpAxis(effTool, vel) {
    if (effTool === SIM.TOOL_HOSE || effTool === SIM.TOOL_AIRJET) {
        const vl = Math.hypot(vel[0], vel[1], vel[2]);
        let pour = vl > 1e-4 ? [vel[0] / vl, vel[1] / vl, vel[2] / vl] : [0, -1, 0];
        if (pour[1] > -0.25) {
            pour = normalize3([pour[0], -0.25, pour[2]]);
        }
        return [-pour[0], -pour[1], -pour[2]];
    }
    return normalize3([
        clamp(-vel[0] * 0.16, -0.28, 0.28),
        1.0,
        clamp(-vel[2] * 0.16, -0.28, 0.28),
    ]);
}

// -----------------------------------------------------------------------------
// Solid Wall & Dam-Chamber Baffle Collision Resolution
// -----------------------------------------------------------------------------
function resolveSolidAABB(pos, vel, bmin, bmax, pad, restitution, allowTopPush) {
    const x0 = bmin[0] - pad, x1 = bmax[0] + pad;
    const y0 = bmin[1] - pad, y1 = bmax[1] + pad;
    const z0 = bmin[2] - pad, z1 = bmax[2] + pad;
    if (pos[0] <= x0 || pos[0] >= x1 || pos[1] <= y0 || pos[1] >= y1 || pos[2] <= z0 || pos[2] >= z1) {
        return;
    }
    const dxLo = pos[0] - x0;
    const dxHi = x1 - pos[0];
    const dyLo = pos[1] - y0;
    const dyHi = allowTopPush ? (y1 - pos[1]) : 1e9;
    const dzLo = pos[2] - z0;
    const dzHi = z1 - pos[2];

    let best = dxLo;
    let face = 0;
    if (dxHi < best) { best = dxHi; face = 1; }
    if (dyLo < best) { best = dyLo; face = 2; }
    if (dyHi < best) { best = dyHi; face = 3; }
    if (dzLo < best) { best = dzLo; face = 4; }
    if (dzHi < best) { best = dzHi; face = 5; }

    switch (face) {
        case 0: pos[0] = x0; if (vel && vel[0] > 0) vel[0] = -vel[0] * restitution; break;
        case 1: pos[0] = x1; if (vel && vel[0] < 0) vel[0] = -vel[0] * restitution; break;
        case 2: pos[1] = y0; if (vel && vel[1] > 0) vel[1] = -vel[1] * restitution; break;
        case 3: pos[1] = y1; if (vel && vel[1] < 0) vel[1] = -vel[1] * restitution; break;
        case 4: pos[2] = z0; if (vel && vel[2] > 0) vel[2] = -vel[2] * restitution; break;
        case 5: pos[2] = z1; if (vel && vel[2] < 0) vel[2] = -vel[2] * restitution; break;
    }
}

const W_LEFT_MIN  = [-0.04, 0.0, -0.04];
const W_LEFT_MAX  = [ 0.03, SIM.DOMAIN_MAX_Y, SIM.DOMAIN_MAX_Z + 0.04];
const W_RIGHT_MIN = [SIM.DOMAIN_MAX_X - 0.03, 0.0, -0.04];
const W_RIGHT_MAX = [SIM.DOMAIN_MAX_X + 0.04, SIM.DOMAIN_MAX_Y, SIM.DOMAIN_MAX_Z + 0.04];
const W_BACK_MIN  = [-0.04, 0.0, -0.04];
const W_BACK_MAX  = [SIM.DOMAIN_MAX_X + 0.04, SIM.DOMAIN_MAX_Y, 0.03];
const W_FRONT_MIN = [-0.04, 0.0, SIM.DOMAIN_MAX_Z - 0.03];
const W_FRONT_MAX = [SIM.DOMAIN_MAX_X + 0.04, SIM.DOMAIN_MAX_Y, SIM.DOMAIN_MAX_Z + 0.04];

function resolveApertureWallBaffle(pos, vel, bodyPad, floorPad, yCeilingCap, scenarioId, restitution, enforceOuterBounds) {
    if (pos[1] < floorPad) {
        pos[1] = floorPad;
        if (vel && vel[1] < 0) vel[1] = -vel[1] * restitution;
    }
    if (yCeilingCap > floorPad && pos[1] > yCeilingCap) {
        pos[1] = yCeilingCap;
        if (vel && vel[1] > 0) vel[1] = -vel[1] * restitution;
    }
    if (enforceOuterBounds) {
        const ox0 = SIM.DOMAIN_MIN_X - 0.60, ox1 = SIM.DOMAIN_MAX_X + 0.60;
        const oz0 = SIM.DOMAIN_MIN_Z - 0.40, oz1 = SIM.DOMAIN_MAX_Z + 0.40;
        if (pos[0] < ox0) { pos[0] = ox0; if (vel && vel[0] < 0) vel[0] = -vel[0] * restitution; }
        if (pos[0] > ox1) { pos[0] = ox1; if (vel && vel[0] > 0) vel[0] = -vel[0] * restitution; }
        if (pos[2] < oz0) { pos[2] = oz0; if (vel && vel[2] < 0) vel[2] = -vel[2] * restitution; }
        if (pos[2] > oz1) { pos[2] = oz1; if (vel && vel[2] > 0) vel[2] = -vel[2] * restitution; }
    }

    resolveSolidAABB(pos, vel, W_LEFT_MIN,  W_LEFT_MAX,  bodyPad, restitution, true);
    resolveSolidAABB(pos, vel, W_RIGHT_MIN, W_RIGHT_MAX, bodyPad, restitution, true);
    resolveSolidAABB(pos, vel, W_BACK_MIN,  W_BACK_MAX,  bodyPad, restitution, true);
    resolveSolidAABB(pos, vel, W_FRONT_MIN, W_FRONT_MAX, bodyPad, restitution, true);

    if (scenarioId === SIM.SCENARIO_DAM_CHAMBER) {
        resolveSolidAABB(pos, vel, SIM.DAM_BAFFLE_MIN, SIM.DAM_BAFFLE_MAX, bodyPad, restitution, true);
    }
}

// -----------------------------------------------------------------------------
// 2-Node Elastic Springy Corrugated Hose + Pneumatic Drop-Down Physics
// -----------------------------------------------------------------------------
export class ElasticHoseSpring {
    constructor() {
        this.headPos  = [3.0, 2.2, 2.0];
        this.headVel  = [0.0, 0.0, 0.0];
        this.ctrl1Pos = [3.0, 3.6, 2.0];
        this.ctrl1Vel = [0.0, 0.0, 0.0];
        this.ctrl2Pos = [3.0, 4.9, 2.0];
        this.ctrl2Vel = [0.0, 0.0, 0.0];
        this.initialized = false;
    }

    static fixedAnchor() {
        return [
            0.5 * (SIM.DOMAIN_MIN_X + SIM.DOMAIN_MAX_X),
            SIM.DOMAIN_MAX_Y + 2.2,
            0.5 * (SIM.DOMAIN_MIN_Z + SIM.DOMAIN_MAX_Z),
        ];
    }

    static bodyRadiusFor(effTool, r) {
        const rr = Math.max(r, 0.20);
        return ((effTool === SIM.TOOL_PUMP || effTool === SIM.TOOL_AIR_VAC)
            ? SIM.APERTURE_PUMP_BODY_R_FACTOR
            : SIM.APERTURE_HOSE_BODY_R_FACTOR) * rr;
    }

    static computeRestNodes(anchor, neck, axU) {
        const dx = anchor[0] - neck[0];
        const dy = anchor[1] - neck[1];
        const dz = anchor[2] - neck[2];
        const chordLen = Math.hypot(dx, dy, dz);
        const stretch = clamp(chordLen / 3.2, 0.55, 1.90);
        const sag = clamp(0.85 + 0.55 * Math.max(0.0, 3.6 - chordLen), 0.25, 1.55);
        const lead = Math.min(0.32 * chordLen, 0.65);

        const t1 = [
            neck[0] * 0.64 + anchor[0] * 0.36,
            neck[1] * 0.64 + anchor[1] * 0.36 - sag * 0.92,
            neck[2] * 0.64 + anchor[2] * 0.36,
        ];
        const r1 = [
            (neck[0] + axU[0] * lead) * 0.36 + t1[0] * 0.64,
            (neck[1] + axU[1] * lead) * 0.36 + t1[1] * 0.64,
            (neck[2] + axU[2] * lead) * 0.36 + t1[2] * 0.64,
        ];

        const drop = Math.min(0.36 * chordLen, 0.95);
        const t2 = [
            neck[0] * 0.30 + anchor[0] * 0.70,
            neck[1] * 0.30 + anchor[1] * 0.70 - sag * 0.55,
            neck[2] * 0.30 + anchor[2] * 0.70,
        ];
        const r2 = [
            t2[0] * 0.55 + anchor[0] * 0.45,
            t2[1] * 0.55 + (anchor[1] - drop) * 0.45,
            t2[2] * 0.55 + anchor[2] * 0.45,
        ];
        return { r1, r2, stretch };
    }

    static resolveNozzleCapsule(mouth, vel, axU, r, bodyPad, floorPad, yCap, scenarioId, restitution) {
        resolveApertureWallBaffle(mouth, vel, bodyPad, floorPad, yCap, scenarioId, restitution, true);
        const bodyLen = SIM.APERTURE_BODY_LEN_FACTOR * r;
        const neckOrig = [mouth[0] + axU[0] * bodyLen, mouth[1] + axU[1] * bodyLen, mouth[2] + axU[2] * bodyLen];
        const neck = [neckOrig[0], neckOrig[1], neckOrig[2]];
        resolveApertureWallBaffle(neck, vel, bodyPad, floorPad, 0.0, scenarioId, restitution, true);
        const px = neck[0] - neckOrig[0], py = neck[1] - neckOrig[1], pz = neck[2] - neckOrig[2];
        if (px * px + py * py + pz * pz > 1e-8) {
            mouth[0] += px; mouth[1] += py; mouth[2] += pz;
            resolveApertureWallBaffle(mouth, vel, bodyPad, floorPad, yCap, scenarioId, restitution, true);
        }
    }

    static drapeHoseNodes(neck, c1, v1, c2, v2, anchor, hosePad, scenarioId, restitution) {
        resolveApertureWallBaffle(c1, v1, hosePad, 0.20, 0.0, scenarioId, restitution, false);
        resolveApertureWallBaffle(c2, v2, hosePad, 0.20, 0.0, scenarioId, restitution, false);

        const drapeMid = (a, b, nodeA, velA, nodeB, velB) => {
            const mx = 0.5 * (a[0] + b[0]), my = 0.5 * (a[1] + b[1]), mz = 0.5 * (a[2] + b[2]);
            const mid = [mx, my, mz];
            resolveApertureWallBaffle(mid, null, hosePad, 0.20, 0.0, scenarioId, 0.0, false);
            const px = mid[0] - mx, py = mid[1] - my, pz = mid[2] - mz;
            if (px * px + py * py + pz * pz > 1e-8) {
                if (nodeB) {
                    nodeA[0] += px * 0.75; nodeA[1] += py * 0.75; nodeA[2] += pz * 0.75;
                    nodeB[0] += px * 0.75; nodeB[1] += py * 0.75; nodeB[2] += pz * 0.75;
                    if (velA) { velA[0] *= 0.85; velA[1] *= 0.85; velA[2] *= 0.85; }
                    if (velB) { velB[0] *= 0.85; velB[1] *= 0.85; velB[2] *= 0.85; }
                } else {
                    nodeA[0] += px * 1.15; nodeA[1] += py * 1.15; nodeA[2] += pz * 1.15;
                    if (velA) { velA[0] *= 0.85; velA[1] *= 0.85; velA[2] *= 0.85; }
                }
            }
        };

        drapeMid(neck, c1, c1, v1, null, null);
        drapeMid(c1, c2, c1, v1, c2, v2);
        drapeMid(c2, anchor, c2, v2, null, null);
        resolveApertureWallBaffle(c1, v1, hosePad, 0.20, 0.0, scenarioId, restitution, false);
        resolveApertureWallBaffle(c2, v2, hosePad, 0.20, 0.0, scenarioId, restitution, false);
    }

    resetForDrop(targetPos, r) {
        const anchor = ElasticHoseSpring.fixedAnchor();
        const yCeiling = SIM.DOMAIN_MAX_Y + 3.2;
        this.headPos = [targetPos[0], yCeiling, targetPos[2]];
        this.headVel = [0, -14.0, 0];
        const targetNeck = [
            targetPos[0],
            targetPos[1] + SIM.APERTURE_BODY_LEN_FACTOR * Math.max(r, 0.20),
            targetPos[2],
        ];
        this.ctrl1Pos = [
            anchor[0] * 0.55 + targetNeck[0] * 0.45,
            anchor[1] - 0.85,
            anchor[2] * 0.55 + targetNeck[2] * 0.45,
        ];
        this.ctrl1Vel = [0, -8.0, 0];
        this.ctrl2Pos = [
            anchor[0] * 0.80 + targetNeck[0] * 0.20,
            anchor[1] - 0.35,
            anchor[2] * 0.80 + targetNeck[2] * 0.20,
        ];
        this.ctrl2Vel = [0, -4.5, 0];
        this.initialized = true;
    }

    updateInteractive(renderTool, simTool, targetHit, effTool, scenarioId, dtWall) {
        const anchor = ElasticHoseSpring.fixedAnchor();
        const r = Math.max(renderTool.radius, 0.20);
        const bodyR = ElasticHoseSpring.bodyRadiusFor(effTool, r);
        const hoseR = SIM.APERTURE_HOSE_TUBE_R_FACTOR * r;
        const wallPad = bodyR + 0.03;
        const hosePad = hoseR + 0.03;
        const floorPad = 0.04 + 0.14 * r;
        const yMaxLift = SIM.DOMAIN_MAX_Y + 1.55;
        const axU = apertureUpAxis(effTool, renderTool.vel);

        const clampedTarget = [
            clamp(targetHit[0], SIM.DOMAIN_MIN_X - 0.80, SIM.DOMAIN_MAX_X + 0.80),
            clamp(targetHit[1], floorPad, yMaxLift),
            clamp(targetHit[2], SIM.DOMAIN_MIN_Z - 0.60, SIM.DOMAIN_MAX_Z + 0.60),
        ];

        let stretch = 1.0;
        let r1 = this.ctrl1Pos;
        let r2 = this.ctrl2Pos;

        if (!this.initialized) {
            this.headPos = [...clampedTarget];
            ElasticHoseSpring.resolveNozzleCapsule(this.headPos, null, axU, r, wallPad, floorPad, yMaxLift, scenarioId, 0.0);
            this.headVel = [0, 0, 0];
            const neck = [
                this.headPos[0] + axU[0] * SIM.APERTURE_BODY_LEN_FACTOR * r,
                this.headPos[1] + axU[1] * SIM.APERTURE_BODY_LEN_FACTOR * r,
                this.headPos[2] + axU[2] * SIM.APERTURE_BODY_LEN_FACTOR * r,
            ];
            const rest = ElasticHoseSpring.computeRestNodes(anchor, neck, axU);
            this.ctrl1Pos = rest.r1;
            this.ctrl2Pos = rest.r2;
            stretch = rest.stretch;
            this.ctrl1Vel = [0, 0, 0];
            this.ctrl2Vel = [0, 0, 0];
            ElasticHoseSpring.drapeHoseNodes(neck, this.ctrl1Pos, null, this.ctrl2Pos, null, anchor, hosePad, scenarioId, 0.0);
            this.initialized = true;
        }

        const dtS = clamp(dtWall, 1 / 240, 0.025);
        const kSubsteps = 8;
        const dtSub = dtS / kSubsteps;
        const kHeadStiff = 240.0;
        const kHoseStiff = 70.0;
        const kHoseDamp = 4.8;
        const kLinkStiff = 42.0;

        for (let s = 0; s < kSubsteps; ++s) {
            const headDamp = (this.headPos[1] < 1.65 && this.headPos[0] > 0.0 && this.headPos[0] < SIM.DOMAIN_MAX_X) ? 21.0 : 15.0;
            for (let i = 0; i < 3; ++i) {
                const disp = clampedTarget[i] - this.headPos[i];
                this.headVel[i] += (disp * kHeadStiff - this.headVel[i] * headDamp) * dtSub;
                this.headPos[i] += this.headVel[i] * dtSub;
            }
            const yCap = this.headPos[1] <= yMaxLift + 0.05 ? yMaxLift : 0.0;
            ElasticHoseSpring.resolveNozzleCapsule(this.headPos, this.headVel, axU, r, wallPad, floorPad, yCap, scenarioId, 0.35);

            const neck = [
                this.headPos[0] + axU[0] * SIM.APERTURE_BODY_LEN_FACTOR * r,
                this.headPos[1] + axU[1] * SIM.APERTURE_BODY_LEN_FACTOR * r,
                this.headPos[2] + axU[2] * SIM.APERTURE_BODY_LEN_FACTOR * r,
            ];
            const rest = ElasticHoseSpring.computeRestNodes(anchor, neck, axU);
            r1 = rest.r1;
            r2 = rest.r2;
            stretch = rest.stretch;

            for (let i = 0; i < 3; ++i) {
                const d1 = r1[i] - this.ctrl1Pos[i];
                const d2 = r2[i] - this.ctrl2Pos[i];
                const link = (this.ctrl2Pos[i] - this.ctrl1Pos[i]) - (r2[i] - r1[i]);
                this.ctrl1Vel[i] += (d1 * kHoseStiff + link * kLinkStiff - this.ctrl1Vel[i] * kHoseDamp) * dtSub;
                this.ctrl2Vel[i] += (d2 * kHoseStiff - link * kLinkStiff - this.ctrl2Vel[i] * kHoseDamp) * dtSub;
                this.ctrl1Pos[i] += this.ctrl1Vel[i] * dtSub;
                this.ctrl2Pos[i] += this.ctrl2Vel[i] * dtSub;
            }

            ElasticHoseSpring.drapeHoseNodes(neck, this.ctrl1Pos, this.ctrl1Vel, this.ctrl2Pos, this.ctrl2Vel, anchor, hosePad, scenarioId, 0.25);
        }

        renderTool.pos = [...this.headPos];
        simTool.pos = [...this.headPos];
        const overTankFootprint =
            this.headPos[0] >= SIM.DOMAIN_MIN_X + 0.04 && this.headPos[0] <= SIM.DOMAIN_MAX_X - 0.04 &&
            this.headPos[2] >= SIM.DOMAIN_MIN_Z + 0.04 && this.headPos[2] <= SIM.DOMAIN_MAX_Z - 0.04;
        if (this.headPos[1] > SIM.DOMAIN_MAX_Y + 1.45 || !overTankFootprint) {
            simTool.active = 0;
            simTool.strength = 0.0;
        }

        const velMag = Math.hypot(this.ctrl1Vel[0], this.ctrl1Vel[1], this.ctrl1Vel[2]);
        const dispMag = Math.hypot(r1[0] - this.ctrl1Pos[0], r1[1] - this.ctrl1Pos[1], r1[2] - this.ctrl1Pos[2]);
        const swayAmp = clamp(velMag * 0.22 + dispMag * 0.90, 0.0, 1.6);

        const writeHose = (dst) => {
            dst.hoseAnchor  = [anchor[0], anchor[1], anchor[2], stretch];
            dst.hoseCtrl    = [this.ctrl1Pos[0], this.ctrl1Pos[1], this.ctrl1Pos[2], swayAmp];
            dst.hoseCtrlVel = [this.ctrl1Vel[0], this.ctrl1Vel[1], this.ctrl1Vel[2], bodyR];
            dst.hoseCtrl2   = [this.ctrl2Pos[0], this.ctrl2Pos[1], this.ctrl2Pos[2], 0.0];
        };
        writeHose(renderTool);
        writeHose(simTool);
    }
}

// -----------------------------------------------------------------------------
// Orbit Camera (exact Vulkan Y-down proj/inv_proj for 1:1 compute/raymarch math)
// -----------------------------------------------------------------------------
export class OrbitCamera {
    constructor() {
        this.target = [3.0, 1.80, 2.0];
        this.yawDeg = -22.0;
        this.pitchDeg = 16.0;
        this.distance = 9.2;
        this.fovDeg = 42.0;
        this.nearPlane = 0.1;
        this.farPlane = 80.0;
    }

    effectiveDistance(aspect = 1.6) {
        // Desktop / landscape (aspect >= 1.0): 100% unchanged! Portrait phones pull back cleanly so full tank fits.
        if (aspect >= 1.0) return this.distance;
        const scale = clamp(1.08 / Math.max(aspect, 0.35), 1.0, 2.25);
        return this.distance * scale;
    }

    position(aspect = 1.6) {
        const d2r = Math.PI / 180.0;
        const yaw = this.yawDeg * d2r;
        const pitch = clamp(this.pitchDeg, -82.0, 82.0) * d2r;
        const cp = Math.cos(pitch);
        const dist = this.effectiveDistance(aspect);
        return [
            this.target[0] + dist * cp * Math.sin(yaw),
            this.target[1] + dist * Math.sin(pitch),
            this.target[2] + dist * cp * Math.cos(yaw),
        ];
    }

    raycastTankPlane(mx, my, cssW, cssH, allowAboveRim = false) {
        const d2r = Math.PI / 180.0;
        const aspect = Math.max(cssW, 1) / Math.max(cssH, 1);
        const eye = this.position(aspect);
        const f = normalize3([this.target[0] - eye[0], this.target[1] - eye[1], this.target[2] - eye[2]]);
        const s = normalize3(cross3(f, [0, 1, 0]));
        const u = cross3(s, f);

        const fy = 1.0 / Math.tan(this.fovDeg * 0.5 * d2r);
        const fx = fy / aspect;

        const ndcX = (mx / Math.max(cssW, 1)) * 2.0 - 1.0;
        const ndcY = (my / Math.max(cssH, 1)) * 2.0 - 1.0;

        const vx = ndcX / fx;
        const vy = -ndcY / fy;
        const rayDir = normalize3([
            s[0] * vx + u[0] * vy + f[0],
            s[1] * vx + u[1] * vy + f[1],
            s[2] * vx + u[2] * vy + f[2],
        ]);

        const planeCenter = [3.0, 1.45, 2.0];
        const denom = Math.max(dot3(rayDir, f), 1e-4);
        const t = dot3([planeCenter[0] - eye[0], planeCenter[1] - eye[1], planeCenter[2] - eye[2]], f) / denom;
        const rawHit = [eye[0] + rayDir[0] * t, eye[1] + rayDir[1] * t, eye[2] + rayDir[2] * t];

        if (allowAboveRim) {
            const nearTank =
                rawHit[0] >= SIM.DOMAIN_MIN_X - 0.85 && rawHit[0] <= SIM.DOMAIN_MAX_X + 0.85 &&
                rawHit[1] >= SIM.DOMAIN_MIN_Y - 0.40 && rawHit[1] <= SIM.DOMAIN_MAX_Y + 1.85 &&
                rawHit[2] >= SIM.DOMAIN_MIN_Z - 0.65 && rawHit[2] <= SIM.DOMAIN_MAX_Z + 0.65;
            const hit = [
                clamp(rawHit[0], SIM.DOMAIN_MIN_X - 0.60, SIM.DOMAIN_MAX_X + 0.60),
                clamp(rawHit[1], SIM.DOMAIN_MIN_Y + 0.10, SIM.DOMAIN_MAX_Y + 1.55),
                clamp(rawHit[2], SIM.DOMAIN_MIN_Z - 0.40, SIM.DOMAIN_MAX_Z + 0.40),
            ];
            return { hit, rayDir, overTank: nearTank };
        }

        const nearTank =
            rawHit[0] >= SIM.DOMAIN_MIN_X - 0.6 && rawHit[0] <= SIM.DOMAIN_MAX_X + 0.6 &&
            rawHit[1] >= SIM.DOMAIN_MIN_Y - 0.6 && rawHit[1] <= SIM.DOMAIN_MAX_Y + 0.6 &&
            rawHit[2] >= SIM.DOMAIN_MIN_Z - 0.6 && rawHit[2] <= SIM.DOMAIN_MAX_Z + 0.6;
        const hit = [
            clamp(rawHit[0], SIM.DOMAIN_MIN_X + 0.22, SIM.DOMAIN_MAX_X - 0.22),
            clamp(rawHit[1], SIM.DOMAIN_MIN_Y + 0.22, SIM.DOMAIN_MAX_Y - 0.22),
            clamp(rawHit[2], SIM.DOMAIN_MIN_Z + 0.22, SIM.DOMAIN_MAX_Z - 0.22),
        ];
        return { hit, rayDir, overTank: nearTank };
    }

    packRenderUBO(f32, u32, {
        width, height, vizMode, scenarioId, numParticles, maxParticles, minParticles = SIM.PARTICLES_MIN,
        massScale, simTime, pressureScale, airOpacity, outputIsSrgb, sliceZ,
        blastPosStrength, tool, hud,
    }) {
        const d2r = Math.PI / 180.0;
        const aspect = width / Math.max(height, 1);
        const eye = this.position(aspect);
        const f = normalize3([this.target[0] - eye[0], this.target[1] - eye[1], this.target[2] - eye[2]]);
        const s = normalize3(cross3(f, [0, 1, 0]));
        const u = cross3(s, f);

        // Column-major view matrix (words 0..15)
        f32.set([
            s[0], u[0], -f[0], 0,
            s[1], u[1], -f[1], 0,
            s[2], u[2], -f[2], 0,
            -dot3(s, eye), -dot3(u, eye), dot3(f, eye), 1,
        ], 0);

        const fy = 1.0 / Math.tan(this.fovDeg * 0.5 * d2r);
        const fx = fy / aspect;
        const a = this.farPlane / (this.nearPlane - this.farPlane);
        const b = (this.nearPlane * this.farPlane) / (this.nearPlane - this.farPlane);

        // Vulkan-convention Y-down perspective (Z in [0,1]) — matches compute raster + raymarch 1:1
        f32.set([
            fx, 0, 0, 0,
            0, -fy, 0, 0,
            0, 0, a, -1,
            0, 0, b, 0,
        ], 16);

        // inv_view (words 32..47)
        f32.set([
            s[0], s[1], s[2], 0,
            u[0], u[1], u[2], 0,
            -f[0], -f[1], -f[2], 0,
            eye[0], eye[1], eye[2], 1,
        ], 32);

        // inv_proj (words 48..63)
        f32.set([
            1 / fx, 0, 0, 0,
            0, -1 / fy, 0, 0,
            0, 0, 0, 1 / b,
            0, 0, -1, a / b,
        ], 48);

        const focalYPx = 0.5 * height * fy;
        const pScale = Math.cbrt(Math.max(1e-5, massScale));
        // Scale world splat radius smoothly down to 150K particles (pScale=3.76) for watertight glossy mobile water;
        // Desktop 8M (pScale=1.0) is bit-exact unchanged!
        const particleRadius = 0.0165 * clamp(pScale, 0.38, 4.20);

        // cam_pos (64..67), domain_min (68..71), domain_max (72..75)
        f32.set([eye[0], eye[1], eye[2], focalYPx], 64);
        f32.set([SIM.DOMAIN_MIN_X, SIM.DOMAIN_MIN_Y, SIM.DOMAIN_MIN_Z, particleRadius], 68);
        f32.set([SIM.DOMAIN_MAX_X, SIM.DOMAIN_MAX_Y, SIM.DOMAIN_MAX_Z, simTime], 72);
        // viewport_viz (76..79), render_params (80..83), blast_info (84..87)
        f32.set([width, height, vizMode, scenarioId], 76);
        f32.set([pressureScale, airOpacity, outputIsSrgb ? 1.0 : 0.0, sliceZ], 80);
        f32.set(blastPosStrength, 84);

        // Tight view-space depth bounds of tank (88..91)
        let zMin = 1e9, zMax = 0.0;
        const xs = [SIM.DOMAIN_MIN_X, SIM.DOMAIN_MAX_X];
        const ys = [SIM.DOMAIN_MIN_Y, SIM.DOMAIN_MAX_Y];
        const zs = [SIM.DOMAIN_MIN_Z, SIM.DOMAIN_MAX_Z];
        for (let ix = 0; ix < 2; ++ix) {
            for (let iy = 0; iy < 2; ++iy) {
                for (let iz = 0; iz < 2; ++iz) {
                    const d = f[0] * (xs[ix] - eye[0]) + f[1] * (ys[iy] - eye[1]) + f[2] * (zs[iz] - eye[2]);
                    if (d < zMin) zMin = d;
                    if (d > zMax) zMax = d;
                }
            }
        }
        zMin = Math.max(this.nearPlane, zMin - 0.30);
        zMax = Math.max(zMin + 0.50, zMax + 0.30);
        const tankCenterD = Math.max(
            this.nearPlane,
            f[0] * (3.0 - eye[0]) + f[1] * (2.0 - eye[1]) + f[2] * (2.0 - eye[2])
        );
        f32.set([zMin, zMax, 1.0 / (zMax - zMin), tankCenterD], 88);

        // tool_pos_radius (92..95), tool_vel_strength (96..99), tool_params (100..103)
        f32.set([tool.pos[0], tool.pos[1], tool.pos[2], tool.radius], 92);
        f32.set([tool.vel[0], tool.vel[1], tool.vel[2], tool.strength], 96);
        u32.set([tool.mode, tool.active, tool.invert, tool.preview], 100);

        // hud_values (104..107), hud_state (108..111) — 1:1 pure-shader desktop HUD state
        const sRaw = clamp(hud.strength, SIM.TOOL_STRENGTH_MIN, SIM.TOOL_STRENGTH_MAX);
        const rRaw = clamp(hud.radius, SIM.TOOL_RADIUS_MIN, SIM.TOOL_RADIUS_MAX);
        f32.set([
            (sRaw - SIM.TOOL_STRENGTH_MIN) / (SIM.TOOL_STRENGTH_MAX - SIM.TOOL_STRENGTH_MIN),
            sRaw,
            (rRaw - SIM.TOOL_RADIUS_MIN) / (SIM.TOOL_RADIUS_MAX - SIM.TOOL_RADIUS_MIN),
            rRaw,
        ], 104);

        let hflags = 0;
        if (hud.showHud)           hflags |= SIM.HUD_FLAG_SHOW;
        if (hud.dropdownOpen)      hflags |= SIM.HUD_FLAG_DROPDOWN;
        if (hud.invertLatched)     hflags |= SIM.HUD_FLAG_INVERT;
        if (hud.draggingStrength)  hflags |= SIM.HUD_FLAG_DRAG_STRENGTH;
        if (hud.draggingRadius)    hflags |= SIM.HUD_FLAG_DRAG_RADIUS;
        if (hud.draggingParticles) hflags |= SIM.HUD_FLAG_DRAG_PARTICLES;
        if (hud.hoseAir)           hflags |= SIM.HUD_FLAG_HOSE_AIR;
        if (hud.isMobileUI)        hflags |= SIM.HUD_FLAG_MOBILE;
        u32.set([hflags >>> 0, hud.hoverId >>> 0, hud.uiTool >>> 0, hud.dpiScaleX100 >>> 0], 108);

        // hud_particles (112..115), hud_particles_u (116..119)
        const safeN = Math.max(numParticles, 1);
        const safeMax = Math.max(maxParticles, safeN);
        const tStride = computeThickStride(safeN);
        const tWeight = tStride * massScale;
        const dispN = hud.particles > 0 ? hud.particles : safeN;
        f32.set([particleNormFromCount(dispN, safeMax, minParticles), dispN, safeMax, tWeight], 112);
        u32.set([safeN >>> 0, safeMax >>> 0, (tStride - 1) >>> 0, dispN >>> 0], 116);

        // hose_anchor (120..123), hose_ctrl (124..127), hose_ctrl_vel (128..131), hose_ctrl2 (132..135)
        f32.set(tool.hoseAnchor, 120);
        f32.set(tool.hoseCtrl, 124);
        f32.set(tool.hoseCtrlVel, 128);
        f32.set(tool.hoseCtrl2, 132);
    }
}
