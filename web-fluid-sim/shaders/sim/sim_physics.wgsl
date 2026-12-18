// =============================================================================
// Shared Physics Constants & Utilities for WebGPU Core WGSL Sim Shaders
// Prepended after common.wgsl for all (+sim_physics) compute modules.
// Declares @group(0) @binding(0) var<uniform> sim: SimUBO once.
// =============================================================================

@group(0) @binding(0) var<uniform> sim: SimUBO;

// Fixed-point P2G accumulation scales (overflow-safe across 0.15M .. 64M+ particles)
const P2G_MASS_SCALE: f32     = 4096.0;
const P2G_MOM_SCALE: f32      = 1024.0;
const MAX_PARTICLE_SPEED: f32 = 32.0;
const MAX_AIR_SPEED: f32      = 36.0;

// Two-phase physical parameters (density in Mg/m^3 -> pressure in kPa)
const RHO_WATER: f32    = 1.0;
const RHO_AIR: f32      = 0.020;
const INV_RHO_AIR: f32  = 50.0;
const C_AIR: f32        = 22.0;
const K_AIR: f32        = RHO_AIR * C_AIR * C_AIR; // 9.68
const MAX_PRESSURE: f32 = 55.0;

// Wall safety margin (keeps all particles strictly inside interior cells [1..GRID-2] on both 192^3 and 96^3)
const WALL_PAD: f32 = CELL_SIZE + 0.002;

// IEEE-754 bit-exact NaN/Inf check (immune to fast-math optimizations, no isnan/isinf needed)
fn isBadFloat(x: f32) -> bool {
    return (bitcast<u32>(x) & 0x7F800000u) == 0x7F800000u;
}

fn isBadVec3(v: vec3<f32>) -> bool {
    return isBadFloat(v.x) || isBadFloat(v.y) || isBadFloat(v.z);
}

fn clampSpeed(v: vec3<f32>, max_spd: f32) -> vec3<f32> {
    let s2 = dot(v, v);
    if (s2 > max_spd * max_spd) {
        return v * (max_spd * inverseSqrt(s2));
    }
    return v;
}

// Fast deterministic PCG hash
fn pcgHash(v: u32) -> u32 {
    let state = v * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn hash01(seed: u32) -> f32 {
    return f32(pcgHash(seed) & 0x00FFFFFFu) * (1.0 / 16777216.0);
}

fn hash3(idx: u32, salt: u32) -> vec3<f32> {
    let h0 = pcgHash(idx ^ (salt * 0x9E3779B9u));
    let h1 = pcgHash(h0 ^ 0x85EBCA6Bu);
    let h2 = pcgHash(h1 ^ 0xC2B2AE35u);
    return vec3<f32>(
        f32(h0 & 0x00FFFFFFu),
        f32(h1 & 0x00FFFFFFu),
        f32(h2 & 0x00FFFFFFu)
    ) * (1.0 / 16777216.0);
}

// Rest particle count per fluid cell (scale-invariant across particle counts)
fn scenarioRestMass(scenario_id: u32, num_particles: u32) -> f32 {
    var vol: f32 = 27.53;
    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        let e = DAM_WATER_MAX - DAM_WATER_MIN;
        vol = e.x * e.y * e.z;
    } else if (scenario_id == SCENARIO_AIR_CANNON) {
        let e = CANNON_POOL_MAX - CANNON_POOL_MIN;
        vol = e.x * e.y * e.z;
    } else {
        let e = DROP_POOL_MAX - DROP_POOL_MIN;
        let cav = (4.0 / 3.0) * 3.14159265 * DROP_CAVITY_RADIUS * DROP_CAVITY_RADIUS * DROP_CAVITY_RADIUS;
        vol = max(e.x * e.y * e.z - cav, 1.0);
    }
    let fluid_cells = vol * (INV_CELL_SIZE * INV_CELL_SIZE * INV_CELL_SIZE);
    return max(f32(num_particles) / max(fluid_cells, 1.0), 0.25);
}

fn isSolidCell(c: vec3<i32>, scenario_id: u32) -> bool {
    if (isBoundaryCell(c)) { return true; }
    return isScenarioSolid(cellCenter(c), scenario_id);
}

fn isVentedAirCell(c: vec3<i32>, scenario_id: u32) -> bool {
    if (c.y != i32(GRID_Y) - 2) { return false; }
    let p = cellCenter(c);
    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        return p.x < (DAM_BAFFLE_MIN.x - 0.08);
    }
    if (scenario_id == SCENARIO_AIR_CANNON) {
        let d_xz = p.xz - CANNON_NOZZLE_POS.xz;
        return dot(d_xz, d_xz) > (1.75 * 1.75);
    }
    return false;
}

// Shared 10x10x6 axial-halo LDS indexing for 8x8x4 grid compute passes
fn shIdx10(lc: vec3<i32>) -> u32 {
    return u32(lc.x + 10 * (lc.y + 10 * lc.z));
}

fn axialHaloCoord10x10x6(lid: u32) -> vec3<i32> {
    if (lid < 64u) {
        let side = i32(lid >> 5u);
        let ly   = i32((lid >> 2u) & 7u) + 1;
        let lz   = i32(lid & 3u) + 1;
        return vec3<i32>(side * 9, ly, lz);
    } else if (lid < 128u) {
        let k    = lid - 64u;
        let side = i32(k >> 5u);
        let lx   = i32((k >> 2u) & 7u) + 1;
        let lz   = i32(k & 3u) + 1;
        return vec3<i32>(lx, side * 9, lz);
    } else {
        let k    = lid - 128u;
        let side = i32(k >> 6u);
        let ly   = i32((k >> 3u) & 7u) + 1;
        let lx   = i32(k & 7u) + 1;
        return vec3<i32>(lx, ly, side * 5);
    }
}

fn airBetaAtLevel(level: i32, dt: f32) -> f32 {
    let dt_safe = max(dt, 1.0e-4);
    let dx_l = CELL_SIZE * f32(1u << u32(level));
    return (dx_l * dx_l) / (K_AIR * dt_safe * dt_safe);
}

// Rate-invariant exponential blend: bit-exact at dt=1/120, physically invariant at dt=1/60..1/55
fn dtBlend(a: f32, dt: f32) -> f32 {
    let ac = clamp(a, 0.0, 0.999);
    return 1.0 - pow(1.0 - ac, max(dt, 1.0e-4) * 120.0);
}

// Exact solid wall & scenario baffle collisions on particle (pos, vel)
fn collideParticleBounds(
    pos_ptr: ptr<function, vec3<f32>>,
    vel_ptr: ptr<function, vec3<f32>>,
    scenario_id: u32,
    pid: u32
) -> bool {
    var pos = *pos_ptr;
    var vel = *vel_ptr;
    var hit = false;

    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        let pad: f32 = 0.008;
        let bmin = DAM_BAFFLE_MIN - vec3<f32>(pad, pad, 0.0);
        let bmax = DAM_BAFFLE_MAX + vec3<f32>(pad, 0.0, 0.0);
        if (pos.x > bmin.x && pos.x < bmax.x && pos.y > bmin.y) {
            hit = true;
            let d_left  = pos.x - bmin.x;
            let d_right = bmax.x - pos.x;
            let d_bot   = pos.y - bmin.y;
            let jit = (hash01(pid ^ 0xA511E9B3u) - 0.5) * 0.0015;
            let b_fric = exp(-4.90 * sim.dt); // 0.960 at dt=1/120, rate-invariant at 1/60
            if (d_bot <= d_left && d_bot <= d_right) {
                pos.y = bmin.y - abs(jit);
                if (vel.y > 0.0) { vel.y = -0.1 * vel.y; }
                vel.x *= b_fric;
                vel.z *= b_fric;
            } else if (d_left <= d_right) {
                pos.x = bmin.x - abs(jit);
                if (vel.x > 0.0) { vel.x = -0.1 * vel.x; }
                vel.y *= b_fric;
                vel.z *= b_fric;
            } else {
                pos.x = bmax.x + abs(jit);
                if (vel.x < 0.0) { vel.x = -0.1 * vel.x; }
                vel.y *= b_fric;
                vel.z *= b_fric;
            }
        }
    }

    let lo = DOMAIN_MIN + vec3<f32>(WALL_PAD);
    let hi = DOMAIN_MAX - vec3<f32>(WALL_PAD);

    if (any(pos < lo) || any(pos > hi)) {
        hit = true;
        let eps = hash01(pid ^ 0x6C8E9CF5u) * 0.0012;
        if (pos.x < lo.x) { pos.x = lo.x + eps; if (vel.x < 0.0) { vel.x = -0.08 * vel.x; } }
        if (pos.x > hi.x) { pos.x = hi.x - eps; if (vel.x > 0.0) { vel.x = -0.08 * vel.x; } }
        if (pos.y < lo.y) {
            let f_fric = exp(-1.81 * sim.dt); // 0.985 at dt=1/120, rate-invariant at 1/60
            pos.y = lo.y + eps;
            if (vel.y < 0.0) { vel.y = -0.08 * vel.y; }
            vel.x *= f_fric;
            vel.z *= f_fric;
        }
        if (pos.y > hi.y) { pos.y = hi.y - eps; if (vel.y > 0.0) { vel.y = -0.08 * vel.y; } }
        if (pos.z < lo.z) { pos.z = lo.z + eps; if (vel.z < 0.0) { vel.z = -0.08 * vel.z; } }
        if (pos.z > hi.z) { pos.z = hi.z - eps; if (vel.z > 0.0) { vel.z = -0.08 * vel.z; } }
    }

    *pos_ptr = pos;
    *vel_ptr = vel;
    return hit;
}

// =============================================================================
// Interactive 3D Fluid & Air Tool Kernels (0.2x - 3.0x)
// =============================================================================

fn computeInteractiveFluidImpulse(pos: vec3<f32>, cur_vel: vec3<f32>, dt: f32) -> vec3<f32> {
    if (sim.tool_params.y == 0u || sim.tool_vel_strength.w <= 1.0e-4) { return vec3<f32>(0.0); }

    let mode = effectiveToolMode(sim.tool_params.x, sim.tool_params.z);
    if (mode == TOOL_AIR_VAC || mode == TOOL_HOSE) { return vec3<f32>(0.0); }

    let invert = (sim.tool_params.z != 0u);
    let tpos   = sim.tool_pos_radius.xyz;
    let R      = max(sim.tool_pos_radius.w, 0.20);
    let tvel   = sim.tool_vel_strength.xyz;
    let str    = clamp(sim.tool_vel_strength.w, 0.0, 3.0);
    let str_t  = clamp(str / 3.0, 0.0, 1.0);

    let rel = pos - tpos;
    let r2  = dot(rel, rel);

    if (mode == TOOL_STIR) {
        let r_max = R * 1.40;
        if (r2 >= r_max * r_max) { return vec3<f32>(0.0); }
        let r = sqrt(r2);
        let w = exp(-r2 / (0.48 * R * R)) * smoothstep(r_max, 0.0, r);
        let vlen = length(tvel);
        if (vlen > 0.12) {
            let v_tgt = clampSpeed(tvel * str, 24.0);
            let k_blend = clamp(dtBlend(clamp(w * mix(0.28, 0.62, str_t), 0.0, 0.68), dt), 0.0, 0.86);
            return k_blend * (v_tgt - cur_vel);
        } else {
            let rad = select(vec3<f32>(0.0, 1.0, 0.0), rel / r, r > 1.0e-4);
            let sgn = select(1.0, -1.0, invert);
            return clampSpeed(rad * (sgn * 7.0 * str * w * dt), 2.0);
        }
    } else if (mode == TOOL_AIRJET) {
        // Submerged AIR BLOWER: zero impulse above pool; carves real underwater air cavity & buoyant plume
        let dlen = length(tvel);
        var jdir = select(vec3<f32>(0.0, -1.0, 0.0), tvel / dlen, dlen > 1.0e-4);
        if (jdir.y > -0.25) { jdir = normalize(vec3<f32>(jdir.x, -0.25, jdir.z)); }
        let mouth = tpos + jdir * (0.25 * R);
        let mrel  = pos - mouth;
        let mr2   = dot(mrel, mrel);

        var imp = vec3<f32>(0.0);
        let r_cav = R * 1.15;
        if (mr2 < r_cav * r_cav) {
            let mr  = sqrt(mr2);
            let w   = smoothstep(r_cav, 0.0, mr) * (0.45 + 0.55 * exp(-mr2 / (0.38 * R * R)));
            let rad = select(jdir, mrel / mr, mr > 1.0e-4);
            let push_dir = normalize(rad * 0.72 + jdir * 0.42 + vec3<f32>(0.0, 0.58, 0.0));
            let v_tgt    = clampSpeed(push_dir * (11.5 * sqrt(max(str, 0.1))), 22.0);
            let k_blend  = clamp(dtBlend(clamp(w * mix(0.24, 0.52, str_t), 0.0, 0.56), dt), 0.0, 0.80);
            imp += k_blend * (v_tgt - cur_vel);
        }

        if (mrel.y > -0.15 * R && mrel.y < 3.0 * R) {
            let r_xz    = length(mrel.xz);
            let r_plume = R * (0.68 + 0.28 * max(mrel.y / R, 0.0));
            if (r_xz < r_plume) {
                let wp = smoothstep(r_plume, 0.0, r_xz)
                       * smoothstep(-0.15 * R, 0.25 * R, mrel.y)
                       * smoothstep(3.0 * R, 0.75 * R, mrel.y);
                let spread = select(vec3<f32>(0.0), vec3<f32>(mrel.x, 0.0, mrel.z) / r_xz, r_xz > 1.0e-4);
                let buoy   = (vec3<f32>(0.0, 10.5, 0.0) + spread * (2.2 * smoothstep(0.6 * R, 2.2 * R, mrel.y))) * (str * wp * dt);
                imp += clampSpeed(buoy, 2.2);
            }
        }
        return clampSpeed(imp, 6.0);
    } else if (mode == TOOL_VORTEX) {
        let r_xz2 = rel.x * rel.x + rel.z * rel.z;
        let h_max = R * 1.85;
        let r_max = R * 1.65;
        if (abs(rel.y) >= h_max || r_xz2 >= r_max * r_max) { return vec3<f32>(0.0); }
        let r_xz = sqrt(r_xz2);
        let w_r  = smoothstep(r_max, 0.0, r_xz);
        let w_y  = smoothstep(h_max, 0.0, abs(rel.y));
        let w    = w_r * w_y;
        let sgn  = select(1.0, -1.0, invert);
        let tang = select(vec3<f32>(0.0), vec3<f32>(-rel.z, 0.0, rel.x) * (sgn / r_xz), r_xz > 1.0e-4);
        let radx = select(vec3<f32>(0.0), vec3<f32>(rel.x, 0.0, rel.z) / r_xz, r_xz > 1.0e-4);
        let rankine = r_xz / (r_xz + 0.32 * R);
        let v_tgt = clampSpeed(
            tang * (10.5 * str * rankine) - radx * (1.8 * str * rankine) + vec3<f32>(0.0, 0.9 * str, 0.0),
            24.0
        );
        let k_blend = clamp(dtBlend(clamp(w * mix(0.20, 0.42, str_t), 0.0, 0.45), dt), 0.0, 0.72);
        return k_blend * (v_tgt - cur_vel);
    } else if (mode == TOOL_BLAST) {
        let r_max = R * 1.75;
        if (r2 >= r_max * r_max) { return vec3<f32>(0.0); }
        let r   = sqrt(r2);
        let w   = smoothstep(r_max, 0.0, r) * (0.45 + 0.55 * exp(-r2 / (0.6 * R * R)));
        let rad = select(vec3<f32>(0.0, 1.0, 0.0), rel / r, r > 1.0e-4);
        if (!invert) {
            return clampSpeed(rad * (20.0 * str * w * dt), 2.8);
        } else {
            let pull = (-rad * 11.0 + vec3<f32>(0.0, 16.5, 0.0)) * (str * w * dt);
            return clampSpeed(pull, 2.8);
        }
    } else if (mode == TOOL_PUMP) {
        let r_max = R * 2.15;
        if (r2 >= r_max * r_max) { return vec3<f32>(0.0); }
        let r      = sqrt(r2);
        let w      = smoothstep(r_max, 0.0, r) * (0.45 + 0.55 * exp(-r2 / (0.65 * R * R)));
        let inward = select(vec3<f32>(0.0), -rel / r, r > 1.0e-4);
        let r_xz   = length(rel.xz);
        let swirl  = select(vec3<f32>(0.0), vec3<f32>(-rel.z, 0.0, rel.x) / r_xz, r_xz > 1.0e-4);
        let pull_spd = (11.5 * str) * (0.55 + 0.45 * smoothstep(r_max, 0.30 * R, r));
        let v_tgt    = clampSpeed(inward * pull_spd + swirl * (3.6 * str), 22.0);
        let k_blend  = clamp(dtBlend(clamp(w * mix(0.18, 0.44, str_t), 0.0, 0.48), dt), 0.0, 0.75);
        return k_blend * (v_tgt - cur_vel);
    }
    return vec3<f32>(0.0);
}

fn applyInteractiveToolAir(
    pos: vec3<f32>,
    u_air_ptr: ptr<function, vec3<f32>>,
    dp_ptr: ptr<function, f32>,
    dt: f32
) {
    if (sim.tool_params.y == 0u || sim.tool_vel_strength.w <= 1.0e-4) { return; }

    var u_air = *u_air_ptr;
    var dp    = *dp_ptr;

    let mode   = effectiveToolMode(sim.tool_params.x, sim.tool_params.z);
    let invert = (sim.tool_params.z != 0u);
    let tpos   = sim.tool_pos_radius.xyz;
    let R      = max(sim.tool_pos_radius.w, 0.20);
    let tvel   = sim.tool_vel_strength.xyz;
    let str    = clamp(sim.tool_vel_strength.w, 0.0, 3.0);

    let rel = pos - tpos;
    let r2  = dot(rel, rel);

    if (mode == TOOL_STIR) {
        let r_max = R * 1.55;
        if (r2 >= r_max * r_max) { return; }
        let r = sqrt(r2);
        let w = exp(-r2 / (0.55 * R * R)) * smoothstep(r_max, 0.0, r);
        let vlen = length(tvel);
        let rad = select(vec3<f32>(0.0, 1.0, 0.0), rel / r, r > 1.0e-4);
        if (vlen > 0.12) {
            let v_tgt = clampSpeed(tvel * str, 28.0);
            u_air = mix(u_air, v_tgt, clamp(dtBlend(clamp(w * 0.65, 0.0, 0.78), dt), 0.0, 0.94));
            let dipole = clamp(dot(rad, v_tgt) * 0.55, -10.0, 10.0);
            dp = mix(dp, dipole, clamp(dtBlend(clamp(w * 0.62, 0.0, 0.74), dt), 0.0, 0.92));
        } else {
            let sgn = select(1.0, -1.0, invert);
            u_air = mix(u_air, clampSpeed(rad * (sgn * 8.0 * str), 24.0), clamp(dtBlend(clamp(w * 0.45, 0.0, 0.58), dt), 0.0, 0.84));
            dp = mix(dp, clamp(sgn * 3.5 * str, -12.0, 12.0), clamp(dtBlend(clamp(w * 0.52, 0.0, 0.64), dt), 0.0, 0.88));
        }
    } else if (mode == TOOL_AIRJET) {
        let dlen = length(tvel);
        let jdir = select(vec3<f32>(0.0, -1.0, 0.0), tvel / dlen, dlen > 1.0e-4);
        let along = dot(rel, jdir);
        let len_back = -0.35 * R;
        let len_fwd  =  2.40 * R;
        if (along <= len_back || along >= len_fwd) { return; }
        let perp   = rel - along * jdir;
        let r_perp = length(perp);
        let r_cone = R * (0.72 + 0.32 * max(along / R, 0.0));
        if (r_perp >= r_cone) { return; }

        let w_rad = smoothstep(r_cone, 0.0, r_perp);
        let w_len = smoothstep(len_back, 0.15 * R, along) * smoothstep(len_fwd, 0.65 * R, along);
        let w     = w_rad * w_len;
        let sqrt_str  = sqrt(max(str, 0.05));
        let v_jet_mag = min(21.0 * sqrt_str, MAX_AIR_SPEED);
        let swirl = cross(jdir, perp) * (3.8 * sqrt_str);
        let v_tgt = clampSpeed(jdir * v_jet_mag + swirl, MAX_AIR_SPEED);
        let p_tgt = clamp(7.2 * str, 0.0, 26.0);

        u_air = mix(u_air, v_tgt, clamp(dtBlend(clamp(w * 0.85, 0.0, 0.92), dt), 0.0, 0.97));
        dp    = mix(dp,    p_tgt, clamp(dtBlend(clamp(w * 0.78, 0.0, 0.88), dt), 0.0, 0.96));
    } else if (mode == TOOL_AIR_VAC) {
        let r_max = R * 2.40;
        if (r2 >= r_max * r_max) { return; }
        let r      = sqrt(r2);
        let w      = smoothstep(r_max, 0.0, r) * (0.45 + 0.55 * exp(-r2 / (0.65 * R * R)));
        let inward = select(vec3<f32>(0.0, 1.0, 0.0), -rel / r, r > 1.0e-4);
        let r_xz   = length(rel.xz);
        let swirl  = select(vec3<f32>(0.0), vec3<f32>(-rel.z, 0.0, rel.x) / r_xz, r_xz > 1.0e-4);
        let sqrt_str = sqrt(max(str, 0.05));
        let v_vac  = min(18.5 * sqrt_str, MAX_AIR_SPEED);
        let v_tgt  = clampSpeed(inward * v_vac + swirl * (4.2 * sqrt_str), MAX_AIR_SPEED);
        let p_tgt  = clamp(-7.8 * str, -24.0, 0.0);

        u_air = mix(u_air, v_tgt, clamp(dtBlend(clamp(w * 0.80, 0.0, 0.88), dt), 0.0, 0.96));
        dp    = mix(dp,    p_tgt, clamp(dtBlend(clamp(w * 0.80, 0.0, 0.88), dt), 0.0, 0.96));
    } else if (mode == TOOL_VORTEX) {
        let r_xz2 = rel.x * rel.x + rel.z * rel.z;
        let h_max = R * 2.10;
        let r_max = R * 1.85;
        if (abs(rel.y) >= h_max || r_xz2 >= r_max * r_max) { return; }
        let r_xz = sqrt(r_xz2);
        let w_r  = smoothstep(r_max, 0.0, r_xz);
        let w_y  = smoothstep(h_max, 0.0, abs(rel.y));
        let w    = w_r * w_y;
        let sgn  = select(1.0, -1.0, invert);
        let tang = select(vec3<f32>(0.0), vec3<f32>(-rel.z, 0.0, rel.x) * (sgn / r_xz), r_xz > 1.0e-4);
        let rankine = r_xz / (r_xz + 0.30 * R);
        let v_tgt = clampSpeed(tang * (17.0 * str * rankine) + vec3<f32>(0.0, 2.2 * str, 0.0), MAX_AIR_SPEED);
        u_air = mix(u_air, v_tgt, clamp(dtBlend(clamp(w * 0.68, 0.0, 0.78), dt), 0.0, 0.94));
        let w_core = exp(-r_xz2 / (0.36 * R * R)) * w_y;
        dp = mix(dp, clamp(-6.2 * str, -24.0, 0.0), clamp(dtBlend(clamp(w_core * 0.78, 0.0, 0.86), dt), 0.0, 0.95));
    } else if (mode == TOOL_BLAST) {
        let r_max = R * 1.85;
        if (r2 >= r_max * r_max) { return; }
        let r   = sqrt(r2);
        let w   = smoothstep(r_max, 0.0, r) * (0.40 + 0.60 * exp(-r2 / (0.65 * R * R)));
        let rad = select(vec3<f32>(0.0, 1.0, 0.0), rel / r, r > 1.0e-4);
        let v_scale = pow(max(str, 0.05), 0.58);
        if (!invert) {
            u_air = mix(u_air, clampSpeed(rad * (20.0 * v_scale), MAX_AIR_SPEED), clamp(dtBlend(clamp(w * 0.80, 0.0, 0.88), dt), 0.0, 0.96));
            dp    = mix(dp,    clamp(10.5 * str, 0.0, 34.0),                      clamp(dtBlend(clamp(w * 0.82, 0.0, 0.90), dt), 0.0, 0.96));
        } else {
            let v_in = clampSpeed(-rad * (14.5 * v_scale) + vec3<f32>(0.0, 7.5 * v_scale, 0.0), MAX_AIR_SPEED);
            u_air = mix(u_air, v_in,                          clamp(dtBlend(clamp(w * 0.78, 0.0, 0.86), dt), 0.0, 0.95));
            dp    = mix(dp,    clamp(-8.5 * str, -28.0, 0.0), clamp(dtBlend(clamp(w * 0.82, 0.0, 0.90), dt), 0.0, 0.96));
        }
    } else if (mode == TOOL_HOSE) {
        let r_max = R * 1.90;
        if (r2 >= r_max * r_max) { return; }
        let r = sqrt(r2);
        let w = smoothstep(r_max, 0.0, r) * (0.45 + 0.55 * exp(-r2 / (0.60 * R * R)));
        let dlen = length(tvel);
        var pour_dir = select(vec3<f32>(0.0, -1.0, 0.0), tvel / dlen, dlen > 0.10);
        if (pour_dir.y > -0.25) {
            pour_dir = normalize(vec3<f32>(pour_dir.x, -0.45, pour_dir.z));
        }
        let rad   = select(pour_dir, rel / r, r > 1.0e-4);
        let v_tgt = clampSpeed(pour_dir * (10.5 * sqrt(max(str, 0.1))) + rad * (3.0 * str), MAX_AIR_SPEED);
        u_air = mix(u_air, v_tgt,                       clamp(dtBlend(clamp(w * 0.58, 0.0, 0.72), dt), 0.0, 0.90));
        dp    = mix(dp,    clamp(5.2 * str, 0.0, 18.0), clamp(dtBlend(clamp(w * 0.68, 0.0, 0.80), dt), 0.0, 0.94));
    } else if (mode == TOOL_PUMP) {
        let r_max = R * 2.25;
        if (r2 >= r_max * r_max) { return; }
        let r      = sqrt(r2);
        let w      = smoothstep(r_max, 0.0, r) * (0.45 + 0.55 * exp(-r2 / (0.65 * R * R)));
        let inward = select(vec3<f32>(0.0), -rel / r, r > 1.0e-4);
        let r_xz   = length(rel.xz);
        let swirl  = select(vec3<f32>(0.0), vec3<f32>(-rel.z, 0.0, rel.x) / r_xz, r_xz > 1.0e-4);
        let v_tgt  = clampSpeed(inward * (13.5 * sqrt(max(str, 0.1))) + swirl * (4.5 * str), MAX_AIR_SPEED);
        u_air = mix(u_air, v_tgt,                        clamp(dtBlend(clamp(w * 0.65, 0.0, 0.78), dt), 0.0, 0.94));
        dp    = mix(dp,    clamp(-6.8 * str, -24.0, 0.0), clamp(dtBlend(clamp(w * 0.76, 0.0, 0.86), dt), 0.0, 0.95));
    }

    *u_air_ptr = u_air;
    *dp_ptr    = dp;
}

// =============================================================================
// Moving-Body Solid SDF for Physical Aperture HOSE/PUMP/BLOWER/VACUUM + 2-Node Hose
// Matches fluid_composite.wgsl 1:1 via shared common.wgsl helpers.
// =============================================================================

struct ApertureBodyRig {
    is_active: bool,
    eff_tool: u32,
    R: f32,
    body_r: f32,
    hose_r: f32,
    tpos: vec3<f32>,
    ax_u: vec3<f32>,
    body_a: vec3<f32>,
    neck: vec3<f32>,
    v_head: vec3<f32>,
    v_belly: vec3<f32>,
    p0: vec3<f32>,
    p1: vec3<f32>,
    p2: vec3<f32>,
    p3: vec3<f32>,
    p4: vec3<f32>,
    bmin: vec3<f32>,
    bmax: vec3<f32>,
};

struct CapsuleClosest {
    d: f32,
    closest: vec3<f32>,
    h: f32,
};

struct ApertureSDFResult {
    d: f32,
    n: vec3<f32>,
    v: vec3<f32>,
};

fn sdApertureCapsuleClosest(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, r: f32) -> CapsuleClosest {
    let pa    = p - a;
    let ba    = b - a;
    let denom = max(dot(ba, ba), 1.0e-8);
    let h     = clamp(dot(pa, ba) / denom, 0.0, 1.0);
    let c     = a + ba * h;
    return CapsuleClosest(length(p - c) - r, c, h);
}

fn buildApertureBodyRig() -> ApertureBodyRig {
    var rig: ApertureBodyRig;
    rig.is_active = false;
    if (sim.tool_params.y == 0u) { return rig; }
    let eff = effectiveToolMode(sim.tool_params.x, sim.tool_params.z);
    if (!isApertureHardwareTool(eff)) { return rig; }

    rig.is_active = true;
    rig.eff_tool = eff;
    rig.tpos     = sim.tool_pos_radius.xyz;
    rig.R        = max(sim.tool_pos_radius.w, 0.20);
    rig.ax_u     = apertureUpAxis(eff, sim.tool_vel_strength.xyz);
    let is_emitter = (eff == TOOL_HOSE || eff == TOOL_AIRJET);
    rig.body_r   = select(APERTURE_PUMP_BODY_R_FACTOR, APERTURE_HOSE_BODY_R_FACTOR, is_emitter) * rig.R;
    rig.hose_r   = max(APERTURE_HOSE_TUBE_R_FACTOR * rig.R, 0.055);

    let a_off    = select(0.28, 0.18, is_emitter) * rig.R;
    rig.body_a   = rig.tpos + rig.ax_u * a_off;
    rig.neck     = rig.tpos + rig.ax_u * (APERTURE_BODY_LEN_FACTOR * rig.R);

    rig.v_belly  = clampSpeed(sim.hose_ctrl_vel.xyz, 18.0);
    rig.v_head   = clampSpeed(sim.hose_ctrl_vel.xyz * 0.90, 16.0);

    let bz = apertureHoseBezierControls(rig.neck, rig.ax_u, sim.hose_ctrl.xyz, sim.hose_ctrl2.xyz, sim.hose_anchor.xyz);
    rig.p0 = bz.b0;
    rig.p1 = evalApertureHosePoint(0.25, bz.b0, bz.b1, bz.b2, bz.b3);
    rig.p2 = evalApertureHosePoint(0.50, bz.b0, bz.b1, bz.b2, bz.b3);
    rig.p3 = evalApertureHosePoint(0.75, bz.b0, bz.b1, bz.b2, bz.b3);
    rig.p4 = bz.b3;

    let pad = max(rig.body_r, rig.hose_r);
    let hr3 = vec3<f32>(rig.hose_r);
    var mn  = min(rig.body_a, rig.neck) - vec3<f32>(pad);
    var mx  = max(rig.body_a, rig.neck) + vec3<f32>(pad);
    mn = min(mn, min(min(rig.p1, rig.p2), min(rig.p3, rig.p4)) - hr3);
    mx = max(mx, max(max(rig.p1, rig.p2), max(rig.p3, rig.p4)) + hr3);
    rig.bmin = mn;
    rig.bmax = mx;
    return rig;
}

fn aperturePointInBounds(rig: ApertureBodyRig, p: vec3<f32>, margin: f32) -> bool {
    return all(p >= (rig.bmin - vec3<f32>(margin))) && all(p <= (rig.bmax + vec3<f32>(margin)));
}

fn evalApertureBodySDF(rig: ApertureBodyRig, p: vec3<f32>) -> ApertureSDFResult {
    var best_d: f32 = 1.0e5;
    var best_c = rig.neck;
    var best_v = rig.v_head;

    let rel  = p - rig.tpos;
    let h_ax = dot(rel, rig.ax_u);
    let perp = rel - h_ax * rig.ax_u;
    var in_mouth = false;
    if (rig.eff_tool == TOOL_HOSE || rig.eff_tool == TOOL_AIRJET) {
        in_mouth = (h_ax < 0.22 * rig.R) && (dot(perp, perp) < (0.44 * rig.R) * (0.44 * rig.R));
    } else {
        in_mouth = (h_ax < 0.30 * rig.R) && (dot(rel, rel) < (0.72 * rig.R) * (0.72 * rig.R));
    }

    if (!in_mouth) {
        let cb = sdApertureCapsuleClosest(p, rig.body_a, rig.neck, rig.body_r);
        best_d = cb.d;
        best_c = cb.closest;
        best_v = rig.v_head;
    }

    // Unrolled 4 cubic-Bezier segments (register-only, zero local arrays)
    {
        let cs = sdApertureCapsuleClosest(p, rig.p0, rig.p1, rig.hose_r);
        if (cs.d < best_d) {
            best_d = cs.d; best_c = cs.closest;
            let tc = 0.25 * cs.h;
            best_v = rig.v_belly * ((1.0 - tc) * (0.90 + 0.60 * sin(3.14159265 * tc)));
        }
    }
    {
        let cs = sdApertureCapsuleClosest(p, rig.p1, rig.p2, rig.hose_r);
        if (cs.d < best_d) {
            best_d = cs.d; best_c = cs.closest;
            let tc = 0.25 * (1.0 + cs.h);
            best_v = rig.v_belly * ((1.0 - tc) * (0.90 + 0.60 * sin(3.14159265 * tc)));
        }
    }
    {
        let cs = sdApertureCapsuleClosest(p, rig.p2, rig.p3, rig.hose_r);
        if (cs.d < best_d) {
            best_d = cs.d; best_c = cs.closest;
            let tc = 0.25 * (2.0 + cs.h);
            best_v = rig.v_belly * ((1.0 - tc) * (0.90 + 0.60 * sin(3.14159265 * tc)));
        }
    }
    {
        let cs = sdApertureCapsuleClosest(p, rig.p3, rig.p4, rig.hose_r);
        if (cs.d < best_d) {
            best_d = cs.d; best_c = cs.closest;
            let tc = 0.25 * (3.0 + cs.h);
            best_v = rig.v_belly * ((1.0 - tc) * (0.90 + 0.60 * sin(3.14159265 * tc)));
        }
    }

    let diff = p - best_c;
    let dlen = length(diff);
    var out_n: vec3<f32>;
    if (dlen > 1.0e-5) {
        out_n = diff / dlen;
    } else {
        let ref_v = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(rig.ax_u.x) < 0.9);
        out_n = normalize(cross(rig.ax_u, ref_v));
    }
    return ApertureSDFResult(best_d, out_n, best_v);
}
