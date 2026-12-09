// =============================================================================
// Fullscreen Fluid + Volumetric Air Pressure + Aperture Hardware Composite
// WebGPU Core WGSL (Zero extensions, strict uniformity-safe textureSampleLevel)
// Includes v11.7 strict inside-tank caustics & crisp textureLoad silhouettes!
// =============================================================================

override VIZ_MODE_SPEC: u32 = 0u;
override HAS_TOOL_SPEC: u32 = 0u;
override MOBILE_FAST_SPEC: u32 = 0u;

@group(0) @binding(0) var<uniform> ren: RenderUBO;
@group(0) @binding(1) var lin_sampler: sampler;
@group(0) @binding(2) var tex_fluid_smooth: texture_2d<f32>;
@group(0) @binding(3) var tex_fluid_thick: texture_2d<f32>;
@group(0) @binding(4) var tex_air_vol: texture_3d<f32>;
@group(0) @binding(5) var tex_aux_vol: texture_3d<f32>;
@group(0) @binding(6) var tex_air_ray: texture_2d<f32>;
@group(0) @binding(7) var<storage, read> raster_vis: array<u32>;
@group(0) @binding(8) var<storage, read> grid_air_curr: array<vec2<u32>>;
@group(0) @binding(9) var<storage, read> grid_fluid_vel: array<vec2<u32>>;

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) v_uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
    // WebGPU NDC (+Y up): pure ALU fullscreen triangle (zero local array!)
    let p = vec2<f32>(select(-1.0, 3.0, vid == 1u), select(1.0, -3.0, vid == 2u));
    var out: VsOut;
    out.pos = vec4<f32>(p, 0.0, 1.0);
    out.v_uv = vec2<f32>(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
    return out;
}

// =============================================================================
// Lighting & Utility Constants
// =============================================================================
const SUN_DIR: vec3<f32> = vec3<f32>(0.5168470, 0.7656993, 0.3828496); // normalize(0.54, 0.80, 0.40)
const RIM_DIR: vec3<f32> = vec3<f32>(-0.6885921, 0.4253069, -0.5873286); // normalize(-0.68, 0.42, -0.58)
const SUN_COL: vec3<f32> = vec3<f32>(1.22, 1.15, 1.05);
const RIM_COL: vec3<f32> = vec3<f32>(0.30, 0.62, 1.00);

// Fast integer-power helpers (pure FP32 FMA multiplies — eliminates ~20 SFU pow() stalls!)
fn pow2(x: f32) -> f32 { return x * x; }
fn pow4(x: f32) -> f32 { let x2 = x * x; return x2 * x2; }
fn pow5(x: f32) -> f32 { let x2 = x * x; return x2 * x2 * x; }
fn pow10(x: f32) -> f32 { let x5 = pow5(x); return x5 * x5; }
fn pow18(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; return x8 * x8 * x2; }
fn pow30(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8; return x16 * x8 * x4 * x2; }
fn pow48(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8; return x16 * x16 * x16; }
fn pow64(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8; let x32 = x16 * x16; return x32 * x32; }
fn pow80(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8; let x32 = x16 * x16; return (x32 * x32) * x16; }
fn pow96(x: f32) -> f32 { let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8; let x32 = x16 * x16; return x32 * x32 * x32; }
fn pow220(x: f32) -> f32 {
    let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8;
    let x32 = x16 * x16; let x64 = x32 * x32; let x128 = x64 * x64;
    return x128 * x64 * x16 * x8 * x4;
}
fn pow240(x: f32) -> f32 {
    let x2 = x * x; let x4 = x2 * x2; let x8 = x4 * x4; let x16 = x8 * x8;
    let x32 = x16 * x16; let x64 = x32 * x32; let x128 = x64 * x64;
    return x128 * x64 * x32 * x16;
}

fn isFluidDepth(rel_d: f32) -> bool {
    return abs(rel_d) < 50.0;
}

fn ign(p: vec2<f32>) -> f32 {
    return fract(52.9829189 * fract(dot(p, vec2<f32>(0.06711056, 0.00583715))));
}

fn hash31(p_in: vec3<f32>) -> f32 {
    var p = fract(p_in * 0.1031);
    p += dot(p, p.yzx + vec3<f32>(33.33));
    return fract((p.x + p.y) * p.z);
}

fn noise3(p: vec3<f32>) -> f32 {
    let i = floor(p);
    var f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    let n000 = hash31(i + vec3<f32>(0.0, 0.0, 0.0));
    let n100 = hash31(i + vec3<f32>(1.0, 0.0, 0.0));
    let n010 = hash31(i + vec3<f32>(0.0, 1.0, 0.0));
    let n110 = hash31(i + vec3<f32>(1.0, 1.0, 0.0));
    let n001 = hash31(i + vec3<f32>(0.0, 0.0, 1.0));
    let n101 = hash31(i + vec3<f32>(1.0, 0.0, 1.0));
    let n011 = hash31(i + vec3<f32>(0.0, 1.0, 1.0));
    let n111 = hash31(i + vec3<f32>(1.0, 1.0, 1.0));
    return mix(
        mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
        mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
        f.z
    );
}

// =============================================================================
// Ray-Geometry Intersections
// =============================================================================
fn intersectBox(ro: vec3<f32>, rd: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> vec2<f32> {
    let inv_d = 1.0 / (rd + vec3<f32>(1.0e-8) * (vec3<f32>(1.0) - step(vec3<f32>(1.0e-7), abs(rd))));
    let t0 = (bmin - ro) * inv_d;
    let t1 = (bmax - ro) * inv_d;
    let tmin = min(t0, t1);
    let tmax = max(t0, t1);
    return vec2<f32>(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}

fn boxNormal(p: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> vec3<f32> {
    let c = 0.5 * (bmin + bmax);
    let h = 0.5 * (bmax - bmin);
    let d = (p - c) / max(h, vec3<f32>(1.0e-5));
    let ad = abs(d);
    if (ad.x >= ad.y && ad.x >= ad.z) { return vec3<f32>(sign(d.x), 0.0, 0.0); }
    if (ad.y >= ad.x && ad.y >= ad.z) { return vec3<f32>(0.0, sign(d.y), 0.0); }
    return vec3<f32>(0.0, 0.0, sign(d.z));
}

// Analytical pixel-footprint antialiased wireframe edge mask (zero staircasing at any distance/DPR!)
fn boxEdgeMaskAA(p: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>, width: f32, px_w: f32) -> f32 {
    let d = min(abs(p - bmin), abs(p - bmax));
    let e = min(min(max(d.x, d.y), max(d.y, d.z)), max(d.x, d.z));
    let half_w = max(width, px_w * 1.45);
    let aa = max(px_w * 0.95, half_w * 0.45);
    let cov = 1.0 - smoothstep(max(half_w - aa, 0.0), half_w + aa * 0.65, e);
    let thin_fade = clamp(width / max(half_w, 1.0e-5), 0.42, 1.0);
    return cov * thin_fade;
}

struct NozzleHit {
    hit: bool,
    t: f32,
    n: vec3<f32>,
    is_inner_ring: bool,
};

fn intersectNozzle(ro: vec3<f32>, rd: vec3<f32>) -> NozzleHit {
    var out: NozzleHit;
    out.hit = false;
    out.t = 1.0e9;
    out.n = vec3<f32>(0.0, 1.0, 0.0);
    out.is_inner_ring = false;

    let axis = normalize(CANNON_NOZZLE_DIR);
    let p0 = CANNON_NOZZLE_POS - axis * 0.42;
    let p1 = CANNON_NOZZLE_POS + axis * 0.04;
    let len = length(p1 - p0);
    let r_out = CANNON_NOZZLE_RADIUS * 1.04;
    let r_in  = CANNON_NOZZLE_RADIUS * 0.80;

    let oc = ro - p0;
    let rd_a = dot(rd, axis);
    let oc_a = dot(oc, axis);
    let rd_perp = rd - axis * rd_a;
    let oc_perp = oc - axis * oc_a;

    let A = dot(rd_perp, rd_perp);
    let B = dot(oc_perp, rd_perp);
    let C = dot(oc_perp, oc_perp) - r_out * r_out;
    let disc = B * B - A * C;

    if (disc >= 0.0 && A > 1.0e-6) {
        let sq = sqrt(disc);
        let t0 = (-B - sq) / A;
        let t1 = (-B + sq) / A;
        for (var k: i32 = 0; k < 2; k = k + 1) {
            let tc = select(t1, t0, k == 0);
            if (tc > 0.01 && tc < out.t) {
                let s = oc_a + rd_a * tc;
                if (s >= 0.0 && s <= len) {
                    out.t = tc;
                    let hp = ro + rd * tc;
                    var nh = normalize((hp - p0) - axis * s);
                    if (k == 1) { nh = -nh; }
                    out.n = nh;
                    out.is_inner_ring = (s > len - 0.07);
                    out.hit = true;
                }
            }
        }
    }

    if (abs(rd_a) > 1.0e-5) {
        let tc = dot(p1 - ro, axis) / rd_a;
        if (tc > 0.01 && tc < out.t) {
            let hp = ro + rd * tc;
            let rr = length(hp - p1);
            if (rr <= r_out && rr >= r_in * 0.85) {
                out.t = tc;
                out.n = select(-axis, axis, rd_a < 0.0);
                out.is_inner_ring = true;
                out.hit = true;
            }
        }
    }
    return out;
}

// =============================================================================
// Scientific Color Maps
// =============================================================================
fn airPressureColor(p_norm: f32) -> vec3<f32> {
    let a = clamp(abs(p_norm), 0.0, 1.0);
    if (p_norm >= 0.0) {
        let c0 = vec3<f32>(1.00, 0.68, 0.08);
        let c1 = vec3<f32>(1.00, 0.30, 0.04);
        let c2 = vec3<f32>(0.96, 0.10, 0.14);
        let c3 = vec3<f32>(1.00, 0.28, 0.12);
        if (a < 0.38) { return mix(c0, c1, a / 0.38); }
        if (a < 0.78) { return mix(c1, c2, (a - 0.38) / 0.40); }
        return mix(c2, c3, (a - 0.78) / 0.22);
    } else {
        let c0 = vec3<f32>(0.04, 0.84, 1.00);
        let c1 = vec3<f32>(0.10, 0.42, 1.00);
        let c2 = vec3<f32>(0.48, 0.16, 1.00);
        let c3 = vec3<f32>(0.68, 0.28, 1.00);
        if (a < 0.38) { return mix(c0, c1, a / 0.38); }
        if (a < 0.78) { return mix(c1, c2, (a - 0.38) / 0.40); }
        return mix(c2, c3, (a - 0.78) / 0.22);
    }
}

fn particleEnergyColor(speed_norm: f32, p_norm: f32) -> vec3<f32> {
    let t = clamp(speed_norm, 0.0, 1.0);
    let c0 = vec3<f32>(0.03, 0.12, 0.42);
    let c1 = vec3<f32>(0.02, 0.68, 0.88);
    let c2 = vec3<f32>(0.98, 0.76, 0.10);
    let c3 = vec3<f32>(1.00, 0.18, 0.24);
    var base: vec3<f32>;
    if (t < 0.35) {
        base = mix(c0, c1, t / 0.35);
    } else if (t < 0.72) {
        base = mix(c1, c2, (t - 0.35) / 0.37);
    } else {
        base = mix(c2, c3, (t - 0.72) / 0.28);
    }
    let p_tint = airPressureColor(p_norm);
    return mix(base, p_tint, clamp(abs(p_norm) * 0.38, 0.0, 0.42));
}

// =============================================================================
// Obsidian-Navy Studio Environment, Floor & Strict Inside-Tank Caustics (v11.7)
// =============================================================================
fn sampleStudioSky(rd: vec3<f32>) -> vec3<f32> {
    let h = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
    let zenith  = vec3<f32>(0.005, 0.009, 0.020);
    let horizon = vec3<f32>(0.014, 0.025, 0.046);
    let nadir   = vec3<f32>(0.004, 0.007, 0.013);
    var col = mix(horizon, zenith, smoothstep(0.45, 0.95, h));
    col = mix(nadir, col, smoothstep(0.15, 0.52, h));

    if (rd.y > 0.16) {
        let box_p = rd.xz / max(rd.y, 0.16);
        let d = abs(box_p - vec2<f32>(0.18, 0.10)) - vec2<f32>(0.82, 0.44);
        let softbox = 1.0 - smoothstep(0.0, 0.42, length(max(d, vec2<f32>(0.0))));
        col += vec3<f32>(0.38, 0.48, 0.66) * softbox * 0.62;
    }

    let sun_amt = max(dot(rd, SUN_DIR), 0.0);
    col += SUN_COL * (pow18(sun_amt) * 0.14 + pow220(sun_amt) * 2.5);
    let rim_amt = max(dot(rd, RIM_DIR), 0.0);
    col += RIM_COL * pow10(rim_amt) * 0.20;
    return col;
}

fn shadeFloor(p: vec3<f32>, rd: vec3<f32>, viz_mode: u32, is_refract: bool) -> vec3<f32> {
    let dist = length(p.xz - vec2<f32>(3.0, 2.0));
    var base = mix(vec3<f32>(0.011, 0.016, 0.026), vec3<f32>(0.005, 0.008, 0.014), smoothstep(2.5, 16.0, dist));

    // Analytical grazing-aware band-limited floor grid AA (zero moire on 3x OLED phones & desktop!)
    let ray_len = length(p - ren.cam_pos.xyz);
    let px_w = ray_len / max(ren.cam_pos.w, 1.0);
    let graze = 1.0 / max(abs(rd.y), 0.14);
    let fw_maj = px_w * clamp(graze * 0.65, 1.0, 6.0);
    let g_maj = abs(fract(p.xz - 0.5) - 0.5);
    let maj_w = max(0.010, fw_maj * 1.05);
    let maj_aa = max(0.008, fw_maj * 0.85);
    let maj_fade = (1.0 - smoothstep(0.22, 0.48, fw_maj)) * clamp(0.014 / maj_w, 0.25, 1.0);
    let maj_line = (1.0 - smoothstep(max(maj_w - maj_aa, 0.0), maj_w + maj_aa, min(g_maj.x, g_maj.y))) * maj_fade;

    var min_line: f32 = 0.0;
    let fw_min = fw_maj * 4.0;
    if (fw_min < 0.46) {
        let g_min = abs(fract(p.xz * 4.0 - 0.5) - 0.5);
        let min_w = max(0.025, fw_min * 1.05);
        let min_aa = max(0.020, fw_min * 0.85);
        let min_fade = (1.0 - smoothstep(0.16, 0.44, fw_min)) * clamp(0.032 / min_w, 0.25, 1.0);
        min_line = (1.0 - smoothstep(max(min_w - min_aa, 0.0), min_w + min_aa, min(g_min.x, g_min.y))) * min_fade;
    }

    let grid_fade = exp(-dist * 0.105);
    base += vec3<f32>(0.016, 0.032, 0.056) * min_line * 0.30 * grid_fade;
    base += vec3<f32>(0.034, 0.068, 0.112) * maj_line * 0.58 * grid_fade;

    let do_vol_floor = !(MOBILE_FAST_SPEC != 0u && is_refract);
    if (do_vol_floor && p.x >= -1.2 && p.x <= 7.2 && p.z >= -1.2 && p.z <= 5.2) {
        // Strict interior tank footprint mask (v11.7): zero outside cyan caustic/air bleed!
        let edge_d      = min(p.xz - DOMAIN_MIN.xz, DOMAIN_MAX.xz - p.xz);
        let inside_tank = smoothstep(0.005, 0.045, min(edge_d.x, edge_d.y));
        let fast_taps   = (MOBILE_FAST_SPEC != 0u) || is_refract;
        let n_taps: i32 = select(4, 2, fast_taps);
        let tap_step    = select(0.52, 0.95, fast_taps);
        let tap_occ     = select(0.36, 0.72, fast_taps);
        var fluid_occ: f32 = 0.0;
        var caust_acc: f32 = 0.0;
        for (var i: i32 = 1; i <= n_taps; i = i + 1) {
            let sp = p + SUN_DIR * (f32(i) * tap_step);
            if (all(sp >= DOMAIN_MIN) && all(sp <= DOMAIN_MAX)) {
                let uvw = (sp - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN);
                let phi = textureSampleLevel(tex_aux_vol, lin_sampler, uvw, 0.0).r;
                fluid_occ += phi * tap_occ;
                if (inside_tank > 0.0) {
                    let iface = phi * (1.0 - phi) * 4.0;
                    let wave = sin(sp.x * 11.0 + ren.domain_max.w * 4.0) *
                               cos(sp.z * 11.0 - ren.domain_max.w * 3.2);
                    caust_acc += iface * (0.5 + 0.5 * wave);
                }
            }
        }
        base *= mix(0.38, 1.0, exp(-fluid_occ * 1.1));

        if (inside_tank > 0.0 && viz_mode != VIZ_AIR_VOLUME && caust_acc > 0.01) {
            if (fast_taps) {
                let cw = 0.5 + 0.5 * sin(p.x * 9.5 + ren.domain_max.w * 2.8) * cos(p.z * 9.5 - ren.domain_max.w * 2.2);
                let caust = clamp(caust_acc * 1.10, 0.0, 1.0) * (0.35 + 0.65 * cw * cw);
                base += vec3<f32>(0.05, 0.38, 0.56) * caust * 0.78 * inside_tank;
            } else {
                let n_c = max(noise3(vec3<f32>(p.xz * 4.5, ren.domain_max.w * 1.4)), 0.0);
                let caust = clamp(caust_acc * 0.65, 0.0, 1.0) * (n_c * sqrt(n_c));
                base += vec3<f32>(0.05, 0.38, 0.56) * caust * 0.90 * inside_tank;
            }
        }

        if (!fast_taps && inside_tank > 0.0 && viz_mode != VIZ_FLUID_ONLY) {
            let uvw_low = clamp((vec3<f32>(p.x, 0.35, p.z) - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN), vec3<f32>(0.0), vec3<f32>(1.0));
            let dp_low = textureSampleLevel(tex_air_vol, lin_sampler, uvw_low, 0.0).r / max(ren.render_params.x, 0.25);
            base += airPressureColor(dp_low) * smoothstep(0.10, 0.85, abs(dp_low)) * 0.075 * inside_tank;
        }
    }

    if (!is_refract) {
        let R = reflect(rd, vec3<f32>(0.0, 1.0, 0.0));
        let fres = 0.025 + 0.18 * pow4(1.0 - clamp(-rd.y, 0.0, 1.0));
        base += sampleStudioSky(R) * fres * 0.32;
    }

    let fog = 1.0 - exp(-dist * 0.048);
    // Horizon fog color directly (avoids a second full sampleStudioSky() on every floor pixel!)
    let fog_col = vec3<f32>(0.013, 0.023, 0.043);
    return mix(base, fog_col, clamp(fog * 0.85, 0.0, 0.92));
}

fn traceBackground(ro: vec3<f32>, rd: vec3<f32>, viz_mode: u32, is_refract: bool) -> vec4<f32> {
    var col = sampleStudioSky(rd);
    var t_bg: f32 = 1.0e5;

    if (rd.y < -1.0e-4) {
        let tf = (-0.005 - ro.y) / rd.y;
        if (tf > 0.001 && tf < 120.0) {
            t_bg = tf;
            col = shadeFloor(ro + rd * tf, rd, viz_mode, is_refract);
        }
    }

    let box_t = intersectBox(ro, rd, DOMAIN_MIN, DOMAIN_MAX);
    if (box_t.y > max(box_t.x, 0.0) && box_t.y < t_bg) {
        let p_back = ro + rd * box_t.y;
        let n_back = boxNormal(p_back, DOMAIN_MIN, DOMAIN_MAX);
        let wall_uv = select(select(p_back.xy, p_back.xz, abs(n_back.y) > 0.5), p_back.zy, abs(n_back.x) > 0.5);
        let px_w = box_t.y / max(ren.cam_pos.w, 1.0);
        let wall_fw = (px_w * 2.0) / max(abs(dot(rd, n_back)), 0.20);
        let g = abs(fract(wall_uv * 2.0 - 0.5) - 0.5);
        let lw = max(0.020, wall_fw * 1.10);
        let laa = max(0.012, wall_fw * 0.85);
        let lfade = (1.0 - smoothstep(0.18, 0.45, wall_fw)) * clamp(0.024 / lw, 0.35, 1.0);
        let line = (1.0 - smoothstep(max(lw - laa, 0.0), lw + laa, min(g.x, g.y))) * lfade;
        let edge = boxEdgeMaskAA(p_back, DOMAIN_MIN, DOMAIN_MAX, 0.026, px_w);

        col = mix(col, vec3<f32>(0.012, 0.024, 0.044), 0.24);
        col += vec3<f32>(0.045, 0.115, 0.185) * line * 0.20;
        col += vec3<f32>(0.24, 0.48, 0.68) * edge * 0.34;
    }

    return vec4<f32>(col, t_bg);
}

// =============================================================================
// Screen-Space Fluid Normal Reconstruction & Physical Water Shading
// =============================================================================
fn reconstructViewPos(uv: vec2<f32>, lin_depth: f32) -> vec3<f32> {
    let ndc = uv * 2.0 - 1.0;
    return vec3<f32>(
        ndc.x * ren.inv_proj[0][0] * lin_depth,
        ndc.y * ren.inv_proj[1][1] * lin_depth,
        -lin_depth
    );
}

struct FluidNormalInfo {
    n_view: vec3<f32>,
    n_fluid: i32,
};

fn computeFluidNormalView(
    pix: vec2<i32>, max_pix: vec2<i32>, uv: vec2<f32>, texel: vec2<f32>,
    center_rel_d: f32, ref_depth: f32, center_vpos: vec3<f32>, view_ray: vec3<f32>
) -> FluidNormalInfo {
    let d_l = textureLoad(tex_fluid_smooth, clamp(pix - vec2<i32>(1, 0), vec2<i32>(0), max_pix), 0).r;
    let d_r = textureLoad(tex_fluid_smooth, clamp(pix + vec2<i32>(1, 0), vec2<i32>(0), max_pix), 0).r;
    let d_u = textureLoad(tex_fluid_smooth, clamp(pix - vec2<i32>(0, 1), vec2<i32>(0), max_pix), 0).r;
    let d_d = textureLoad(tex_fluid_smooth, clamp(pix + vec2<i32>(0, 1), vec2<i32>(0), max_pix), 0).r;

    let is_l = isFluidDepth(d_l);
    let is_r = isFluidDepth(d_r);
    let is_u = isFluidDepth(d_u);
    let is_d = isFluidDepth(d_d);
    let n_fluid = select(0, 1, is_l) + select(0, 1, is_r) + select(0, 1, is_u) + select(0, 1, is_d);

    let max_jump: f32 = 0.20;
    let use_r = is_r && abs(d_r - center_rel_d) < max_jump;
    let use_l = is_l && abs(d_l - center_rel_d) < max_jump;
    let use_d = is_d && abs(d_d - center_rel_d) < max_jump;
    let use_u = is_u && abs(d_u - center_rel_d) < max_jump;

    var dpx: vec3<f32>;
    if (use_r && use_l) {
        let dx_r = reconstructViewPos(uv + vec2<f32>(texel.x, 0.0), d_r + ref_depth) - center_vpos;
        let dx_l = center_vpos - reconstructViewPos(uv - vec2<f32>(texel.x, 0.0), d_l + ref_depth);
        let wr = 1.0 / (1.0e-4 + abs(d_r - center_rel_d));
        let wl = 1.0 / (1.0e-4 + abs(d_l - center_rel_d));
        dpx = (dx_r * wr + dx_l * wl) / (wr + wl);
    } else if (use_r) {
        dpx = reconstructViewPos(uv + vec2<f32>(texel.x, 0.0), d_r + ref_depth) - center_vpos;
    } else if (use_l) {
        dpx = center_vpos - reconstructViewPos(uv - vec2<f32>(texel.x, 0.0), d_l + ref_depth);
    } else {
        return FluidNormalInfo(normalize(-view_ray + vec3<f32>(0.0, 0.24, 0.0)), n_fluid);
    }

    var dpy: vec3<f32>;
    if (use_d && use_u) {
        let dy_d = reconstructViewPos(uv + vec2<f32>(0.0, texel.y), d_d + ref_depth) - center_vpos;
        let dy_u = center_vpos - reconstructViewPos(uv - vec2<f32>(0.0, texel.y), d_u + ref_depth);
        let wd = 1.0 / (1.0e-4 + abs(d_d - center_rel_d));
        let wu = 1.0 / (1.0e-4 + abs(d_u - center_rel_d));
        dpy = (dy_d * wd + dy_u * wu) / (wd + wu);
    } else if (use_d) {
        dpy = reconstructViewPos(uv + vec2<f32>(0.0, texel.y), d_d + ref_depth) - center_vpos;
    } else if (use_u) {
        dpy = center_vpos - reconstructViewPos(uv - vec2<f32>(0.0, texel.y), d_u + ref_depth);
    } else {
        return FluidNormalInfo(normalize(-view_ray + vec3<f32>(0.0, 0.24, 0.0)), n_fluid);
    }

    var n = cross(dpy, dpx);
    let nlen = length(n);
    if (nlen < 1.0e-7) { return FluidNormalInfo(normalize(-view_ray), n_fluid); }
    n /= nlen;
    if (n.z < 0.0) { n = -n; }
    return FluidNormalInfo(n, n_fluid);
}

fn silhouetteEdgeCov(n_fluid: i32, raw_thick: f32) -> f32 {
    if (n_fluid >= 4) { return 1.0; }
    let t = smoothstep(0.03, 0.24, raw_thick);
    if (n_fluid == 3) { return mix(0.74, 0.92, t); }
    if (n_fluid == 2) { return mix(0.50, 0.74, t); }
    if (n_fluid == 1) { return mix(0.30, 0.54, t); }
    return mix(0.24, 0.46, t);
}

fn shadeRealisticWater(
    world_pos: vec3<f32>, N_world: vec3<f32>, ray_dir: vec3<f32>,
    fluid_smooth: vec4<f32>, thick_sample: vec2<f32>, bg_direct: vec3<f32>,
    viz_mode: u32, n_fluid: i32
) -> vec3<f32> {
    let speed     = fluid_smooth.g;
    let foam_sim  = clamp(fluid_smooth.b, 0.0, 1.0);
    let raw_thick = max(thick_sample.r, 0.0);
    let thickness = max(raw_thick * 1.10, 0.03);
    let spray     = thick_sample.g;

    let sigma_a = vec3<f32>(0.62, 0.165, 0.052);
    let transmittance = exp(-sigma_a * thickness);

    var bg_refr = vec3<f32>(0.010, 0.020, 0.036);
    if (transmittance.b >= 0.06) {
        var refr_dir = refract(ray_dir, N_world, 1.0 / 1.333);
        if (length(refr_dir) < 0.01) { refr_dir = ray_dir; }
        bg_refr = traceBackground(world_pos + refr_dir * 0.04, normalize(refr_dir), viz_mode, true).rgb;
    }

    let deep_scatter = vec3<f32>(0.008, 0.062, 0.155);
    let thin_scatter = vec3<f32>(0.045, 0.440, 0.620);
    let thin_factor = exp(-thickness * 0.54);
    let scatter_col = mix(deep_scatter, thin_scatter, thin_factor);

    let ndl = max(dot(N_world, SUN_DIR), 0.0);
    let back_d = clamp(dot(ray_dir, SUN_DIR), 0.0, 1.0);
    let sss_back  = (back_d * back_d * back_d) * exp(-thickness * 0.65);
    let sss_crest = (0.32 + 0.68 * ndl) * thin_factor;
    let sss = vec3<f32>(0.06, 0.54, 0.70) * (sss_back * 0.55 + sss_crest * 0.28);

    let body = bg_refr * transmittance * 0.88 + scatter_col * (1.0 - transmittance * 0.82) + sss;

    let cos_theta = clamp(dot(N_world, -ray_dir), 0.0, 1.0);
    let fresnel = 0.022 + 0.978 * pow5(1.0 - cos_theta);
    let R = reflect(ray_dir, N_world);
    let env_refl = sampleStudioSky(R);

    let H_sun = normalize(SUN_DIR - ray_dir);
    let ndh_s = max(dot(N_world, H_sun), 0.0);
    let spec_sun = pow240(ndh_s) * 3.6 + pow30(ndh_s) * 0.18;
    let H_rim = normalize(RIM_DIR - ray_dir);
    let spec_rim = pow48(max(dot(N_world, H_rim), 0.0)) * 0.58;

    var air_sheen = vec3<f32>(0.0);
    if (viz_mode == VIZ_COMBINED) {
        let sp = clamp((world_pos + N_world * 0.075 - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN), vec3<f32>(0.0), vec3<f32>(1.0));
        let dp = textureSampleLevel(tex_air_vol, lin_sampler, sp, 0.0).r / max(ren.render_params.x, 0.20);
        let dp_log = asinh(abs(dp) * 2.6) / 2.6;
        let p_vis = sign(dp) * clamp(dp_log / 1.45, 0.0, 1.0);
        let p_mag = smoothstep(0.05, 0.65, dp_log) * clamp(ren.render_params.y * 0.72, 0.0, 1.8);
        air_sheen = airPressureColor(p_vis) * p_mag * (0.14 + 0.38 * fresnel);
    }

    let water_col = mix(body, env_refl, clamp(fresnel * 0.92, 0.0, 0.92))
                  + SUN_COL * spec_sun
                  + RIM_COL * spec_rim
                  + air_sheen;

    let is_bulk = smoothstep(0.04, 0.22, raw_thick);
    let foam_amt = clamp(
        foam_sim * mix(0.45, 0.85, is_bulk) +
        smoothstep(3.8, 9.8, speed) * 0.42 * is_bulk +
        smoothstep(0.16, 0.90, spray) * 0.24,
        0.0, 0.86
    );

    let wrap_sun = clamp((dot(N_world, SUN_DIR) + 0.45) / 1.45, 0.0, 1.0);
    let wrap_rim = clamp((dot(N_world, RIM_DIR) + 0.35) / 1.35, 0.0, 1.0);
    let foam_col = vec3<f32>(0.86, 0.95, 1.00) * (0.30 + 0.72 * wrap_sun) + RIM_COL * wrap_rim * 0.24;

    let shaded = mix(water_col, foam_col, foam_amt);
    let edge_cov = silhouetteEdgeCov(n_fluid, raw_thick);
    let droplet_alpha = clamp(0.42 + 0.58 * smoothstep(0.015, 0.14, raw_thick) + fresnel * 0.35, 0.0, 1.0) * edge_cov;
    return mix(bg_direct, shaded, droplet_alpha);
}

// =============================================================================
// Full-Resolution 192x128x128 Midplane Scientific Slice (Viz Mode 2)
// =============================================================================
struct FineSliceSample {
    air_xy: vec4<f32>,
    phi_xy: f32,
};

fn sampleFineSliceXY(p_w: vec3<f32>) -> FineSliceSample {
    let gc = (p_w - DOMAIN_MIN) * INV_CELL_SIZE - 0.5;
    let z_i = clamp(i32(round(gc.z)), 1, i32(GRID_Z) - 2);
    let gxy = clamp(gc.xy, vec2<f32>(1.0), vec2<f32>(f32(GRID_X) - 2.001, f32(GRID_Y) - 2.001));
    let c0 = vec2<i32>(floor(gxy));
    let f = fract(gxy);

    let i00 = gridIdx(vec3<i32>(c0.x,     c0.y,     z_i));
    let i10 = gridIdx(vec3<i32>(c0.x + 1, c0.y,     z_i));
    let i01 = gridIdx(vec3<i32>(c0.x,     c0.y + 1, z_i));
    let i11 = gridIdx(vec3<i32>(c0.x + 1, c0.y + 1, z_i));

    let a00 = unpackF16x4(grid_air_curr[i00]);
    let a10 = unpackF16x4(grid_air_curr[i10]);
    let a01 = unpackF16x4(grid_air_curr[i01]);
    let a11 = unpackF16x4(grid_air_curr[i11]);
    let air_xy = mix(mix(a00, a10, f.x), mix(a01, a11, f.x), f.y);

    let p00 = unpackF16x4(grid_fluid_vel[i00]).w;
    let p10 = unpackF16x4(grid_fluid_vel[i10]).w;
    let p01 = unpackF16x4(grid_fluid_vel[i01]).w;
    let p11 = unpackF16x4(grid_fluid_vel[i11]).w;
    let phi_xy = clamp(mix(mix(p00, p10, f.x), mix(p01, p11, f.x), f.y), 0.0, 1.0);

    return FineSliceSample(air_xy, phi_xy);
}

fn evaluatePressureSlice(p_w: vec3<f32>, scenario_id: u32) -> vec4<f32> {
    if (isScenarioSolid(p_w, scenario_id)) {
        return vec4<f32>(0.14, 0.22, 0.30, 0.72);
    }

    let fs = sampleFineSliceXY(p_w);
    let dp_raw = fs.air_xy.w;
    let vel_xy = fs.air_xy.xy;
    let phi    = fs.phi_xy;

    let p_scale = max(ren.render_params.x, 0.20);
    let p_raw   = dp_raw / p_scale;
    let abs_p   = abs(p_raw);
    let abs_log = asinh(abs_p * 2.6) / 2.6;
    let p_vis   = sign(p_raw) * clamp(abs_log / 1.45, 0.0, 1.0);

    var col = mix(vec3<f32>(0.020, 0.036, 0.068), airPressureColor(p_vis) * 1.12, smoothstep(0.025, 0.45, abs_log));

    let iso_d = abs(fract(abs_log * 3.8 + 0.5) - 0.5);
    let iso_line = (1.0 - smoothstep(0.025, 0.065, iso_d)) * smoothstep(0.065, 0.16, abs_log);
    col = mix(col, vec3<f32>(1.0, 0.96, 0.90) * 1.28, iso_line * 0.60);

    let spd_xy = length(vel_xy);
    if (spd_xy > 0.35 && phi < 0.45) {
        let cell_uv = fract(p_w.xy / 0.32) - 0.5;
        let dir = vel_xy / spd_xy;
        let perp = vec2<f32>(-dir.y, dir.x);
        let along = dot(cell_uv, dir);
        let across = abs(dot(cell_uv, perp));
        let shaft = (1.0 - smoothstep(0.025, 0.055, across)) * step(-0.24, along) * step(along, 0.20);
        let head  = (1.0 - smoothstep(0.02, 0.05, abs(across - max(0.0, 0.24 - along) * 0.72))) *
                    step(0.06, along) * step(along, 0.24);
        let arrow = max(shaft, head) * smoothstep(0.35, 2.4, spd_xy);
        col = mix(col, vec3<f32>(0.94, 0.99, 1.0), arrow * 0.65);
    }

    if (phi > 0.42) {
        let fluid_slice = mix(vec3<f32>(0.025, 0.18, 0.36), col, 0.25);
        col = mix(col, fluid_slice, smoothstep(0.42, 0.65, phi) * 0.80);
    }
    let iface_line = 1.0 - smoothstep(0.03, 0.11, abs(phi - 0.5));
    col = mix(col, vec3<f32>(0.40, 0.96, 1.00) * 1.35, iface_line * 0.88);

    let bd = min(p_w.xy - DOMAIN_MIN.xy, DOMAIN_MAX.xy - p_w.xy);
    let border = 1.0 - smoothstep(0.015, 0.04, min(bd.x, bd.y));
    col = mix(col, vec3<f32>(0.60, 0.86, 1.0), border * 0.82);

    let alpha = clamp(0.44 + 0.36 * smoothstep(0.05, 0.65, abs_p) + 0.22 * smoothstep(0.42, 0.65, phi) + border * 0.4, 0.0, 0.84);
    return vec4<f32>(col, alpha);
}

// =============================================================================
// Frosted Glass Baffle Wall (Scenario 0) & Industrial Nozzle (Scenario 1)
// =============================================================================
fn shadeBaffleWall(ro: vec3<f32>, rd: vec3<f32>, t_hit: f32, bmin: vec3<f32>, bmax: vec3<f32>) -> vec4<f32> {
    let p = ro + rd * t_hit;
    var n = boxNormal(p, bmin, bmax);
    if (dot(n, rd) > 0.0) { n = -n; }

    let px_w = t_hit / max(ren.cam_pos.w, 1.0);
    let fres_b = 1.0 - clamp(dot(n, -rd), 0.0, 1.0);
    let fres = fres_b * fres_b * fres_b;
    let edge = boxEdgeMaskAA(p, bmin, bmax, 0.035, px_w);
    let lip_w = max(0.045, px_w * 1.8);
    let bottom_lip = 1.0 - smoothstep(max(lip_w * 0.25, 0.01), lip_w, abs(p.y - bmin.y));

    let refl = sampleStudioSky(reflect(rd, n));
    var col = mix(vec3<f32>(0.10, 0.18, 0.28), refl * 1.15, 0.42 + 0.48 * fres);
    col += vec3<f32>(0.42, 0.80, 0.98) * edge * 0.72;
    col += vec3<f32>(0.98, 0.74, 0.28) * bottom_lip * 0.52;

    let alpha = clamp(0.14 + 0.32 * fres + 0.52 * edge + 0.22 * bottom_lip, 0.0, 0.84);
    return vec4<f32>(col, alpha);
}

fn shadeNozzle(p: vec3<f32>, n: vec3<f32>, rd: vec3<f32>, is_inner_ring: bool) -> vec3<f32> {
    let _p = p;
    let ndl = max(dot(n, SUN_DIR), 0.0);
    let H = normalize(SUN_DIR - rd);
    let spec = pow64(max(dot(n, H), 0.0));
    var metal = vec3<f32>(0.12, 0.15, 0.20) * (0.45 + 0.95 * ndl) + vec3<f32>(0.55, 0.64, 0.76) * spec * 0.85;
    if (is_inner_ring) {
        metal = mix(metal, vec3<f32>(1.0, 0.44, 0.10) * 1.45, 0.78);
    }
    return metal;
}

fn toolAccentColor(mode: u32, invert: bool) -> vec3<f32> {
    let eff = effectiveToolMode(mode, select(0u, 1u, invert));
    if (eff == TOOL_STIR)    { return vec3<f32>(0.30, 0.96, 1.00); }
    if (eff == TOOL_AIRJET)  { return vec3<f32>(1.00, 0.67, 0.13); }
    if (eff == TOOL_VORTEX)  { return select(vec3<f32>(0.14, 0.88, 1.00), vec3<f32>(0.76, 0.34, 1.00), invert); }
    if (eff == TOOL_HOSE)    { return vec3<f32>(1.00, 0.48, 0.08); }
    if (eff == TOOL_PUMP)    { return vec3<f32>(0.10, 0.66, 1.00); }
    if (eff == TOOL_AIR_VAC) { return vec3<f32>(0.55, 0.40, 1.00); }
    return select(vec3<f32>(1.00, 0.32, 0.10), vec3<f32>(0.22, 0.76, 1.00), invert);
}

// =============================================================================
// Physical Aperture-Science Hardware PBR SDF (All 4 Elastic-Hose Devices)
// 1:1 geometry sync with common.wgsl & sim_physics.wgsl (2-node draped Bezier!)
// =============================================================================
fn sminCubic(a: f32, b: f32, k: f32) -> f32 {
    let h = max(k - abs(a - b), 0.0) / max(k, 1.0e-5);
    return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

fn sdCappedConeY(p: vec3<f32>, y0: f32, y1: f32, r0: f32, r1: f32) -> f32 {
    let h = 0.5 * (y1 - y0);
    let py = p.y - 0.5 * (y0 + y1);
    let q = vec2<f32>(length(p.xz), py);
    let k1 = vec2<f32>(r1, h);
    let k2 = vec2<f32>(r1 - r0, 2.0 * h);
    let ca = vec2<f32>(q.x - min(q.x, select(r1, r0, q.y < 0.0)), abs(q.y) - h);
    let cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / max(dot(k2, k2), 1.0e-6), 0.0, 1.0);
    let s = select(1.0, -1.0, cb.x < 0.0 && ca.y < 0.0);
    return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}

fn sdTorusY(p: vec3<f32>, cy: f32, R: f32, r: f32) -> f32 {
    let q = vec2<f32>(length(p.xz) - R, p.y - cy);
    return length(q) - r;
}

fn sdSegmentDistH(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>) -> vec2<f32> {
    let pa = p - a;
    let ba = b - a;
    let h = clamp(dot(pa, ba) / max(dot(ba, ba), 1.0e-6), 0.0, 1.0);
    return vec2<f32>(length(pa - ba * h), h);
}

const MAT_CERAMIC: f32  = 1.0;
const MAT_GUNMETAL: f32 = 2.0;
const MAT_THROAT: f32   = 3.0;
const MAT_LED: f32      = 4.0;
const MAT_HOSE: f32     = 5.0;
const MAT_IMPELLER: f32 = 6.0;

fn opUnionMat(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return select(b, a, a.x < b.x);
}

struct ApertureRig {
    c_pos: vec3<f32>,
    ax_r: vec3<f32>,
    ax_u: vec3<f32>,
    ax_f: vec3<f32>,
    sc: f32,
    anchor: vec3<f32>,
    rib_freq: f32,
    total_len: f32,
    eff_tool: u32,
    is_active: bool,
    sim_t: f32,
    pts: array<vec3<f32>, 9>,
    arc: array<f32, 9>,
};

fn evalApertureSDF(p: vec3<f32>, rig: ptr<function, ApertureRig>) -> vec2<f32> {
    let d = p - (*rig).c_pos;
    let q = vec3<f32>(dot(d, (*rig).ax_r), dot(d, (*rig).ax_u), dot(d, (*rig).ax_f)) / (*rig).sc;
    let r_xz = length(q.xz);
    var res = vec2<f32>(1.0e5, 0.0);

    // 1. Physical Aperture Device Head (1:1 with APERTURE_*_FACTOR)
    let body_len = APERTURE_BODY_LEN_FACTOR; // 0.90
    if (length(q - vec3<f32>(0.0, 0.5 * body_len, 0.0)) < 1.25) {
        if ((*rig).eff_tool == TOOL_HOSE) {
            let body_r = APERTURE_HOSE_BODY_R_FACTOR;
            var d_spout = sdCappedConeY(q, 0.015, 0.23, body_r - 0.018, 0.34) - 0.018;
            let d_bore  = max(r_xz - 0.36, q.y - 0.14);
            d_spout = max(d_spout, -d_bore);
            res = opUnionMat(res, vec2<f32>(d_spout, MAT_GUNMETAL));

            let d_throat = sdCappedConeY(q, 0.07, 0.16, 0.36, 0.31);
            res = opUnionMat(res, vec2<f32>(d_throat, MAT_THROAT));

            let d_led_ring = sdTorusY(q, 0.245, body_r - 0.055, 0.034);
            res = opUnionMat(res, vec2<f32>(d_led_ring, MAT_LED));

            let d_bell  = sdCappedConeY(q, 0.28, 0.64, body_r - 0.050, body_r - 0.035) - 0.045;
            let d_dome  = length(q - vec3<f32>(0.0, 0.63, 0.0)) - (body_r - 0.010);
            var d_shell = max(sminCubic(d_bell, d_dome, 0.11), q.y - (body_len - 0.02));

            let seam_h = abs(q.y - 0.53) - 0.012;
            let seam_v = max(abs(q.x) - 0.011, 0.53 - q.y);
            let seam   = min(seam_h, seam_v);
            let shell_mat = select(MAT_CERAMIC, MAT_THROAT, seam < 0.008 && d_shell > -0.025);
            if (seam < 0.0) { d_shell += min(-seam, 0.009); }
            res = opUnionMat(res, vec2<f32>(d_shell, shell_mat));

            let eye_p = q - vec3<f32>(0.0, 0.45, body_r - 0.010);
            let d_bezel = max(length(eye_p.xy) - 0.105, abs(eye_p.z) - 0.050) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_bezel, MAT_GUNMETAL));
            let d_eye = length(q - vec3<f32>(0.0, 0.45, body_r + 0.032)) - 0.062;
            res = opUnionMat(res, vec2<f32>(d_eye, MAT_LED));

            let d_top = sdCappedConeY(q, body_len - 0.07, body_len + 0.04, 0.24, 0.18) - 0.015;
            res = opUnionMat(res, vec2<f32>(d_top, MAT_GUNMETAL));
        } else if ((*rig).eff_tool == TOOL_AIRJET) {
            let body_r = APERTURE_HOSE_BODY_R_FACTOR;
            var d_diff = sdCappedConeY(q, 0.015, 0.24, body_r + 0.012, 0.355) - 0.018;
            let d_bore = max(r_xz - 0.37, q.y - 0.16);
            d_diff = max(d_diff, -d_bore);
            res = opUnionMat(res, vec2<f32>(d_diff, MAT_GUNMETAL));

            let d_throat = sdCappedConeY(q, 0.13, 0.22, 0.35, 0.30);
            res = opUnionMat(res, vec2<f32>(d_throat, MAT_THROAT));
            if (q.y > 0.02 && q.y < 0.15 && r_xz < 0.38) {
                let g_ring = sdTorusY(q, 0.075, 0.22, 0.016);
                let g_vane = max(min(abs(q.x), abs(q.z)) - 0.014, max(abs(q.y - 0.08) - 0.024, r_xz - 0.36));
                let g_hub  = length(q - vec3<f32>(0.0, 0.085, 0.0)) - 0.068;
                res = opUnionMat(res, vec2<f32>(min(min(g_ring, g_vane), g_hub), MAT_IMPELLER));
            }

            let d_led_ring = sdTorusY(q, 0.255, body_r - 0.045, 0.036);
            res = opUnionMat(res, vec2<f32>(d_led_ring, MAT_LED));

            var d_shell = sdCappedConeY(q, 0.29, body_len - 0.04, body_r - 0.045, body_r - 0.058) - 0.045;
            let on_side  = (abs(q.x) > (body_r - 0.115) && abs(q.z) < 0.22);
            let in_louver = on_side && (abs(q.y - 0.43) < 0.016 || abs(q.y - 0.51) < 0.016 || abs(q.y - 0.59) < 0.016);
            let seam_v  = max(abs(q.x) - 0.011, 0.65 - q.y);
            let in_seam  = in_louver || (seam_v < 0.008 && d_shell > -0.025);
            if (in_louver) { d_shell += 0.010; }
            res = opUnionMat(res, vec2<f32>(d_shell, select(MAT_CERAMIC, MAT_THROAT, in_seam)));

            let d_band = sdCappedConeY(q, 0.69, 0.76, body_r - 0.008, body_r - 0.012) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_band, MAT_GUNMETAL));

            let eye_p = q - vec3<f32>(0.0, 0.48, body_r - 0.012);
            let d_bezel = max(length(eye_p.xy) - 0.108, abs(eye_p.z) - 0.050) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_bezel, MAT_GUNMETAL));
            let d_eye = length(q - vec3<f32>(0.0, 0.48, body_r + 0.030)) - 0.064;
            res = opUnionMat(res, vec2<f32>(d_eye, MAT_LED));

            let d_top = sdCappedConeY(q, body_len - 0.06, body_len + 0.04, 0.25, 0.18) - 0.015;
            res = opUnionMat(res, vec2<f32>(d_top, MAT_GUNMETAL));
        } else if ((*rig).eff_tool == TOOL_PUMP) {
            let body_r = APERTURE_PUMP_BODY_R_FACTOR;
            var d_bell = sdCappedConeY(q, 0.02, 0.28, body_r + 0.03, 0.36) - 0.020;
            let d_rim  = sdTorusY(q, 0.025, body_r + 0.035, 0.028);
            d_bell = min(d_bell, d_rim);
            let d_cav  = max(sdCappedConeY(q, -0.05, 0.20, 0.44, 0.30), -q.y - 0.04);
            d_bell = max(d_bell, -d_cav);
            res = opUnionMat(res, vec2<f32>(d_bell, MAT_GUNMETAL));

            let d_throat = sdCappedConeY(q, 0.12, 0.24, 0.38, 0.32);
            res = opUnionMat(res, vec2<f32>(d_throat, MAT_THROAT));
            if (q.y > 0.03 && q.y < 0.18 && r_xz < 0.42) {
                let a_fan = atan2(q.z, q.x) + (*rig).sim_t * select(3.5, 15.0, (*rig).is_active);
                let blade = abs(sin(a_fan * 2.0)) * r_xz - 0.045;
                let d_hub = length(q - vec3<f32>(0.0, 0.11, 0.0)) - 0.095;
                let d_imp = min(d_hub, max(max(blade, abs(q.y - 0.105) - 0.022), r_xz - 0.37));
                res = opUnionMat(res, vec2<f32>(d_imp, MAT_IMPELLER));
            }

            let d_led_ring = sdTorusY(q, 0.30, body_r - 0.075, 0.036);
            res = opUnionMat(res, vec2<f32>(d_led_ring, MAT_LED));

            let d_body = sdCappedConeY(q, 0.34, body_len - 0.05, body_r - 0.048, body_r - 0.060) - 0.048;
            let on_side = (abs(q.x) > (body_r - 0.11) && abs(q.z) < 0.19);
            let in_slot = on_side && (abs(q.y - 0.44) < 0.016 || abs(q.y - 0.50) < 0.016 ||
                                      abs(q.y - 0.70) < 0.016 || abs(q.y - 0.76) < 0.016);
            res = opUnionMat(res, vec2<f32>(d_body, select(MAT_CERAMIC, MAT_THROAT, in_slot)));

            let d_band = sdCappedConeY(q, 0.56, 0.64, body_r - 0.004, body_r - 0.004) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_band, MAT_GUNMETAL));

            let eye_p = q - vec3<f32>(0.0, 0.74, body_r - 0.035);
            let d_bezel = max(length(eye_p.xy) - 0.100, abs(eye_p.z) - 0.048) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_bezel, MAT_GUNMETAL));
            let d_eye = length(q - vec3<f32>(0.0, 0.74, body_r + 0.008)) - 0.058;
            res = opUnionMat(res, vec2<f32>(d_eye, MAT_LED));

            let d_top = sdCappedConeY(q, body_len - 0.05, body_len + 0.05, 0.25, 0.18) - 0.015;
            res = opUnionMat(res, vec2<f32>(d_top, MAT_GUNMETAL));
        } else {
            // TOOL_AIR_VAC
            let body_r = APERTURE_PUMP_BODY_R_FACTOR;
            var d_hood = sdCappedConeY(q, 0.015, 0.29, body_r + 0.04, 0.37) - 0.020;
            let d_rim  = sdTorusY(q, 0.022, body_r + 0.042, 0.030);
            d_hood = min(d_hood, d_rim);
            let d_cav  = max(sdCappedConeY(q, -0.05, 0.21, 0.45, 0.31), -q.y - 0.04);
            d_hood = max(d_hood, -d_cav);
            let hood_ang = atan2(q.z, q.x);
            let in_slat = (q.y > 0.07 && q.y < 0.23 && r_xz > 0.36 && abs(sin(hood_ang * 6.0)) < 0.22);
            res = opUnionMat(res, vec2<f32>(d_hood, select(MAT_GUNMETAL, MAT_THROAT, in_slat)));

            let d_throat = sdCappedConeY(q, 0.14, 0.25, 0.39, 0.32);
            res = opUnionMat(res, vec2<f32>(d_throat, MAT_THROAT));
            if (q.y > 0.04 && q.y < 0.19 && r_xz < 0.43) {
                let a_turb = atan2(q.z, q.x) - (*rig).sim_t * select(4.5, 20.0, (*rig).is_active);
                let blade  = abs(sin(a_turb * 3.0)) * r_xz - 0.036;
                let d_hub  = length(q - vec3<f32>(0.0, 0.115, 0.0)) - 0.088;
                let d_turb = min(d_hub, max(max(blade, abs(q.y - 0.11) - 0.020), r_xz - 0.39));
                res = opUnionMat(res, vec2<f32>(d_turb, MAT_IMPELLER));
            }

            let d_led_main = sdTorusY(q, 0.305, body_r - 0.070, 0.038);
            let d_led_top  = sdTorusY(q, 0.815, body_r - 0.115, 0.020);
            res = opUnionMat(res, vec2<f32>(min(d_led_main, d_led_top), MAT_LED));

            let d_body = sdCappedConeY(q, 0.34, body_len - 0.05, body_r - 0.048, body_r - 0.062) - 0.048;
            let in_vseam = (abs(q.x) > (body_r - 0.105) && abs(q.z) < 0.022 && q.y > 0.53 && q.y < 0.67);
            res = opUnionMat(res, vec2<f32>(d_body, select(MAT_CERAMIC, MAT_THROAT, in_vseam)));

            let d_clamp1 = sdCappedConeY(q, 0.46, 0.51, body_r - 0.004, body_r - 0.004) - 0.012;
            let d_clamp2 = sdCappedConeY(q, 0.69, 0.74, body_r - 0.006, body_r - 0.006) - 0.012;
            res = opUnionMat(res, vec2<f32>(min(d_clamp1, d_clamp2), MAT_GUNMETAL));

            let eye_p = q - vec3<f32>(0.0, 0.60, body_r - 0.025);
            let d_bezel = max(length(eye_p.xy) - 0.102, abs(eye_p.z) - 0.048) - 0.012;
            res = opUnionMat(res, vec2<f32>(d_bezel, MAT_GUNMETAL));
            let d_eye = length(q - vec3<f32>(0.0, 0.60, body_r + 0.016)) - 0.060;
            res = opUnionMat(res, vec2<f32>(d_eye, MAT_LED));

            let d_top = sdCappedConeY(q, body_len - 0.05, body_len + 0.05, 0.25, 0.18) - 0.015;
            res = opUnionMat(res, vec2<f32>(d_top, MAT_GUNMETAL));
        }

        res.x *= (*rig).sc;
    }

    // 2. Elastic Mobile Corrugated Hose (1:1 shared 8-segment cubic Bezier)
    var min_seg: f32  = 1.0e5;
    var best_arc: f32 = 0.0;
    var best_u: f32   = 0.0;
    for (var i: i32 = 0; i < 8; i = i + 1) {
        let sh = sdSegmentDistH(p, (*rig).pts[i], (*rig).pts[i + 1]);
        if (sh.x < min_seg) {
            min_seg  = sh.x;
            best_arc = mix((*rig).arc[i], (*rig).arc[i + 1], sh.y);
            best_u   = (f32(i) + sh.y) * 0.125;
        }
    }
    let wave_env   = smoothstep(0.0, 0.22, best_u) * (1.0 - smoothstep(0.65, 1.0, best_u));
    let pulse_dir  = select(-1.0, 1.0, (*rig).eff_tool == TOOL_HOSE || (*rig).eff_tool == TOOL_AIRJET);
    let flow_bulge = select(
        0.0,
        0.007 * (*rig).sc * sin(best_arc * 5.2 + pulse_dir * (*rig).sim_t * 14.0) * wave_env,
        (*rig).is_active
    );
    let hose_r = (APERTURE_HOSE_TUBE_R_FACTOR * (*rig).sc)
               + (0.013 * (*rig).sc) * sin(best_arc * (*rig).rib_freq)
               + flow_bulge;
    let d_hose = (min_seg - hose_r) * 0.78;
    res = opUnionMat(res, vec2<f32>(d_hose, MAT_HOSE));

    // 3. Fixed Central Aperture Ceiling Anchor Coupler + Straight Vertical Riser
    let ap = p - (*rig).anchor;
    if (length(ap) < 0.70 * (*rig).sc + 0.35) {
        let d_hub  = sdCappedConeY(ap, -0.10 * (*rig).sc, 0.16 * (*rig).sc, 0.26 * (*rig).sc, 0.32 * (*rig).sc) - 0.016;
        let d_ring = sdTorusY(ap, -0.02 * (*rig).sc, 0.27 * (*rig).sc, 0.022 * (*rig).sc);
        res = opUnionMat(res, vec2<f32>(d_hub, MAT_GUNMETAL));
        res = opUnionMat(res, vec2<f32>(d_ring, MAT_CERAMIC));
    }
    let dy_riser  = max((*rig).anchor.y - p.y, 0.0);
    let riser_r   = (APERTURE_HOSE_TUBE_R_FACTOR + 0.020) * (*rig).sc;
    let rad_riser = length(ap.xz) - riser_r;
    let d_riser   = select(rad_riser, length(vec2<f32>(max(rad_riser, 0.0), dy_riser)), dy_riser > 0.0);
    res = opUnionMat(res, vec2<f32>(d_riser, MAT_GUNMETAL));

    return res;
}

fn calcApertureNormal(p: vec3<f32>, rig: ptr<function, ApertureRig>) -> vec3<f32> {
    let e: f32 = 0.0035;
    let k = vec2<f32>(1.0, -1.0);
    return normalize(
        k.xyy * evalApertureSDF(p + k.xyy * e, rig).x +
        k.yyx * evalApertureSDF(p + k.yyx * e, rig).x +
        k.yxy * evalApertureSDF(p + k.yxy * e, rig).x +
        k.xxx * evalApertureSDF(p + k.xxx * e, rig).x
    );
}

fn shadeApertureDevice(base_col: vec3<f32>, ro: vec3<f32>, rd: vec3<f32>, t_fluid: f32, eff_tool: u32, is_active: bool) -> vec3<f32> {
    var rig: ApertureRig;
    rig.c_pos     = ren.tool_pos_radius.xyz;
    rig.sc        = clamp(ren.tool_pos_radius.w, TOOL_RADIUS_MIN, TOOL_RADIUS_MAX);
    rig.eff_tool  = eff_tool;
    rig.is_active = is_active;
    rig.sim_t     = ren.domain_max.w;
    rig.ax_u      = apertureUpAxis(eff_tool, ren.tool_vel_strength.xyz);

    // Orient cute front LED eye toward camera
    let to_cam = ro - rig.c_pos;
    let fwd = to_cam - rig.ax_u * dot(to_cam, rig.ax_u);
    let flen = length(fwd);
    if (flen > 1.0e-4) {
        rig.ax_f = fwd / flen;
    } else if (abs(rig.ax_u.z) < 0.9) {
        rig.ax_f = normalize(vec3<f32>(0.0, 0.0, 1.0) - rig.ax_u * rig.ax_u.z);
    } else {
        rig.ax_f = vec3<f32>(1.0, 0.0, 0.0);
    }
    rig.ax_r = normalize(cross(rig.ax_u, rig.ax_f));
    rig.ax_f = cross(rig.ax_r, rig.ax_u);

    let neck = rig.c_pos + rig.ax_u * (APERTURE_BODY_LEN_FACTOR * rig.sc);
    rig.anchor = select(vec3<f32>(3.0, DOMAIN_MAX.y + 2.2, 2.0), ren.hose_anchor.xyz, ren.hose_anchor.y > 1.0);
    let stretch = clamp(select(1.0, ren.hose_anchor.w, ren.hose_anchor.w > 0.05), 0.55, 1.90);
    rig.rib_freq = 40.0 / mix(1.0, stretch, 0.72);

    let ctrl1 = select(mix(neck, rig.anchor, 0.33) - vec3<f32>(0.0, 0.55, 0.0), ren.hose_ctrl.xyz, ren.hose_anchor.y > 1.0);
    let ctrl2 = select(mix(neck, rig.anchor, 0.67) - vec3<f32>(0.0, 0.45, 0.0), ren.hose_ctrl2.xyz, ren.hose_anchor.y > 1.0);

    let bez = apertureHoseBezierControls(neck, rig.ax_u, ctrl1, ctrl2, rig.anchor);
    let B0 = bez.b0;
    let B1 = bez.b1;
    let B2 = bez.b2;
    let B3 = bez.b3;

    let chord = B3 - B0;
    let clen = max(length(chord), 0.25);
    let cdir = chord / clen;
    let w_ref = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 0.0, 1.0), abs(cdir.z) < 0.9);
    let w_u = normalize(cross(cdir, w_ref));
    let w_v = cross(cdir, w_u);

    let head_mid = rig.c_pos + rig.ax_u * (0.48 * rig.sc);
    var bmin = head_mid - vec3<f32>(0.78 * rig.sc);
    var bmax = head_mid + vec3<f32>(0.78 * rig.sc);
    let pad_r = (APERTURE_HOSE_TUBE_R_FACTOR + 0.09) * rig.sc;

    rig.pts[0] = B0;
    rig.arc[0] = 0.0;
    bmin = min(bmin, B0 - vec3<f32>(pad_r));
    bmax = max(bmax, B0 + vec3<f32>(pad_r));

    for (var i: i32 = 1; i <= 8; i = i + 1) {
        let u = f32(i) * 0.125;
        var bp = evalApertureHosePoint(u, B0, B1, B2, B3);
        if (is_active) {
            let env = smoothstep(0.0, 0.25, u) * (1.0 - smoothstep(0.65, 1.0, u));
            let amp = 0.006 * rig.sc * env;
            let ph1 = u * clen * 4.6 - rig.sim_t * 11.5;
            let ph2 = u * clen * 3.4 - rig.sim_t * 8.8 + 1.4;
            bp += (w_u * sin(ph1) + w_v * cos(ph2)) * amp;
        }
        rig.pts[i] = bp;
        rig.arc[i] = rig.arc[i - 1] + length(bp - rig.pts[i - 1]);
        bmin = min(bmin, bp - vec3<f32>(pad_r));
        bmax = max(bmax, bp + vec3<f32>(pad_r));
    }
    rig.total_len = max(rig.arc[8], 0.2);

    // Guarantee deep sag & wall-draping arch at both hose_ctrl & hose_ctrl2 never clip AABB
    bmin = min(bmin, vec3<f32>(ctrl1.x - (pad_r + 0.15), ctrl1.y - 0.35, ctrl1.z - (pad_r + 0.15)));
    bmax = max(bmax, ctrl1 + vec3<f32>(pad_r + 0.15));
    bmin = min(bmin, vec3<f32>(ctrl2.x - (pad_r + 0.15), ctrl2.y - 0.35, ctrl2.z - (pad_r + 0.15)));
    bmax = max(bmax, ctrl2 + vec3<f32>(pad_r + 0.15));

    let y_top = max(rig.anchor.y + 8.0, ren.cam_pos.y + 8.0);
    let hub_pad = 0.42 * rig.sc;
    bmin = min(bmin, vec3<f32>(rig.anchor.x - hub_pad, rig.anchor.y - 0.15 * rig.sc, rig.anchor.z - hub_pad));
    bmax = max(bmax, vec3<f32>(rig.anchor.x + hub_pad, y_top,                        rig.anchor.z + hub_pad));

    let bt = intersectBox(ro, rd, bmin, bmax);
    if (bt.y <= max(bt.x, 0.0)) { return base_col; }

    var t = max(bt.x, 0.02);
    let t_max = bt.y;
    var hit = false;
    var mat_id: f32 = 0.0;

    let max_sdf_steps: i32 = select(64, 40, MOBILE_FAST_SPEC != 0u);
    for (var i: i32 = 0; i < max_sdf_steps; i = i + 1) {
        if (t > t_max) { break; }
        let h = evalApertureSDF(ro + rd * t, &rig);
        if (h.x < 0.0022) {
            hit = true;
            mat_id = h.y;
            break;
        }
        t += max(h.x, 0.003);
    }

    if (!hit) { return base_col; }

    let hp = ro + rd * t;
    let N  = calcApertureNormal(hp, &rig);
    let V  = -rd;
    let R  = reflect(rd, N);

    var ao = clamp(0.50 + 0.50 * (evalApertureSDF(hp + N * (0.045 * rig.sc), &rig).x / (0.045 * rig.sc)), 0.35, 1.0);
    if (MOBILE_FAST_SPEC == 0u) {
        ao *= clamp(0.60 + 0.40 * (evalApertureSDF(hp + N * (0.12 * rig.sc), &rig).x / (0.12 * rig.sc)), 0.55, 1.0);
    }

    let ndl  = max(dot(N, SUN_DIR), 0.0);
    let ndr  = max(dot(N, RIM_DIR), 0.0);
    let hemi = 0.5 + 0.5 * N.y;
    let fres = pow4(1.0 - clamp(dot(N, V), 0.0, 1.0));
    let H_sun = normalize(SUN_DIR + V);
    let env_r = sampleStudioSky(R);

    var led_c: vec3<f32>;
    if (eff_tool == TOOL_HOSE) {
        led_c = vec3<f32>(1.00, 0.46, 0.05);
    } else if (eff_tool == TOOL_AIRJET) {
        led_c = vec3<f32>(1.00, 0.67, 0.12);
    } else if (eff_tool == TOOL_PUMP) {
        led_c = vec3<f32>(0.08, 0.68, 1.00);
    } else {
        led_c = mix(vec3<f32>(0.55, 0.40, 1.00), vec3<f32>(0.22, 0.91, 1.00), 0.38 + 0.32 * sin(rig.sim_t * 5.0 + hp.y * 4.0));
    }

    let ndh = max(dot(N, H_sun), 0.0);
    var surf = vec3<f32>(0.0);
    if (mat_id < 1.5) {
        let albedo = vec3<f32>(0.84, 0.88, 0.93);
        let spec = pow96(ndh) * 1.45 + pow18(ndh) * 0.22;
        surf = albedo * (0.28 + 0.32 * hemi + 0.82 * ndl) * ao
             + RIM_COL * ndr * 0.32 * ao
             + env_r * (0.08 + 0.42 * fres) * ao
             + SUN_COL * spec;
    } else if (mat_id < 2.5) {
        let albedo = vec3<f32>(0.11, 0.135, 0.175);
        let spec = pow48(ndh) * 1.15;
        surf = albedo * (0.30 + 0.25 * hemi + 0.85 * ndl) * ao
             + env_r * (0.14 + 0.38 * fres) * ao
             + vec3<f32>(0.70, 0.78, 0.88) * spec;
    } else if (mat_id < 3.5) {
        surf = vec3<f32>(0.015, 0.020, 0.028) * (0.5 + 0.5 * ndl) + led_c * 0.06;
    } else if (mat_id < 4.5) {
        let pulse = select(0.85, 1.30 + 0.22 * sin(rig.sim_t * 9.0), is_active);
        surf = mix(led_c, vec3<f32>(1.0, 0.96, 0.90), 0.22 + 0.28 * (1.0 - fres)) * (1.45 * pulse);
    } else if (mat_id < 5.5) {
        let albedo = vec3<f32>(0.052, 0.062, 0.078);
        let spec = pow18(ndh) * 0.28;
        surf = albedo * (0.32 + 0.30 * hemi + 0.88 * ndl) * ao
             + RIM_COL * ndr * 0.26 * ao
             + env_r * (0.04 + 0.16 * fres)
             + vec3<f32>(0.45, 0.52, 0.62) * spec;
    } else {
        let spec = pow64(ndh) * 1.4;
        surf = vec3<f32>(0.28, 0.34, 0.42) * (0.35 + 0.85 * ndl) + led_c * 0.25 + vec3<f32>(0.85, 0.92, 1.0) * spec;
    }

    if (mat_id < 3.5) {
        let led_y = select(select(select(0.305, 0.300, eff_tool == TOOL_PUMP), 0.255, eff_tool == TOOL_AIRJET), 0.245, eff_tool == TOOL_HOSE);
        let d_led = hp - (rig.c_pos + rig.ax_u * (rig.sc * led_y));
        let dist_led = length(d_led) / rig.sc;
        let bounce = exp(-dist_led * dist_led * 7.5) * select(0.12, 0.26, is_active);
        surf += led_c * bounce * ao;
    }

    if (hp.y > rig.anchor.y + 0.6) {
        let ceil_fade = exp(-(hp.y - (rig.anchor.y + 0.6)) * 0.42);
        surf = mix(sampleStudioSky(rd), surf, ceil_fade);
    }

    let preview_a = select(0.58, 1.0, is_active);

    if (t <= t_fluid + 0.015) {
        return mix(base_col, surf, preview_a);
    } else {
        let sub_d = max(t - t_fluid, 0.0);
        let water_tint = exp(-vec3<f32>(0.65, 0.20, 0.08) * sub_d);
        let sub_col = surf * water_tint * 0.78 + vec3<f32>(0.02, 0.14, 0.22) * (1.0 - water_tint);
        let sub_vis = mix(0.62, 0.34, clamp(sub_d * 0.85, 0.0, 1.0));
        return mix(base_col, sub_col, sub_vis * preview_a);
    }
}

// =============================================================================
// Interactive 3D Tool Cursor (Stir / Vortex / Blast + 4 Aperture Devices)
// =============================================================================
fn shadeToolCursor(base_col: vec3<f32>, ro: vec3<f32>, rd: vec3<f32>, t_fluid: f32) -> vec3<f32> {
    let mode      = ren.tool_params.x;
    let is_active = (ren.tool_params.y != 0u);
    let eff_mode  = effectiveToolMode(mode, ren.tool_params.z);
    if (isApertureHardwareTool(eff_mode)) {
        return shadeApertureDevice(base_col, ro, rd, t_fluid, eff_mode, is_active);
    }

    let c_pos  = ren.tool_pos_radius.xyz;
    let rad    = max(ren.tool_pos_radius.w, 0.12);
    let t_vel  = ren.tool_vel_strength.xyz;
    let invert = (ren.tool_params.z != 0u);
    let sim_t  = ren.domain_max.w;

    let accent = toolAccentColor(mode, invert);
    let state_gain = select(0.46, 1.0, is_active);
    var col = base_col;

    // 1. Ray-sphere intersection for translucent glowing brush reticle
    let oc = ro - c_pos;
    let b = dot(oc, rd);
    let c = dot(oc, oc) - rad * rad;
    let disc = b * b - c;

    if (disc > 0.0) {
        let sq = sqrt(disc);
        let t0 = -b - sq;
        let t1 = -b + sq;
        let t_hit = select(t1, t0, t0 > 0.02);
        if (t_hit > 0.02) {
            let hp = ro + rd * t_hit;
            let local = (hp - c_pos) / rad;
            var n = normalize(local);
            if (dot(n, rd) > 0.0) { n = -n; }

            let vis_depth = select(0.36, 1.0, t_hit <= t_fluid + 0.02);
            let fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.5);
            let ring_y = 1.0 - smoothstep(0.03, 0.085, abs(local.y));
            let ring_x = 1.0 - smoothstep(0.03, 0.085, abs(local.x));
            let ring_z = 1.0 - smoothstep(0.03, 0.085, abs(local.z));
            var rings = max(ring_y, max(ring_x, ring_z) * 0.48);

            if (mode == TOOL_VORTEX) {
                let ang = atan2(local.z, local.x);
                let dir_s = select(1.0, -1.0, invert);
                let spiral = 0.5 + 0.5 * sin(ang * 3.0 + local.y * 5.0 - dir_s * sim_t * 8.0);
                rings = max(rings, spiral * smoothstep(0.3, 0.9, 1.0 - abs(local.y)) * 0.65);
            } else if (mode == TOOL_BLAST) {
                let pulse = 0.5 + 0.5 * sin(sim_t * 10.0 - length(local.xz) * 8.0);
                rings = max(rings, pulse * 0.45);
            }

            let alpha = clamp((0.06 + 0.34 * fres + 0.44 * rings) * state_gain * vis_depth, 0.0, 0.85);
            let glow_col = mix(accent, vec3<f32>(1.0, 0.98, 0.94), 0.25 * rings + 0.18 * fres) * (1.15 + 0.35 * select(0.0, 1.0, is_active));
            col = mix(col, glow_col, alpha * 0.62) + glow_col * alpha * 0.42;
        }
    }

    // 2. Crisp center core dot + optional Stir drag-velocity arrow
    let oc_c = c_pos - ro;
    let t_c = max(dot(oc_c, rd), 0.0);
    let d_c = length(ro + rd * t_c - c_pos);
    let vis_c = select(0.45, 1.0, t_c <= t_fluid + 0.03);
    let core_glow = exp(-(d_c * d_c) / max(rad * rad * 0.035, 0.002));
    col += mix(accent, vec3<f32>(1.0), 0.55) * core_glow * 0.72 * state_gain * vis_c;

    if (mode == TOOL_STIR && is_active && length(t_vel) > 0.15) {
        let dir = normalize(t_vel);
        let arrow_len = clamp(length(t_vel) * 0.14, 0.30, 1.10);
        let p0 = c_pos;
        let p1 = c_pos + dir * arrow_len;
        let w = ro - p0;
        let a_dot = dot(rd, rd);
        let b_dot = dot(rd, dir);
        let c_dot = 1.0;
        let d_dot = dot(rd, w);
        let e_dot = dot(dir, w);
        let denom = max(a_dot * c_dot - b_dot * b_dot, 1.0e-5);
        let s_ray = max((b_dot * e_dot - c_dot * d_dot) / denom, 0.02);
        let t_seg = clamp((a_dot * e_dot - b_dot * d_dot) / denom, 0.0, arrow_len);
        let d_seg = length((ro + rd * s_ray) - (p0 + dir * t_seg));
        let u_seg = t_seg / max(arrow_len, 1.0e-4);
        let vis_a = select(0.45, 1.0, s_ray <= t_fluid + 0.04);
        let tip_r = select(rad * 0.065, rad * 0.26 * (1.0 - u_seg) / 0.30, u_seg > 0.70);
        let arrow_mask = 1.0 - smoothstep(tip_r * 0.55, tip_r + 0.015, d_seg);
        col = mix(col, mix(accent, vec3<f32>(1.0), 0.45) * 1.25, arrow_mask * 0.88 * state_gain * vis_a);
    }

    return col;
}

// =============================================================================
// Filmic ACES Tone Mapping & Exact sRGB Encoding
// =============================================================================
fn acesToneMap(x: vec3<f32>) -> vec3<f32> {
    let a: f32 = 2.51;
    let b: f32 = 0.03;
    let c: f32 = 2.43;
    let d: f32 = 0.59;
    let e: f32 = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn linearToSrgb(c: vec3<f32>) -> vec3<f32> {
    let c0 = max(c, vec3<f32>(0.0));
    if (MOBILE_FAST_SPEC != 0u) {
        // Exact 3-sqrt sRGB polynomial (<0.0005 error, sub-8-bit exact, zero pow()!)
        let s1 = sqrt(c0);
        let s2 = sqrt(s1);
        let s3 = sqrt(s2);
        return clamp(0.662002687 * s1 + 0.684122060 * s2 - 0.323583601 * s3 - 0.0225411470 * c0, vec3<f32>(0.0), vec3<f32>(1.0));
    }
    let lo = c0 * 12.92;
    let hi = 1.055 * pow(c0, vec3<f32>(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3<f32>(0.0031308), c0));
}

// =============================================================================
// Main Composite Fragment Pass
// =============================================================================
@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let vp = ren.viewport_viz.xy;
    let W = i32(vp.x + 0.5);
    let H = i32(vp.y + 0.5);
    let texel = 1.0 / max(vp, vec2<f32>(1.0));
    let viz_mode = VIZ_MODE_SPEC;
    let scenario_id = u32(ren.viewport_viz.w + 0.5);

    let ndc = in.v_uv * 2.0 - 1.0;
    let view_ray = normalize(vec3<f32>(ndc.x * ren.inv_proj[0][0], ndc.y * ren.inv_proj[1][1], -1.0));
    let ray_orig = ren.cam_pos.xyz;
    let ray_dir  = normalize((ren.inv_view * vec4<f32>(view_ray, 0.0)).xyz);

    let ref_depth = ren.depth_bounds.w;

    let box_t = intersectBox(ray_orig, ray_dir, DOMAIN_MIN, DOMAIN_MAX);
    let hit_box = (box_t.y > max(box_t.x, 0.0));

    var baf_t = vec2<f32>(1.0e9, -1.0e9);
    var hit_baffle = false;
    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        baf_t = intersectBox(ray_orig, ray_dir, DAM_BAFFLE_MIN, DAM_BAFFLE_MAX);
        hit_baffle = (baf_t.y > max(baf_t.x, 0.0)) && (baf_t.x > 0.0);
    }

    var noz: NozzleHit;
    noz.hit = false;
    noz.t = 1.0e9;
    noz.n = vec3<f32>(0.0, 1.0, 0.0);
    noz.is_inner_ring = false;
    if (scenario_id == SCENARIO_AIR_CANNON) {
        noz = intersectNozzle(ray_orig, ray_dir);
    }

    // 1. Sample smoothed fluid buffer via exact textureLoad ONLY inside tank bounds!
    let max_pix = vec2<i32>(max(W - 1, 0), max(H - 1, 0));
    let pix     = clamp(vec2<i32>(in.pos.xy), vec2<i32>(0), max_pix);
    var fluid_smooth = vec4<f32>(1.0e4, 0.0, 0.0, 0.0);
    if (hit_box) {
        fluid_smooth = textureLoad(tex_fluid_smooth, pix, 0);
    }
    var has_fluid = hit_box && isFluidDepth(fluid_smooth.r);
    var t_fluid: f32 = 1.0e5;
    var fluid_world_pos = vec3<f32>(0.0);
    var fluid_N_world   = vec3<f32>(0.0, 1.0, 0.0);
    var fluid_n_count: i32 = 4;

    var t_floor_fast: f32 = 1.0e5;
    if (ray_dir.y < -1.0e-4) {
        let tf = (-0.005 - ray_orig.y) / ray_dir.y;
        if (tf > 0.001 && tf < 120.0) { t_floor_fast = tf; }
    }

    if (has_fluid) {
        let lin_d = max(fluid_smooth.r + ref_depth, 0.05);
        let vpos = vec3<f32>(
            ndc.x * ren.inv_proj[0][0] * lin_d,
            ndc.y * ren.inv_proj[1][1] * lin_d,
            -lin_d
        );
        t_fluid = length(vpos);
        if (t_fluid < max(box_t.x - 0.04, 0.0) || t_fluid > box_t.y + 0.04) {
            has_fluid = false;
            t_fluid = 1.0e5;
        } else {
            fluid_world_pos = ray_orig + ray_dir * t_fluid;
            if (t_fluid < t_floor_fast + 0.05 || viz_mode == VIZ_AIR_VOLUME) {
                let ninfo = computeFluidNormalView(pix, max_pix, in.v_uv, texel, fluid_smooth.r, ref_depth, vpos, view_ray);
                fluid_N_world = normalize((ren.inv_view * vec4<f32>(ninfo.n_view, 0.0)).xyz);
                fluid_n_count = ninfo.n_fluid;
            }
        }
    }

    // 2. Trace background ONLY when visible (non-fluid, viz 2, thin spray, or 1px silhouette AA edge!)
    let fluid_visible = has_fluid && (t_fluid < t_floor_fast + 0.05);
    var fluid_thick = vec2<f32>(0.0);
    var need_bg = true;
    if (fluid_visible) {
        if (viz_mode == VIZ_COMBINED || viz_mode == VIZ_FLUID_ONLY) {
            fluid_thick = textureSampleLevel(tex_fluid_thick, lin_sampler, in.v_uv, 0.0).rg;
            need_bg = (fluid_thick.r < 0.15) || (fluid_n_count < 4);
        } else if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            need_bg = (fluid_n_count < 4);
        }
    }

    var color = vec3<f32>(0.0);
    if (need_bg) {
        color = traceBackground(ray_orig, ray_dir, viz_mode, false).rgb;
        if (hit_baffle && baf_t.x >= t_fluid && viz_mode != VIZ_AIR_VOLUME) {
            let baf = shadeBaffleWall(ray_orig, ray_dir, baf_t.x, DAM_BAFFLE_MIN, DAM_BAFFLE_MAX);
            color = mix(color, baf.rgb, baf.a);
        }
    }

    // 3. Shade fluid surface
    if (fluid_visible) {
        if (viz_mode == VIZ_COMBINED || viz_mode == VIZ_FLUID_ONLY) {
            color = shadeRealisticWater(
                fluid_world_pos, fluid_N_world, ray_dir,
                fluid_smooth, fluid_thick, color, viz_mode, fluid_n_count
            );
        } else if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            let raw_u = raster_vis[u32(pix.y * W + pix.x)];
            let fluid_raw = unpackRasterVis(raw_u, ren.depth_bounds);
            let has_raw = (raw_u != RASTER_EMPTY_U32);
            let attr = select(fluid_smooth, fluid_raw, has_raw);

            let speed_norm = clamp(attr.g / 7.5, 0.0, 1.0);
            let p_norm = clamp(attr.a / max(ren.render_params.x, 0.25), -1.0, 1.0);
            let p_albedo = particleEnergyColor(speed_norm, p_norm);

            let micro = select(0.0, clamp((fluid_smooth.r - fluid_raw.r) * 18.0, -0.22, 0.32), has_raw);
            let ndl = max(dot(fluid_N_world, SUN_DIR), 0.0);
            let H = normalize(SUN_DIR - ray_dir);
            let spec = pow80(max(dot(fluid_N_world, H), 0.0));
            let fres = pow4(1.0 - clamp(dot(fluid_N_world, -ray_dir), 0.0, 1.0));

            let p_shaded = p_albedo * (0.40 + 0.74 * ndl + micro * 0.35)
                         + SUN_COL * spec * 0.85
                         + vec3<f32>(0.32, 0.66, 0.98) * fres * 0.26;
            color = mix(color, p_shaded, silhouetteEdgeCov(fluid_n_count, 0.20));
        }
    }

    if (hit_baffle && (baf_t.x < t_fluid || viz_mode == VIZ_AIR_VOLUME)) {
        let baf = shadeBaffleWall(ray_orig, ray_dir, baf_t.x, DAM_BAFFLE_MIN, DAM_BAFFLE_MAX);
        color = mix(color, baf.rgb, baf.a);
    }

    if (noz.hit && (noz.t < t_fluid || viz_mode == VIZ_AIR_VOLUME)) {
        color = shadeNozzle(ray_orig + ray_dir * noz.t, noz.n, ray_dir, noz.is_inner_ring);
    }

    // 4. Composite half-res volumetric 3D air pressure + full-res 192x128x128 midplane slice (viz 2)
    if (hit_box && viz_mode != VIZ_FLUID_ONLY) {
        let air_ray = textureSampleLevel(tex_air_ray, lin_sampler, in.v_uv, 0.0);

        if (viz_mode == VIZ_COMBINED) {
            color = color * (1.0 - air_ray.a * 0.62) + air_ray.rgb;
        } else if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            color = color * (1.0 - air_ray.a * 0.48) + air_ray.rgb;
        } else if (viz_mode == VIZ_AIR_VOLUME) {
            let t_near = max(box_t.x, 0.0);
            let t_far  = box_t.y;
            let slice_z = mix(DOMAIN_MIN.z, DOMAIN_MAX.z, clamp(ren.render_params.w, 0.05, 0.95));
            var hit_slice = false;
            var t_slice: f32 = -1.0;
            if (abs(ray_dir.z) > 1.0e-5) {
                let ts = (slice_z - ray_orig.z) / ray_dir.z;
                if (ts > t_near && ts < t_far) {
                    let ps = ray_orig + ray_dir * ts;
                    if (ps.x >= DOMAIN_MIN.x && ps.x <= DOMAIN_MAX.x &&
                        ps.y >= DOMAIN_MIN.y && ps.y <= DOMAIN_MAX.y) {
                        hit_slice = true;
                        t_slice = ts;
                    }
                }
            }

            if (hit_slice) {
                color = color * (1.0 - air_ray.a * 0.30) + air_ray.rgb * 0.48;
                let slice_rgba = evaluatePressureSlice(ray_orig + ray_dir * t_slice, scenario_id);
                color = mix(color, slice_rgba.rgb, slice_rgba.a);
                color = color * (1.0 - air_ray.a * 0.28) + air_ray.rgb * 0.52;
            } else {
                color = color * (1.0 - air_ray.a * 0.58) + air_ray.rgb;
            }

            if (has_fluid) {
                let fres = pow(1.0 - clamp(dot(fluid_N_world, -ray_dir), 0.0, 1.0), 2.5);
                color += vec3<f32>(0.28, 0.80, 1.0) * (0.35 + 1.15 * fres) * (0.05 + 0.22 * fres);
            }
        }
    }

    // 5. Interactive 3D tool cursor & Space blast ring (dead-code-eliminated when HAS_TOOL_SPEC == 0u!)
    if (HAS_TOOL_SPEC != 0u) {
        if (ren.tool_params.y != 0u || ren.tool_params.w != 0u) {
            color = shadeToolCursor(color, ray_orig, ray_dir, t_fluid);
        }

        if (ren.blast_info.w > 0.01) {
            let oc = ren.blast_info.xyz - ray_orig;
            let t_proj = max(dot(oc, ray_dir), 0.0);
            let d_ray = length(ray_orig + ray_dir * t_proj - ren.blast_info.xyz);
            let ring = exp(-pow(d_ray - 0.35, 2.0) * 45.0) + 0.45 * exp(-d_ray * d_ray * 8.0);
            color += vec3<f32>(1.0, 0.45, 0.12) * ring * clamp(ren.blast_info.w, 0.0, 1.5) * 0.85;
        }
    }

    // 6. Front glass tank Fresnel sheen & pixel-footprint-AA architectural wireframe edges
    if (hit_box && box_t.x > 0.0) {
        let p_front = ray_orig + ray_dir * box_t.x;
        let n_front = boxNormal(p_front, DOMAIN_MIN, DOMAIN_MAX);
        let px_w = box_t.x / max(ren.cam_pos.w, 1.0);
        let fres = pow4(1.0 - clamp(dot(n_front, -ray_dir), 0.0, 1.0));
        let edge = boxEdgeMaskAA(p_front, DOMAIN_MIN, DOMAIN_MAX, 0.024, px_w);

        color += sampleStudioSky(reflect(ray_dir, n_front)) * fres * 0.18;
        color = mix(color, vec3<f32>(0.50, 0.78, 0.96), edge * 0.66);
    }

    // 7. Filmic ACES Tone Mapping + Exact sRGB + IGN Dither (HUD & Legend drawn by 2-quad hud_overlay.wgsl!)
    let mapped = acesToneMap(max(color, vec3<f32>(0.0)) * 1.14);
    var display_srgb = linearToSrgb(mapped);

    let dither = (ign(in.pos.xy + vec2<f32>(17.0, 31.0)) - 0.5) / 255.0;
    display_srgb = clamp(display_srgb + vec3<f32>(dither), vec3<f32>(0.0), vec3<f32>(1.0));

    var final_out = display_srgb;
    if (ren.render_params.z > 0.5) {
        final_out = pow(max(display_srgb, vec3<f32>(0.0)), vec3<f32>(2.2));
    }

    return vec4<f32>(final_out, 1.0);
}
