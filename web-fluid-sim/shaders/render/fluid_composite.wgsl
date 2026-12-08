// =============================================================================
// Fullscreen Fluid + Volumetric Air Pressure + Aperture Hardware Composite
// WebGPU Core WGSL (Zero extensions, strict uniformity-safe textureSampleLevel)
// Includes v11.7 strict inside-tank caustics & crisp textureLoad silhouettes!
// =============================================================================

override VIZ_MODE_SPEC: u32 = 0u;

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
    // WebGPU NDC (+Y up): top-left (-1, 1) -> uv(0, 0), bottom-right (1, -1) -> uv(1, 1)
    var pts = array<vec2<f32>, 3>(
        vec2<f32>(-1.0,  1.0),
        vec2<f32>( 3.0,  1.0),
        vec2<f32>(-1.0, -3.0)
    );
    let p = pts[vid];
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

fn boxEdgeMask(p: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>, width: f32) -> f32 {
    let d = min(abs(p - bmin), abs(p - bmax));
    let e = min(min(max(d.x, d.y), max(d.y, d.z)), max(d.x, d.z));
    return 1.0 - smoothstep(width * 0.45, width, e);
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
    col += SUN_COL * (pow(sun_amt, 18.0) * 0.14 + pow(sun_amt, 220.0) * 2.5);
    let rim_amt = max(dot(rd, RIM_DIR), 0.0);
    col += RIM_COL * pow(rim_amt, 10.0) * 0.20;
    return col;
}

fn shadeFloor(p: vec3<f32>, rd: vec3<f32>, viz_mode: u32) -> vec3<f32> {
    let dist = length(p.xz - vec2<f32>(3.0, 2.0));
    var base = mix(vec3<f32>(0.011, 0.016, 0.026), vec3<f32>(0.005, 0.008, 0.014), smoothstep(2.5, 16.0, dist));

    let ray_len = length(p - ren.cam_pos.xyz);
    let fw = clamp(ray_len * 0.0030 + 0.008, 0.008, 0.16);
    let g_maj = abs(fract(p.xz - 0.5) - 0.5);
    let maj_line = 1.0 - smoothstep(fw * 0.4, fw * 1.4, min(g_maj.x, g_maj.y));
    let g_min = abs(fract(p.xz * 4.0 - 0.5) - 0.5);
    let fw_min = clamp(fw * 4.0, 0.025, 0.35);
    let min_line = (1.0 - smoothstep(fw_min * 0.35, fw_min * 1.2, min(g_min.x, g_min.y))) *
                   (1.0 - smoothstep(0.18, 0.34, fw_min));
    let grid_fade = exp(-dist * 0.105);
    base += vec3<f32>(0.016, 0.032, 0.056) * min_line * 0.30 * grid_fade;
    base += vec3<f32>(0.034, 0.068, 0.112) * maj_line * 0.58 * grid_fade;

    if (p.x >= -1.2 && p.x <= 7.2 && p.z >= -1.2 && p.z <= 5.2) {
        // Strict interior tank footprint mask (v11.7): zero outside cyan caustic/air bleed!
        let edge_d      = min(p.xz - DOMAIN_MIN.xz, DOMAIN_MAX.xz - p.xz);
        let inside_tank = smoothstep(0.005, 0.045, min(edge_d.x, edge_d.y));
        var fluid_occ: f32 = 0.0;
        var caust_acc: f32 = 0.0;
        for (var i: i32 = 1; i <= 4; i = i + 1) {
            let sp = p + SUN_DIR * (f32(i) * 0.52);
            if (all(sp >= DOMAIN_MIN) && all(sp <= DOMAIN_MAX)) {
                let uvw = (sp - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN);
                let phi = textureSampleLevel(tex_aux_vol, lin_sampler, uvw, 0.0).r;
                fluid_occ += phi * 0.36;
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
            let n_c = max(noise3(vec3<f32>(p.xz * 4.5, ren.domain_max.w * 1.4)), 0.0);
            let caust = clamp(caust_acc * 0.65, 0.0, 1.0) * pow(n_c, 1.5);
            base += vec3<f32>(0.05, 0.38, 0.56) * caust * 0.90 * inside_tank;
        }

        if (inside_tank > 0.0 && viz_mode != VIZ_FLUID_ONLY) {
            let uvw_low = clamp((vec3<f32>(p.x, 0.35, p.z) - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN), vec3<f32>(0.0), vec3<f32>(1.0));
            let dp_low = textureSampleLevel(tex_air_vol, lin_sampler, uvw_low, 0.0).r / max(ren.render_params.x, 0.25);
            base += airPressureColor(dp_low) * smoothstep(0.10, 0.85, abs(dp_low)) * 0.075 * inside_tank;
        }
    }

    let R = reflect(rd, vec3<f32>(0.0, 1.0, 0.0));
    let fres = 0.025 + 0.18 * pow(1.0 - clamp(-rd.y, 0.0, 1.0), 4.0);
    base += sampleStudioSky(R) * fres * 0.32;

    let fog = 1.0 - exp(-dist * 0.048);
    return mix(base, sampleStudioSky(vec3<f32>(rd.x, max(rd.y, 0.0), rd.z)), clamp(fog * 0.85, 0.0, 0.92));
}

fn traceBackground(ro: vec3<f32>, rd: vec3<f32>, viz_mode: u32) -> vec4<f32> {
    var col = sampleStudioSky(rd);
    var t_bg: f32 = 1.0e5;

    if (rd.y < -1.0e-4) {
        let tf = (-0.005 - ro.y) / rd.y;
        if (tf > 0.001 && tf < 120.0) {
            t_bg = tf;
            col = shadeFloor(ro + rd * tf, rd, viz_mode);
        }
    }

    let box_t = intersectBox(ro, rd, DOMAIN_MIN, DOMAIN_MAX);
    if (box_t.y > max(box_t.x, 0.0) && box_t.y < t_bg) {
        let p_back = ro + rd * box_t.y;
        let n_back = boxNormal(p_back, DOMAIN_MIN, DOMAIN_MAX);
        let wall_uv = select(select(p_back.xy, p_back.xz, abs(n_back.y) > 0.5), p_back.zy, abs(n_back.x) > 0.5);
        let g = abs(fract(wall_uv * 2.0 - 0.5) - 0.5);
        let line = 1.0 - smoothstep(0.010, 0.028, min(g.x, g.y));
        let edge = boxEdgeMask(p_back, DOMAIN_MIN, DOMAIN_MAX, 0.026);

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

fn computeFluidNormalView(
    pix: vec2<i32>, max_pix: vec2<i32>, uv: vec2<f32>, texel: vec2<f32>,
    center_rel_d: f32, ref_depth: f32, center_vpos: vec3<f32>, view_ray: vec3<f32>
) -> vec3<f32> {
    let d_l = textureLoad(tex_fluid_smooth, clamp(pix - vec2<i32>(1, 0), vec2<i32>(0), max_pix), 0).r;
    let d_r = textureLoad(tex_fluid_smooth, clamp(pix + vec2<i32>(1, 0), vec2<i32>(0), max_pix), 0).r;
    let d_u = textureLoad(tex_fluid_smooth, clamp(pix - vec2<i32>(0, 1), vec2<i32>(0), max_pix), 0).r;
    let d_d = textureLoad(tex_fluid_smooth, clamp(pix + vec2<i32>(0, 1), vec2<i32>(0), max_pix), 0).r;

    let max_jump: f32 = 0.20;
    let use_r = isFluidDepth(d_r) && abs(d_r - center_rel_d) < max_jump;
    let use_l = isFluidDepth(d_l) && abs(d_l - center_rel_d) < max_jump;
    let use_d = isFluidDepth(d_d) && abs(d_d - center_rel_d) < max_jump;
    let use_u = isFluidDepth(d_u) && abs(d_u - center_rel_d) < max_jump;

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
        return normalize(-view_ray + vec3<f32>(0.0, 0.24, 0.0));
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
        return normalize(-view_ray + vec3<f32>(0.0, 0.24, 0.0));
    }

    var n = cross(dpy, dpx);
    let nlen = length(n);
    if (nlen < 1.0e-7) { return normalize(-view_ray); }
    n /= nlen;
    if (n.z < 0.0) { n = -n; }
    return n;
}

fn shadeRealisticWater(
    world_pos: vec3<f32>, N_world: vec3<f32>, ray_dir: vec3<f32>,
    fluid_smooth: vec4<f32>, thick_sample: vec2<f32>, bg_direct: vec3<f32>,
    viz_mode: u32
) -> vec3<f32> {
    let speed     = fluid_smooth.g;
    let foam_sim  = clamp(fluid_smooth.b, 0.0, 1.0);
    let raw_thick = max(thick_sample.r, 0.0);
    let thickness = max(raw_thick * 1.10, 0.03);
    let spray     = thick_sample.g;

    let sigma_a = vec3<f32>(0.62, 0.165, 0.052);
    let transmittance = exp(-sigma_a * thickness);

    var refr_dir = refract(ray_dir, N_world, 1.0 / 1.333);
    if (length(refr_dir) < 0.01) { refr_dir = ray_dir; }
    let bg_refr = traceBackground(world_pos + refr_dir * 0.04, normalize(refr_dir), viz_mode).rgb;

    let deep_scatter = vec3<f32>(0.008, 0.062, 0.155);
    let thin_scatter = vec3<f32>(0.045, 0.440, 0.620);
    let thin_factor = exp(-thickness * 0.54);
    let scatter_col = mix(deep_scatter, thin_scatter, thin_factor);

    let ndl = max(dot(N_world, SUN_DIR), 0.0);
    let sss_back  = pow(clamp(dot(ray_dir, SUN_DIR), 0.0, 1.0), 3.0) * exp(-thickness * 0.65);
    let sss_crest = (0.32 + 0.68 * ndl) * thin_factor;
    let sss = vec3<f32>(0.06, 0.54, 0.70) * (sss_back * 0.55 + sss_crest * 0.28);

    let body = bg_refr * transmittance * 0.88 + scatter_col * (1.0 - transmittance * 0.82) + sss;

    let cos_theta = clamp(dot(N_world, -ray_dir), 0.0, 1.0);
    let fresnel = 0.022 + 0.978 * pow(1.0 - cos_theta, 5.0);
    let R = reflect(ray_dir, N_world);
    let env_refl = sampleStudioSky(R);

    let H_sun = normalize(SUN_DIR - ray_dir);
    let spec_sun = pow(max(dot(N_world, H_sun), 0.0), 240.0) * 3.6 +
                   pow(max(dot(N_world, H_sun), 0.0), 30.0)  * 0.18;
    let H_rim = normalize(RIM_DIR - ray_dir);
    let spec_rim = pow(max(dot(N_world, H_rim), 0.0), 48.0) * 0.58;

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
    let droplet_alpha = clamp(0.42 + 0.58 * smoothstep(0.015, 0.14, raw_thick) + fresnel * 0.35, 0.0, 1.0);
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

    let fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
    let edge = boxEdgeMask(p, bmin, bmax, 0.035);
    let bottom_lip = 1.0 - smoothstep(0.01, 0.045, abs(p.y - bmin.y));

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
    let spec = pow(max(dot(n, H), 0.0), 64.0);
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

    for (var i: i32 = 0; i < 64; i = i + 1) {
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
    ao *= clamp(0.60 + 0.40 * (evalApertureSDF(hp + N * (0.12 * rig.sc), &rig).x / (0.12 * rig.sc)), 0.55, 1.0);

    let ndl  = max(dot(N, SUN_DIR), 0.0);
    let ndr  = max(dot(N, RIM_DIR), 0.0);
    let hemi = 0.5 + 0.5 * N.y;
    let fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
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

    var surf = vec3<f32>(0.0);
    if (mat_id < 1.5) {
        let albedo = vec3<f32>(0.84, 0.88, 0.93);
        let spec = pow(max(dot(N, H_sun), 0.0), 96.0) * 1.45 + pow(max(dot(N, H_sun), 0.0), 18.0) * 0.22;
        surf = albedo * (0.28 + 0.32 * hemi + 0.82 * ndl) * ao
             + RIM_COL * ndr * 0.32 * ao
             + env_r * (0.08 + 0.42 * fres) * ao
             + SUN_COL * spec;
    } else if (mat_id < 2.5) {
        let albedo = vec3<f32>(0.11, 0.135, 0.175);
        let spec = pow(max(dot(N, H_sun), 0.0), 48.0) * 1.15;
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
        let spec = pow(max(dot(N, H_sun), 0.0), 18.0) * 0.28;
        surf = albedo * (0.32 + 0.30 * hemi + 0.88 * ndl) * ao
             + RIM_COL * ndr * 0.26 * ao
             + env_r * (0.04 + 0.16 * fres)
             + vec3<f32>(0.45, 0.52, 0.62) * spec;
    } else {
        let spec = pow(max(dot(N, H_sun), 0.0), 64.0) * 1.4;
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
// Compact 3x5 Shader Bitmap Font, Air Pressure Legend & Interactive HUD
// (100% Pure WebGPU Shader UI — pixel-identical 1:1 port of desktop FluidSim.app!)
// =============================================================================
fn sampleGlyph(ch: i32, cx: i32, cy: i32) -> bool {
    if (cx < 0 || cx >= 3 || cy < 0 || cy >= 5) { return false; }
    var bits: u32 = 0u;
    if      (ch == 65) { bits = (2u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // A
    else if (ch == 66) { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 6u; } // B
    else if (ch == 67) { bits = (3u << 12u) | (4u << 9u) | (4u << 6u) | (4u << 3u) | 3u; } // C
    else if (ch == 68) { bits = (6u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 6u; } // D
    else if (ch == 69) { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (4u << 3u) | 7u; } // E
    else if (ch == 70) { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (4u << 3u) | 4u; } // F
    else if (ch == 71) { bits = (3u << 12u) | (4u << 9u) | (5u << 6u) | (5u << 3u) | 3u; } // G
    else if (ch == 72) { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // H
    else if (ch == 73) { bits = (7u << 12u) | (2u << 9u) | (2u << 6u) | (2u << 3u) | 7u; } // I
    else if (ch == 74) { bits = (1u << 12u) | (1u << 9u) | (1u << 6u) | (5u << 3u) | 2u; } // J
    else if (ch == 75) { bits = (5u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 5u; } // K
    else if (ch == 76) { bits = (4u << 12u) | (4u << 9u) | (4u << 6u) | (4u << 3u) | 7u; } // L
    else if (ch == 77) { bits = (5u << 12u) | (7u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // M
    else if (ch == 78) { bits = (6u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 5u; } // N
    else if (ch == 79) { bits = (2u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 2u; } // O
    else if (ch == 80) { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (4u << 3u) | 4u; } // P
    else if (ch == 82) { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 5u; } // R
    else if (ch == 83) { bits = (3u << 12u) | (4u << 9u) | (2u << 6u) | (1u << 3u) | 6u; } // S
    else if (ch == 84) { bits = (7u << 12u) | (2u << 9u) | (2u << 6u) | (2u << 3u) | 2u; } // T
    else if (ch == 85) { bits = (5u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 7u; } // U
    else if (ch == 86) { bits = (5u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 2u; } // V
    else if (ch == 87) { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (7u << 3u) | 5u; } // W
    else if (ch == 88) { bits = (5u << 12u) | (5u << 9u) | (2u << 6u) | (5u << 3u) | 5u; } // X
    else if (ch == 48) { bits = (7u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 7u; } // 0
    else if (ch == 49) { bits = (2u << 12u) | (6u << 9u) | (2u << 6u) | (2u << 3u) | 7u; } // 1
    else if (ch == 50) { bits = (6u << 12u) | (1u << 9u) | (2u << 6u) | (4u << 3u) | 7u; } // 2
    else if (ch == 51) { bits = (6u << 12u) | (1u << 9u) | (2u << 6u) | (1u << 3u) | 6u; } // 3
    else if (ch == 52) { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (1u << 3u) | 1u; } // 4
    else if (ch == 53) { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (1u << 3u) | 6u; } // 5
    else if (ch == 54) { bits = (3u << 12u) | (4u << 9u) | (7u << 6u) | (5u << 3u) | 7u; } // 6
    else if (ch == 55) { bits = (7u << 12u) | (1u << 9u) | (2u << 6u) | (2u << 3u) | 2u; } // 7
    else if (ch == 56) { bits = (7u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 7u; } // 8
    else if (ch == 57) { bits = (7u << 12u) | (5u << 9u) | (7u << 6u) | (1u << 3u) | 6u; } // 9
    else if (ch == 45) { bits = (0u << 12u) | (0u << 9u) | (7u << 6u) | (0u << 3u) | 0u; } // -
    else if (ch == 43) { bits = (0u << 12u) | (2u << 9u) | (7u << 6u) | (2u << 3u) | 0u; } // +
    else if (ch == 46) { bits = (0u << 12u) | (0u << 9u) | (0u << 6u) | (0u << 3u) | 2u; } // .
    else if (ch == 47) { bits = (1u << 12u) | (1u << 9u) | (2u << 6u) | (4u << 3u) | 4u; } // /
    else if (ch == 58) { bits = (0u << 12u) | (2u << 9u) | (0u << 6u) | (2u << 3u) | 0u; } // :
    else { return false; }

    let bit_idx = u32((4 - cy) * 3 + (2 - cx));
    return ((bits >> bit_idx) & 1u) != 0u;
}

fn sdRoundBox(p: vec2<f32>, bmin: vec2<f32>, bmax: vec2<f32>, r: f32) -> f32 {
    let center = 0.5 * (bmin + bmax);
    let half_sz = 0.5 * (bmax - bmin);
    let q = abs(p - center) - (half_sz - vec2<f32>(r));
    return length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn uiToolToInternal(ui_tool: u32, hose_air: bool) -> u32 {
    if (ui_tool == UI_TOOL_STIR)   { return TOOL_STIR; }
    if (ui_tool == UI_TOOL_VORTEX) { return TOOL_VORTEX; }
    if (ui_tool == UI_TOOL_BLAST)  { return TOOL_BLAST; }
    return select(TOOL_HOSE, TOOL_AIRJET, hose_air);
}

fn uiToolNameChar(ui_tool: u32, invert: bool, hose_air: bool, menu_mode: bool, slot: i32) -> i32 {
    if (ui_tool == UI_TOOL_STIR) {
        var s = array<i32, 11>(83,84,73,82,32,80,65,68,68,76,69); // "STIR PADDLE"
        if (slot >= 0 && slot < 11) { return s[slot]; }
        return 0;
    } else if (ui_tool == UI_TOOL_VORTEX) {
        var s = array<i32, 6>(86,79,82,84,69,88); // "VORTEX"
        if (slot >= 0 && slot < 6) { return s[slot]; }
        return 0;
    } else if (ui_tool == UI_TOOL_BLAST) {
        if (menu_mode) {
            var s = array<i32, 15>(66,76,65,83,84,32,47,32,83,85,67,84,73,79,78); // "BLAST / SUCTION"
            if (slot >= 0 && slot < 15) { return s[slot]; }
            return 0;
        } else if (invert) {
            var s = array<i32, 7>(83,85,67,84,73,79,78); // "SUCTION"
            if (slot >= 0 && slot < 7) { return s[slot]; }
            return 0;
        } else {
            var s = array<i32, 5>(66,76,65,83,84); // "BLAST"
            if (slot >= 0 && slot < 5) { return s[slot]; }
            return 0;
        }
    } else {
        if (menu_mode) {
            var s = array<i32, 4>(72,79,83,69); // "HOSE"
            if (slot >= 0 && slot < 4) { return s[slot]; }
            return 0;
        } else if (!hose_air) {
            if (!invert) {
                var s = array<i32, 10>(72,79,83,69,58,32,80,79,85,82); // "HOSE: POUR"
                if (slot >= 0 && slot < 10) { return s[slot]; }
                return 0;
            } else {
                var s = array<i32, 10>(72,79,83,69,58,32,80,85,77,80); // "HOSE: PUMP"
                if (slot >= 0 && slot < 10) { return s[slot]; }
                return 0;
            }
        } else {
            if (!invert) {
                var s = array<i32, 10>(72,79,83,69,58,32,66,76,79,87); // "HOSE: BLOW"
                if (slot >= 0 && slot < 10) { return s[slot]; }
                return 0;
            } else {
                var s = array<i32, 10>(72,79,83,69,58,32,83,85,67,75); // "HOSE: SUCK"
                if (slot >= 0 && slot < 10) { return s[slot]; }
                return 0;
            }
        }
    }
}

fn overlayToolHud(srgb_col: vec3<f32>, frag_xy: vec2<f32>) -> vec3<f32> {
    let flags = ren.hud_state.x;
    if ((flags & HUD_FLAG_SHOW) == 0u) { return srgb_col; }

    let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
    let p = frag_xy / dpi;

    let pmin = vec2<f32>(HUD_PANEL_X, HUD_PANEL_Y);
    let pmax = vec2<f32>(HUD_PANEL_X + HUD_PANEL_W, HUD_PANEL_Y + HUD_PANEL_H);
    if (p.x < pmin.x - 10.0 || p.x > pmax.x + 10.0 ||
        p.y < pmin.y - 10.0 || p.y > pmax.y + 12.0) {
        return srgb_col;
    }

    let dropdown_open = (flags & HUD_FLAG_DROPDOWN) != 0u;
    let invert_on     = (flags & HUD_FLAG_INVERT) != 0u;
    let drag_str      = (flags & HUD_FLAG_DRAG_STRENGTH) != 0u;
    let drag_rad      = (flags & HUD_FLAG_DRAG_RADIUS) != 0u;
    let drag_part     = (flags & HUD_FLAG_DRAG_PARTICLES) != 0u;
    let hose_air      = (flags & HUD_FLAG_HOSE_AIR) != 0u;
    let hover_id      = ren.hud_state.y;
    let ui_tool       = min(ren.hud_state.z, UI_TOOL_COUNT - 1u);
    let internal_tool = uiToolToInternal(ui_tool, hose_air);
    let accent        = toolAccentColor(internal_tool, invert_on);

    // 1. Frosted obsidian-navy glass panel + soft drop shadow
    let d_panel = sdRoundBox(p, pmin, pmax, 10.0);
    let d_shad  = sdRoundBox(p - vec2<f32>(0.0, 3.0), pmin, pmax, 10.0);
    var res = srgb_col;
    if (d_panel > 0.0 && d_shad < 10.0) {
        let shad = exp(-max(d_shad, 0.0) * 0.42) * 0.45;
        res *= (1.0 - shad);
    }
    if (d_panel > 1.0) { return res; }

    let panel_cov = smoothstep(1.0, -0.5, d_panel);
    let panel_bdr = smoothstep(1.25, 0.0, abs(d_panel));
    let top_grad  = clamp((p.y - pmin.y) / HUD_PANEL_H, 0.0, 1.0);
    let panel_bg  = mix(vec3<f32>(0.068, 0.095, 0.148), vec3<f32>(0.042, 0.058, 0.094), top_grad);
    res = mix(res, panel_bg, panel_cov * 0.84);
    res = mix(res, vec3<f32>(0.32, 0.50, 0.72), panel_bdr * 0.62);

    // 2. Panel Header ("INTERACTIVE TOOL" at x=30, y=24..34)
    if (p.y >= 24.0 && p.y < 34.0 && p.x >= HUD_INNER_X0) {
        let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
        let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
        if (ox < 6.0 && slot >= 0 && slot < 16) {
            var hdr = array<i32, 16>(73,78,84,69,82,65,67,84,73,86,69,32,84,79,79,76);
            if (sampleGlyph(hdr[slot], i32(ox * 0.5), i32((p.y - 24.0) * 0.5))) {
                res = mix(res, vec3<f32>(0.62, 0.76, 0.90), 0.88);
            }
        }
    }

    // 3. Tool Dropdown Button (x = 30..250, y = 40..68)
    let d_dd = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_DROPDOWN_Y0), vec2<f32>(HUD_INNER_X1, HUD_DROPDOWN_Y1), 6.0);
    if (d_dd <= 1.0) {
        let dd_hot = (hover_id == HUD_HOVER_DROPDOWN) || dropdown_open;
        let cov = smoothstep(1.0, -0.5, d_dd);
        let bdr = smoothstep(1.2, 0.0, abs(d_dd));
        let dd_bg = select(vec3<f32>(0.082, 0.118, 0.182), vec3<f32>(0.115, 0.165, 0.250), dd_hot);
        let dd_bc = select(vec3<f32>(0.30, 0.46, 0.66), mix(accent, vec3<f32>(0.85, 0.95, 1.0), 0.30), dd_hot);
        res = mix(res, dd_bg, cov * 0.94);
        res = mix(res, dd_bc, bdr * select(0.65, 0.90, dd_hot));

        let d_dot = length(p - vec2<f32>(43.0, 54.0)) - 4.2;
        if (d_dot < 3.0) {
            let glow = exp(-max(d_dot, 0.0) * 1.1) * 0.45;
            res += accent * glow;
            res = mix(res, mix(accent, vec3<f32>(1.0), 0.15), smoothstep(0.8, -0.4, d_dot));
        }

        if (p.y >= 49.0 && p.y < 59.0 && p.x >= 55.0 && p.x < 220.0) {
            let slot = i32(floor((p.x - 55.0) / 8.0));
            let ox = p.x - 55.0 - f32(slot) * 8.0;
            if (ox < 6.0) {
                let ch = uiToolNameChar(ui_tool, invert_on, hose_air, false, slot);
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 49.0) * 0.5))) {
                    res = mix(res, vec3<f32>(0.95, 0.98, 1.00), 0.96);
                }
            }
        }

        var cp = p - vec2<f32>(236.0, 54.0);
        if (dropdown_open) { cp.y = -cp.y; }
        let chev = abs(cp.y - (2.2 - abs(cp.x)));
        if (abs(cp.x) <= 4.4 && chev < 1.35) {
            res = mix(res, vec3<f32>(0.80, 0.90, 1.00), smoothstep(1.35, 0.4, chev));
        }
    }

    // 4. Strength Slider ("STRENGTH" ... "1.0X")
    if (p.y >= 78.0 && p.y < 88.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 110.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 8) {
                var lbl = array<i32, 8>(83,84,82,69,78,71,84,72); // "STRENGTH"
                if (sampleGlyph(lbl[slot], i32(ox * 0.5), i32((p.y - 78.0) * 0.5))) {
                    res = mix(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 218.0 && p.x < 250.0) {
            let slot = i32(floor((p.x - 218.0) / 8.0));
            let ox = p.x - 218.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 4) {
                let v10 = clamp(i32(round(ren.hud_values.y * 10.0)), 0, 99);
                var ch: i32 = 88; // "X"
                if (slot == 0) { ch = 48 + v10 / 10; }
                else if (slot == 1) { ch = 46; }
                else if (slot == 2) { ch = 48 + (v10 % 10); }
                if (sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 78.0) * 0.5))) {
                    res = mix(res, mix(accent, vec3<f32>(1.0), 0.45), 0.96);
                }
            }
        }
    }

    {
        let ty = 0.5 * (HUD_STRENGTH_Y0 + HUD_STRENGTH_Y1);
        let norm = clamp(ren.hud_values.x, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_STRENGTH) || drag_str;

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let fill_c = mix(accent * 0.72, accent * 1.15, clamp((p.x - HUD_TRACK_X0) / max(thumb_x - HUD_TRACK_X0, 1.0), 0.0, 1.0));
            let trk_col = select(vec3<f32>(0.11, 0.155, 0.235), fill_c, p.x <= thumb_x);
            res = mix(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res += accent * exp(-max(d_th, 0.0) * 0.65) * 0.42; }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = mix(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = mix(res, accent, rim * select(0.75, 0.95, hot));
        }
    }

    // --- Radius Slider ("RADIUS" ... "0.55M") ---
    if (p.y >= 124.0 && p.y < 134.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 96.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 6) {
                var lbl = array<i32, 6>(82,65,68,73,85,83); // "RADIUS"
                if (sampleGlyph(lbl[slot], i32(ox * 0.5), i32((p.y - 124.0) * 0.5))) {
                    res = mix(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 210.0 && p.x < 250.0) {
            let slot = i32(floor((p.x - 210.0) / 8.0));
            let ox = p.x - 210.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 5) {
                let v100 = clamp(i32(round(ren.hud_values.w * 100.0)), 0, 999);
                var ch: i32 = 77; // "M"
                if (slot == 0) { ch = 48 + v100 / 100; }
                else if (slot == 1) { ch = 46; }
                else if (slot == 2) { ch = 48 + (v100 / 10) % 10; }
                else if (slot == 3) { ch = 48 + (v100 % 10); }
                if (sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 124.0) * 0.5))) {
                    res = mix(res, mix(accent, vec3<f32>(1.0), 0.45), 0.96);
                }
            }
        }
    }

    {
        let ty = 0.5 * (HUD_RADIUS_Y0 + HUD_RADIUS_Y1);
        let norm = clamp(ren.hud_values.z, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_RADIUS) || drag_rad;

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let fill_c = mix(vec3<f32>(0.18, 0.62, 0.88), vec3<f32>(0.36, 0.92, 1.00), clamp((p.x - HUD_TRACK_X0) / max(thumb_x - HUD_TRACK_X0, 1.0), 0.0, 1.0));
            let trk_col = select(vec3<f32>(0.11, 0.155, 0.235), fill_c, p.x <= thumb_x);
            res = mix(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res += vec3<f32>(0.30, 0.88, 1.00) * exp(-max(d_th, 0.0) * 0.65) * 0.42; }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = mix(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = mix(res, vec3<f32>(0.32, 0.88, 1.00), rim * select(0.75, 0.95, hot));
        }
    }

    // --- Toggle 1: Direction / Invert Pill (y = 172..198, center y = 185) ---
    let d_inv = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_INVERT_Y0), vec2<f32>(HUD_INNER_X1, HUD_INVERT_Y1), 6.0);
    if (d_inv <= 1.0) {
        let inv_hot = (hover_id == HUD_HOVER_INVERT);
        let cov = smoothstep(1.0, -0.5, d_inv);
        let bdr = smoothstep(1.2, 0.0, abs(d_inv));
        let inv_bg = select(
            select(vec3<f32>(0.075, 0.108, 0.168), vec3<f32>(0.11, 0.155, 0.235), inv_hot),
            select(vec3<f32>(0.08, 0.24, 0.38), vec3<f32>(0.10, 0.30, 0.46), inv_hot),
            invert_on
        );
        let inv_bc = select(
            select(vec3<f32>(0.26, 0.40, 0.58), vec3<f32>(0.46, 0.64, 0.84), inv_hot),
            mix(accent, vec3<f32>(0.45, 0.92, 1.00), 0.40),
            invert_on
        );
        res = mix(res, inv_bg, cov * 0.94);
        res = mix(res, inv_bc, bdr * select(0.65, 0.95, invert_on));

        if (p.y >= 180.0 && p.y < 190.0 && p.x >= 42.0 && p.x < 146.0) {
            let slot = i32(floor((p.x - 42.0) / 8.0));
            let ox = p.x - 42.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 12) {
                var ch: i32 = 0;
                if (ui_tool == UI_TOOL_HOSE) {
                    if (slot < 10) {
                        if (!hose_air && !invert_on) {
                            var s = array<i32, 10>(70,76,79,87,58,32,80,79,85,82); // "FLOW: POUR"
                            ch = s[slot];
                        } else if (!hose_air && invert_on) {
                            var s = array<i32, 10>(70,76,79,87,58,32,80,85,77,80); // "FLOW: PUMP"
                            ch = s[slot];
                        } else if (hose_air && !invert_on) {
                            var s = array<i32, 10>(70,76,79,87,58,32,66,76,79,87); // "FLOW: BLOW"
                            ch = s[slot];
                        } else {
                            var s = array<i32, 10>(70,76,79,87,58,32,83,85,67,75); // "FLOW: SUCK"
                            ch = s[slot];
                        }
                    }
                } else if (invert_on) {
                    var s = array<i32, 12>(77,79,68,69,58,32,73,78,86,69,82,84); // "MODE: INVERT"
                    ch = s[slot];
                } else {
                    var s = array<i32, 12>(77,79,68,69,58,32,78,79,82,77,65,76); // "MODE: NORMAL"
                    ch = s[slot];
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 180.0) * 0.5))) {
                    res = mix(res, select(vec3<f32>(0.88, 0.94, 1.00), vec3<f32>(0.75, 0.98, 1.00), invert_on), 0.94);
                }
            }
        }

        let d_sw = sdRoundBox(p, vec2<f32>(220.0, 179.0), vec2<f32>(242.0, 191.0), 6.0);
        if (d_sw <= 0.8) {
            res = mix(res, select(vec3<f32>(0.16, 0.22, 0.32), mix(accent, vec3<f32>(0.28, 0.84, 1.0), 0.35), invert_on), smoothstep(0.8, -0.4, d_sw));
        }
        let knob_x = select(226.0, 236.0, invert_on);
        let d_kn = length(p - vec2<f32>(knob_x, 185.0)) - 4.2;
        if (d_kn <= 0.8) {
            res = mix(res, vec3<f32>(0.96, 0.99, 1.00), smoothstep(0.8, -0.4, d_kn));
        }
    }

    // --- Toggle 2: Hose Medium Pill ("MEDIUM: WATER" <-> "MEDIUM: AIR", y = 206..232, center y = 219) ---
    let d_med = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_MEDIUM_Y0), vec2<f32>(HUD_INNER_X1, HUD_MEDIUM_Y1), 6.0);
    if (d_med <= 1.0) {
        let med_hot = (hover_id == HUD_HOVER_MEDIUM);
        let is_hose_ui = (ui_tool == UI_TOOL_HOSE);
        let cov = smoothstep(1.0, -0.5, d_med);
        let bdr = smoothstep(1.2, 0.0, abs(d_med));

        let med_accent = select(
            vec3<f32>(0.18, 0.76, 1.00),
            select(vec3<f32>(1.00, 0.68, 0.16), vec3<f32>(0.60, 0.45, 1.00), invert_on),
            hose_air
        );
        let med_bg_hi = select(
            vec3<f32>(0.06, 0.18, 0.29),
            select(vec3<f32>(0.24, 0.15, 0.06), vec3<f32>(0.15, 0.11, 0.28), invert_on),
            hose_air
        );
        let med_bg = select(
            select(vec3<f32>(0.068, 0.095, 0.148), vec3<f32>(0.11, 0.155, 0.235), med_hot),
            select(med_bg_hi, mix(med_bg_hi, med_accent, 0.14), med_hot),
            is_hose_ui
        );
        let med_bc = select(
            select(vec3<f32>(0.24, 0.36, 0.52), mix(med_accent, vec3<f32>(0.65, 0.80, 0.95), 0.4), med_hot),
            med_accent,
            is_hose_ui
        );

        res = mix(res, med_bg, cov * 0.94);
        res = mix(res, med_bc, bdr * select(select(0.52, 0.78, med_hot), 0.92, is_hose_ui));

        if (p.y >= 214.0 && p.y < 224.0 && p.x >= 42.0 && p.x < 154.0) {
            let slot = i32(floor((p.x - 42.0) / 8.0));
            let ox = p.x - 42.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 13) {
                var ch: i32 = 0;
                if (hose_air) {
                    if (slot < 11) {
                        var s = array<i32, 11>(77,69,68,73,85,77,58,32,65,73,82); // "MEDIUM: AIR"
                        ch = s[slot];
                    }
                } else {
                    var s = array<i32, 13>(77,69,68,73,85,77,58,32,87,65,84,69,82); // "MEDIUM: WATER"
                    ch = s[slot];
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 214.0) * 0.5))) {
                    let mtxt = select(vec3<f32>(0.72, 0.82, 0.92), mix(vec3<f32>(0.92, 0.97, 1.00), med_accent, 0.28), is_hose_ui);
                    res = mix(res, mtxt, select(0.82, 0.96, is_hose_ui));
                }
            }
        }

        let d_sw = sdRoundBox(p, vec2<f32>(220.0, 213.0), vec2<f32>(242.0, 225.0), 6.0);
        if (d_sw <= 0.8) {
            let sw_c = select(vec3<f32>(0.16, 0.22, 0.32), mix(med_accent * 0.85, vec3<f32>(0.18, 0.26, 0.38), 0.15), is_hose_ui);
            res = mix(res, sw_c, smoothstep(0.8, -0.4, d_sw));
        }
        let knob_x = select(226.0, 236.0, hose_air);
        let d_kn = length(p - vec2<f32>(knob_x, 219.0)) - 4.2;
        if (d_kn <= 0.8) {
            res = mix(res, vec3<f32>(0.96, 0.99, 1.00), smoothstep(0.8, -0.4, d_kn));
        }
    }

    // --- Separator above Particles Resolution Slider (y = 237.5) ---
    if (abs(p.y - 237.5) < 0.6 && p.x >= HUD_INNER_X0 && p.x <= HUD_INNER_X1) {
        res = mix(res, vec3<f32>(0.24, 0.36, 0.54), 0.55);
    }

    // --- Particles label + dynamic readout ("PARTICLES" ... "8.0M" / "64.0M") at y=242..252 ---
    if (p.y >= 242.0 && p.y < 252.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 110.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 9) {
                var lbl = array<i32, 9>(80,65,82,84,73,67,76,69,83); // "PARTICLES"
                if (sampleGlyph(lbl[slot], i32(ox * 0.5), i32((p.y - 242.0) * 0.5))) {
                    res = mix(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 210.0 && p.x < 250.0) {
            let n_m = max(f32(ren.hud_particles_u.x) * 1.0e-6, 0.05);
            var ch: i32 = 0;
            var x_start: f32 = 218.0;
            var n_chars: i32 = 4;
            if (n_m >= 9.95 && n_m < 99.95) {
                x_start = 210.0;
                n_chars = 5;
            }
            if (p.x >= x_start) {
                let slot = i32(floor((p.x - x_start) / 8.0));
                let ox = p.x - x_start - f32(slot) * 8.0;
                if (ox < 6.0 && slot >= 0 && slot < n_chars) {
                    if (n_m < 9.95) {
                        let v10 = clamp(i32(round(n_m * 10.0)), 1, 99);
                        if (slot == 0) { ch = 48 + v10 / 10; }
                        else if (slot == 1) { ch = 46; }
                        else if (slot == 2) { ch = 48 + (v10 % 10); }
                        else { ch = 77; }
                    } else if (n_m < 99.95) {
                        let v10 = clamp(i32(round(n_m * 10.0)), 100, 999);
                        if (slot == 0) { ch = 48 + v10 / 100; }
                        else if (slot == 1) { ch = 48 + (v10 / 10) % 10; }
                        else if (slot == 2) { ch = 46; }
                        else if (slot == 3) { ch = 48 + (v10 % 10); }
                        else { ch = 77; }
                    } else {
                        let v1 = clamp(i32(round(n_m)), 100, 999);
                        if (slot == 0) { ch = 48 + v1 / 100; }
                        else if (slot == 1) { ch = 48 + (v1 / 10) % 10; }
                        else if (slot == 2) { ch = 48 + (v1 % 10); }
                        else { ch = 77; }
                    }
                    if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 242.0) * 0.5))) {
                        let part_col = mix(vec3<f32>(0.32, 0.96, 0.80), vec3<f32>(1.00, 0.80, 0.34), clamp(ren.hud_particles.x, 0.0, 1.0));
                        res = mix(res, part_col, 0.96);
                    }
                }
            }
        }
    }

    // --- Logarithmic Particles Slider Track & Thumb (y center = 267) ---
    {
        let ty = 0.5 * (HUD_PARTICLES_Y0 + HUD_PARTICLES_Y1);
        let norm = clamp(ren.hud_particles.x, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_PARTICLES) || drag_part;
        let p_acc = mix(vec3<f32>(0.18, 0.88, 0.74), vec3<f32>(1.00, 0.72, 0.18), norm);

        if (p.y >= ty + 4.5 && p.y <= ty + 8.0) {
            let tx1 = mix(HUD_TRACK_X0, HUD_TRACK_X1, 0.333333);
            let tx2 = mix(HUD_TRACK_X0, HUD_TRACK_X1, 0.666667);
            if (abs(p.x - tx1) < 0.7 || abs(p.x - tx2) < 0.7) {
                res = mix(res, vec3<f32>(0.38, 0.54, 0.72), 0.55);
            }
        }

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let u_trk = clamp((p.x - HUD_TRACK_X0) / max(HUD_TRACK_X1 - HUD_TRACK_X0, 1.0), 0.0, 1.0);
            let trk_col = select(
                vec3<f32>(0.11, 0.155, 0.235),
                mix(vec3<f32>(0.14, 0.78, 0.68), vec3<f32>(1.00, 0.72, 0.18), u_trk),
                p.x <= thumb_x
            );
            res = mix(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res += p_acc * exp(-max(d_th, 0.0) * 0.65) * 0.42; }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = mix(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = mix(res, p_acc, rim * select(0.78, 0.95, hot));
        }
    }

    // 5. Open Dropdown Menu Popover (4 unified rows, rendered ON TOP of sliders)
    if (dropdown_open) {
        let mmin = vec2<f32>(HUD_INNER_X0, HUD_MENU_Y0);
        let mmax = vec2<f32>(HUD_INNER_X1, HUD_MENU_Y0 + f32(UI_TOOL_COUNT) * HUD_MENU_ROW_H);
        let d_menu = sdRoundBox(p, mmin, mmax, 7.0);
        let d_mshd = sdRoundBox(p - vec2<f32>(0.0, 4.0), mmin, mmax, 7.0);
        if (d_menu > 0.0 && d_mshd < 10.0) {
            res *= (1.0 - exp(-max(d_mshd, 0.0) * 0.45) * 0.62);
        }
        if (d_menu <= 1.0) {
            let mcov = smoothstep(1.0, -0.5, d_menu);
            let mbdr = smoothstep(1.25, 0.0, abs(d_menu));
            res = mix(res, vec3<f32>(0.052, 0.078, 0.128), mcov * 0.97);

            let row = clamp(i32(floor((p.y - HUD_MENU_Y0) / HUD_MENU_ROW_H)), 0, i32(UI_TOOL_COUNT) - 1);
            let urow = u32(row);
            let row_y0 = HUD_MENU_Y0 + f32(row) * HUD_MENU_ROW_H;
            let row_cy = row_y0 + 0.5 * HUD_MENU_ROW_H;
            let row_sel = (urow == ui_tool);
            let row_hot = (hover_id == (HUD_HOVER_ITEM_0 + urow));
            let row_int = uiToolToInternal(urow, hose_air);
            let row_acc = toolAccentColor(row_int, select(false, invert_on, urow == UI_TOOL_BLAST || urow == UI_TOOL_HOSE));

            if (row_hot) {
                res = mix(res, mix(vec3<f32>(0.14, 0.21, 0.32), row_acc, 0.22), mcov * 0.92);
            } else if (row_sel) {
                res = mix(res, mix(vec3<f32>(0.09, 0.14, 0.22), row_acc, 0.16), mcov * 0.90);
            }

            if (row_sel && p.x >= HUD_INNER_X0 + 2.0 && p.x <= HUD_INNER_X0 + 5.0 &&
                p.y >= row_y0 + 5.0 && p.y <= row_y0 + HUD_MENU_ROW_H - 5.0) {
                res = mix(res, row_acc, 0.95);
            }

            if (row > 0 && abs(p.y - row_y0) < 0.6 && p.x > HUD_INNER_X0 + 8.0 && p.x < HUD_INNER_X1 - 8.0) {
                res = mix(res, vec3<f32>(0.22, 0.34, 0.50), 0.55);
            }

            let d_rdot = length(p - vec2<f32>(44.0, row_cy)) - 4.0;
            if (d_rdot < 2.5) {
                res += row_acc * exp(-max(d_rdot, 0.0) * 1.1) * 0.38;
                res = mix(res, mix(row_acc, vec3<f32>(1.0), 0.15), smoothstep(0.8, -0.4, d_rdot));
            }

            let ty0 = row_cy - 5.0;
            if (p.y >= ty0 && p.y < ty0 + 10.0 && p.x >= 56.0 && p.x < 242.0) {
                let slot = i32(floor((p.x - 56.0) / 8.0));
                let ox = p.x - 56.0 - f32(slot) * 8.0;
                if (ox < 6.0) {
                    let ch = uiToolNameChar(urow, invert_on, hose_air, true, slot);
                    if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - ty0) * 0.5))) {
                        let txt_c = select(vec3<f32>(0.80, 0.88, 0.96), vec3<f32>(0.97, 0.99, 1.00), row_sel || row_hot);
                        res = mix(res, txt_c, 0.96);
                    }
                }
            }

            res = mix(res, vec3<f32>(0.42, 0.64, 0.88), mbdr * 0.88);
        }
    }

    return res;
}

fn overlayLegend(srgb_col: vec3<f32>, frag_xy: vec2<f32>, vp: vec2<f32>, viz_mode: u32) -> vec3<f32> {
    if (viz_mode == VIZ_FLUID_ONLY) { return srgb_col; }

    let s = clamp(vp.y / 720.0, 0.75, 1.8);
    let box_w = 244.0 * s;
    let box_h = 56.0  * s;
    let pad   = 16.0  * s;

    let bmin = vec2<f32>(vp.x - pad - box_w, vp.y - pad - box_h);
    let bmax = vec2<f32>(vp.x - pad,         vp.y - pad);

    if (frag_xy.x < bmin.x - 2.0 || frag_xy.x > bmax.x + 2.0 ||
        frag_xy.y < bmin.y - 2.0 || frag_xy.y > bmax.y + 2.0) {
        return srgb_col;
    }

    let local = (frag_xy - bmin) / s;
    let half_sz = vec2<f32>(122.0, 28.0);
    let q = abs(local - half_sz) - (half_sz - vec2<f32>(7.0));
    let sdf = length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - 7.0;
    if (sdf > 1.0) { return srgb_col; }

    let panel_alpha = smoothstep(1.0, -0.5, sdf);
    let border = smoothstep(1.2, 0.0, abs(sdf));

    var res = mix(srgb_col, vec3<f32>(0.045, 0.062, 0.098), panel_alpha * 0.82);
    res = mix(res, vec3<f32>(0.30, 0.48, 0.68), border * 0.58);

    if (local.x >= 12.0 && local.x <= 232.0 && local.y >= 23.0 && local.y <= 35.0) {
        let t = (local.x - 12.0) / 220.0;
        var bar_col: vec3<f32>;
        if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            bar_col = particleEnergyColor(t, 0.0);
        } else {
            let p_val = t * 2.0 - 1.0;
            bar_col = mix(vec3<f32>(0.06, 0.09, 0.14), airPressureColor(p_val), smoothstep(0.03, 0.35, abs(p_val)));
        }
        if (viz_mode != VIZ_PRESSURE_PARTICLES && abs(t - 0.5) < 0.004) {
            bar_col = vec3<f32>(0.85, 0.90, 0.95);
        }
        res = bar_col;
    }

    if (local.x >= 11.0 && local.x <= 233.0 && local.y >= 22.0 && local.y <= 36.0) {
        let on_edge = (local.x < 12.0 || local.x > 232.0 || local.y < 23.0 || local.y > 35.0);
        if (on_edge) { res = mix(res, vec3<f32>(0.42, 0.56, 0.72), 0.75); }
    }

    var ch: i32 = 0;
    var cx: i32 = -1;
    var cy: i32 = -1;
    if (local.y >= 8.0 && local.y < 18.0 && local.x >= 12.0) {
        let slot = i32(floor((local.x - 12.0) / 8.0));
        let ox = local.x - 12.0 - f32(slot) * 8.0;
        if (ox < 6.0) {
            cx = i32(ox * 0.5);
            cy = i32((local.y - 8.0) * 0.5);
            if (viz_mode == VIZ_PRESSURE_PARTICLES) {
                var title_p = array<i32, 16>(83,80,69,69,68, 32, 47, 32, 80,82,69,83,83,85,82,69);
                if (slot >= 0 && slot < 16) { ch = title_p[slot]; }
            } else {
                var title_a = array<i32, 12>(65,73,82, 32, 80,82,69,83,83,85,82,69);
                if (slot >= 0 && slot < 12) { ch = title_a[slot]; }
            }
        }
    } else if (local.y >= 40.0 && local.y < 50.0 && local.x >= 12.0) {
        let slot = i32(floor((local.x - 12.0) / 8.0));
        let ox = local.x - 12.0 - f32(slot) * 8.0;
        if (ox < 6.0) {
            cx = i32(ox * 0.5);
            cy = i32((local.y - 40.0) * 0.5);
            if (viz_mode == VIZ_PRESSURE_PARTICLES) {
                if (slot == 0) { ch = 48; }
                else if (slot == 25) { ch = 43; }
                else if (slot == 26) { ch = 86; }
            } else {
                if (slot == 0) { ch = 45; }
                else if (slot == 1) { ch = 68; }
                else if (slot == 2) { ch = 80; }
                else if (slot == 13) { ch = 48; }
                else if (slot == 24) { ch = 43; }
                else if (slot == 25) { ch = 68; }
                else if (slot == 26) { ch = 80; }
            }
        }
    }
    if (ch != 0 && sampleGlyph(ch, cx, cy)) {
        res = mix(res, vec3<f32>(0.92, 0.96, 1.00), 0.92);
    }
    return res;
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
    let lo = c * 12.92;
    let hi = 1.055 * pow(max(c, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3<f32>(0.0031308), c));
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

    // 1. Sample smoothed fluid buffer via exact textureLoad (strictly clipped to glass tank!)
    let max_pix = vec2<i32>(max(W - 1, 0), max(H - 1, 0));
    let pix     = clamp(vec2<i32>(in.pos.xy), vec2<i32>(0), max_pix);
    let fluid_smooth = select(vec4<f32>(1.0e4, 0.0, 0.0, 0.0), textureLoad(tex_fluid_smooth, pix, 0), hit_box);
    var has_fluid = hit_box && isFluidDepth(fluid_smooth.r);
    var t_fluid: f32 = 1.0e5;
    var fluid_world_pos = vec3<f32>(0.0);
    var fluid_N_world   = vec3<f32>(0.0, 1.0, 0.0);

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
                let N_view = computeFluidNormalView(pix, max_pix, in.v_uv, texel, fluid_smooth.r, ref_depth, vpos, view_ray);
                fluid_N_world = normalize((ren.inv_view * vec4<f32>(N_view, 0.0)).xyz);
            }
        }
    }

    // 2. Trace background ONLY when visible (non-fluid, viz 2, or thin translucent spray!)
    let fluid_visible = has_fluid && (t_fluid < t_floor_fast + 0.05);
    var fluid_thick = vec2<f32>(0.0);
    var need_bg = true;
    if (fluid_visible) {
        if (viz_mode == VIZ_COMBINED || viz_mode == VIZ_FLUID_ONLY) {
            fluid_thick = textureSampleLevel(tex_fluid_thick, lin_sampler, in.v_uv, 0.0).rg;
            need_bg = (fluid_thick.r < 0.15);
        } else if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            need_bg = false;
        }
    }

    var color = vec3<f32>(0.0);
    if (need_bg) {
        color = traceBackground(ray_orig, ray_dir, viz_mode).rgb;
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
                fluid_smooth, fluid_thick, color, viz_mode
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
            let spec = pow(max(dot(fluid_N_world, H), 0.0), 80.0);
            let fres = pow(1.0 - clamp(dot(fluid_N_world, -ray_dir), 0.0, 1.0), 4.0);

            color = p_albedo * (0.40 + 0.74 * ndl + micro * 0.35)
                  + SUN_COL * spec * 0.85
                  + vec3<f32>(0.32, 0.66, 0.98) * fres * 0.26;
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

    // 5. Interactive 3D tool cursor (Stir / Vortex / Blast + 4 Aperture Devices) & Space blast ring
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

    // 6. Front glass tank Fresnel sheen & architectural wireframe edges
    if (hit_box && box_t.x > 0.0) {
        let p_front = ray_orig + ray_dir * box_t.x;
        let n_front = boxNormal(p_front, DOMAIN_MIN, DOMAIN_MAX);
        let fres = pow(1.0 - clamp(dot(n_front, -ray_dir), 0.0, 1.0), 4.0);
        let edge = boxEdgeMask(p_front, DOMAIN_MIN, DOMAIN_MAX, 0.024);

        color += sampleStudioSky(reflect(ray_dir, n_front)) * fres * 0.18;
        color = mix(color, vec3<f32>(0.50, 0.78, 0.96), edge * 0.66);
    }

    // 7. Filmic ACES Tone Mapping + Exact sRGB + Pure-Shader Legend & Interactive HUD + IGN Dither
    let mapped = acesToneMap(max(color, vec3<f32>(0.0)) * 1.14);
    var display_srgb = linearToSrgb(mapped);
    display_srgb = overlayLegend(display_srgb, in.pos.xy, vp, viz_mode);
    display_srgb = overlayToolHud(display_srgb, in.pos.xy);

    let dither = (ign(in.pos.xy + vec2<f32>(17.0, 31.0)) - 0.5) / 255.0;
    display_srgb = clamp(display_srgb + vec3<f32>(dither), vec3<f32>(0.0), vec3<f32>(1.0));

    let final_out = select(
        display_srgb,
        pow(max(display_srgb, vec3<f32>(0.0)), vec3<f32>(2.2)),
        ren.render_params.z > 0.5
    );

    return vec4<f32>(final_out, 1.0);
}
