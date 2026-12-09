// =============================================================================
// Volumetric 3D Air Pressure Raymarch (Dynamic Half-Res Desktop / Quarter-Res Mobile)
// Includes v11.5 uniform-gated Underwater Air Cavity & Rising Bubbling Plume
// =============================================================================

override MOBILE_FAST_SPEC: u32 = 0u;

@group(0) @binding(0) var<uniform> ren: RenderUBO;
@group(0) @binding(1) var lin_sampler: sampler;
@group(0) @binding(2) var tex_fluid_smooth: texture_2d<f32>;
@group(0) @binding(3) var tex_air_vol: texture_3d<f32>;
@group(0) @binding(4) var tex_aux_vol: texture_3d<f32>;
@group(0) @binding(5) var img_air_ray: texture_storage_2d<rgba16float, write>;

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

fn intersectBox(ro: vec3<f32>, rd: vec3<f32>, bmin: vec3<f32>, bmax: vec3<f32>) -> vec2<f32> {
    let inv_d = 1.0 / (rd + vec3<f32>(1.0e-8) * (vec3<f32>(1.0) - step(vec3<f32>(1.0e-7), abs(rd))));
    let t0 = (bmin - ro) * inv_d;
    let t1 = (bmax - ro) * inv_d;
    let tmin = min(t0, t1);
    let tmax = max(t0, t1);
    return vec2<f32>(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}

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

@compute @workgroup_size(16, 16, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let hpix = vec2<i32>(gid.xy);
    let W  = max(i32(ren.viewport_viz.x + 0.5), 1);
    let H  = max(i32(ren.viewport_viz.y + 0.5), 1);
    let out_dim = vec2<i32>(textureDimensions(img_air_ray));
    let HW = max(out_dim.x, 1);
    let HH = max(out_dim.y, 1);
    if (hpix.x >= HW || hpix.y >= HH) {
        return;
    }

    let viz_mode    = u32(ren.viewport_viz.z + 0.5);
    let scenario_id = u32(ren.viewport_viz.w + 0.5);

    if (viz_mode == VIZ_FLUID_ONLY || ren.render_params.y <= 0.0) {
        textureStore(img_air_ray, hpix, vec4<f32>(0.0));
        return;
    }

    let uv = (vec2<f32>(hpix) + 0.5) / vec2<f32>(f32(HW), f32(HH));
    let ndc = uv * 2.0 - 1.0;
    let view_h = ren.inv_proj * vec4<f32>(ndc, 0.5, 1.0);
    let view_ray = normalize(view_h.xyz / view_h.w);
    let ro = ren.cam_pos.xyz;
    let rd = normalize((ren.inv_view * vec4<f32>(view_ray, 0.0)).xyz);

    let box_t = intersectBox(ro, rd, DOMAIN_MIN, DOMAIN_MAX);
    if (box_t.y <= max(box_t.x, 0.0)) {
        textureStore(img_air_ray, hpix, vec4<f32>(0.0));
        return;
    }

    let t_start = max(box_t.x, 0.0);
    var t_end   = box_t.y;
    var t_fluid: f32 = 1.0e5;
    var has_fluid: bool = false;

    // In modes 0 & 3, clip above-water ray cleanly to nearest fluid surface across footprint
    if (viz_mode != VIZ_AIR_VOLUME) {
        let step_xy = max(vec2<i32>(W / HW, H / HH), vec2<i32>(1));
        let fbase = hpix * step_xy;
        let tap_step = max(step_xy / vec2<i32>(2), vec2<i32>(1));
        let ref_d = ren.depth_bounds.w;
        var min_lin_d: f32 = 1.0e5;
        for (var dy: i32 = 0; dy < 2; dy = dy + 1) {
            for (var dx: i32 = 0; dx < 2; dx = dx + 1) {
                let q = min(fbase + vec2<i32>(dx, dy) * tap_step, vec2<i32>(W - 1, H - 1));
                let rd_val = textureLoad(tex_fluid_smooth, q, 0).r;
                if (isFluidDepth(rd_val)) {
                    min_lin_d = min(min_lin_d, max(rd_val + ref_d, 0.05));
                }
            }
        }
        if (min_lin_d < 1.0e4) {
            t_fluid = min_lin_d / max(-view_ray.z, 1.0e-4);
            has_fluid = true;
            t_end = min(t_end, t_fluid);
        }
    }

    let blower_active = (ren.tool_params.y != 0u) &&
                        (effectiveToolMode(ren.tool_params.x, ren.tool_params.z) == TOOL_AIRJET);
    let do_underwater = blower_active && has_fluid && (viz_mode != VIZ_AIR_VOLUME);

    let seg_len = t_end - t_start;
    if (seg_len <= 0.01 && !do_underwater) {
        textureStore(img_air_ray, hpix, vec4<f32>(0.0));
        return;
    }

    let n_steps_desk: i32 = select(select(32, 44, viz_mode == VIZ_AIR_VOLUME), 28, viz_mode == VIZ_PRESSURE_PARTICLES);
    let n_steps_mob:  i32 = select(select(20, 28, viz_mode == VIZ_AIR_VOLUME), 16, viz_mode == VIZ_PRESSURE_PARTICLES);
    let n_steps:      i32 = select(n_steps_desk, n_steps_mob, MOBILE_FAST_SPEC != 0u);
    let opacity_mult: f32 = select(select(1.0, 1.08, viz_mode == VIZ_AIR_VOLUME), 0.50, viz_mode == VIZ_PRESSURE_PARTICLES);
    let max_alpha: f32 = select(0.82, 0.62, viz_mode == VIZ_PRESSURE_PARTICLES);

    let inv_p_scale = 1.0 / max(ren.render_params.x, 0.20);
    let sim_t       = ren.domain_max.w;
    let inv_dom     = 1.0 / (DOMAIN_MAX - DOMAIN_MIN);
    let is_dam      = (scenario_id == SCENARIO_DAM_CHAMBER);

    var accum_col   = vec3<f32>(0.0);
    var accum_alpha: f32 = 0.0;

    if (seg_len > 0.01) {
        let dt     = seg_len / f32(n_steps);
        let dt_op  = dt * max(ren.render_params.y, 0.0) * opacity_mult * 0.58;
        let jitter = ign(vec2<f32>(hpix));

        let dp_w = rd * dt;
        let duvw = dp_w * inv_dom;
        var p_w  = ro + rd * (t_start + jitter * dt);
        var uvw  = (p_w - DOMAIN_MIN) * inv_dom;

        for (var i: i32 = 0; i < n_steps; i = i + 1) {
            if (accum_alpha >= max_alpha) { break; }

            if (!(is_dam && p_w.x >= DAM_BAFFLE_MIN.x && p_w.x <= DAM_BAFFLE_MAX.x && p_w.y >= DAM_BAFFLE_MIN.y)) {
                let aux = textureSampleLevel(tex_aux_vol, lin_sampler, uvw, 0.0).rg;
                if (aux.r < 0.76) {
                    let air = textureSampleLevel(tex_air_vol, lin_sampler, uvw, 0.0);
                    let p_raw    = air.r * inv_p_scale;
                    let abs_p    = abs(p_raw);
                    let air_spd2 = dot(air.gba, air.gba);

                    if (abs_p >= 0.035 || air_spd2 > 0.5625 || aux.g > 2.2) {
                        let air_mask = 1.0 - smoothstep(0.28, 0.76, aux.r);

                        var p_vis: f32 = 0.0;
                        var p_dens: f32 = 0.0;
                        var iso_shell: f32 = 0.0;
                        if (abs_p >= 0.035) {
                            let abs_log = asinh(abs_p * 2.6) * (1.0 / 2.6);
                            p_vis   = sign(p_raw) * min(abs_log * (1.0 / 1.45), 1.0);
                            let p_gate = smoothstep(0.035, 0.115, abs_p);
                            p_dens  = 0.76 * (1.0 - exp(-abs_log * 1.65)) * p_gate;
                            if (abs_log > 0.075) {
                                let iso_phase = fract(abs_log * 3.8 + 0.5) - 0.5;
                                iso_shell = exp(-iso_phase * iso_phase * 95.0) * smoothstep(0.075, 0.20, abs_log) * 0.40;
                            }
                        }

                        let vort_glow = select(0.0, smoothstep(2.2, 12.5, aux.g) * 0.28, aux.g > 2.2);
                        let air_spd   = select(0.0, sqrt(air_spd2), air_spd2 > 0.5625);
                        let wisp_max  = select(0.0, smoothstep(0.75, 5.2, air_spd) * 0.30, air_spd > 0.75);

                        if ((p_dens + iso_shell + vort_glow + wisp_max) * air_mask > 0.002) {
                            var wisp: f32 = 0.0;
                            if (wisp_max > 0.0) {
                                let u_dir = air.gba / air_spd;
                                if (MOBILE_FAST_SPEC != 0u) {
                                    let wp = p_w * 3.2 - u_dir * (sim_t * 3.8);
                                    let n1 = 0.5 + 0.5 * sin(wp.x + cos(wp.y * 1.3 + wp.z));
                                    wisp = smoothstep(0.55, 0.90, n1) * wisp_max;
                                } else {
                                    let n1 = noise3(p_w * 3.4 - u_dir * (sim_t * 4.0));
                                    wisp = smoothstep(0.54, 0.86, n1) * wisp_max;
                                }
                            }

                            let total_sigma = (p_dens + iso_shell + wisp + vort_glow) * air_mask;
                            if (total_sigma > 0.002) {
                                let p_col = airPressureColor(p_vis);
                                var emit_col = p_col * (1.02 + 0.38 * abs(p_vis));
                                if (iso_shell > 0.0) {
                                    emit_col = mix(emit_col, vec3<f32>(1.0, 0.95, 0.84) * 1.24, min(iso_shell / (total_sigma + 1.0e-4) * 0.48, 0.48));
                                }
                                emit_col += vec3<f32>(0.38, 0.85, 1.00) * (wisp * 0.62 + vort_glow * 0.90);

                                let alpha = 1.0 - exp(-total_sigma * dt_op);
                                let remain = max(max_alpha - accum_alpha, 0.0);
                                let step_a = min((1.0 - accum_alpha) * alpha, remain);
                                accum_col   += emit_col * step_a;
                                accum_alpha += step_a;
                            }
                        }
                    }
                }
            }

            p_w += dp_w;
            uvw += duvw;
        }
    }

    // v11.5 Underwater Injected Air Cavity & Rising Bubbling Plume (0 cost when AIR BLOWER is off!)
    if (do_underwater && accum_alpha < max_alpha) {
        let tpos     = ren.tool_pos_radius.xyz;
        let R        = clamp(ren.tool_pos_radius.w, TOOL_RADIUS_MIN, TOOL_RADIUS_MAX);
        let str      = clamp(ren.tool_vel_strength.w, TOOL_STRENGTH_MIN, TOOL_STRENGTH_MAX);
        let pour_dir = -apertureUpAxis(TOOL_AIRJET, ren.tool_vel_strength.xyz);
        let mouth    = tpos + pour_dir * (0.22 * R);

        let plume_min = max(DOMAIN_MIN, vec3<f32>(mouth.x - 2.3 * R, max(DOMAIN_MIN.y, mouth.y - 1.35 * R), mouth.z - 2.3 * R));
        let plume_max = min(DOMAIN_MAX, vec3<f32>(mouth.x + 2.3 * R, DOMAIN_MAX.y,                          mouth.z + 2.3 * R));
        let pt = intersectBox(ro, rd, plume_min, plume_max);

        let u_start = max(pt.x, max(t_start, t_fluid));
        let u_end   = min(pt.y, box_t.y);
        let u_len   = u_end - u_start;

        if (u_len > 0.02) {
            let N_SUB: i32 = select(20, 12, MOBILE_FAST_SPEC != 0u);
            let u_dt    = u_len / f32(N_SUB);
            let u_jit   = ign(vec2<f32>(hpix) + vec2<f32>(19.0, 7.0));
            var t_u     = u_start + u_jit * u_dt;
            var p_u     = ro + rd * t_u;
            var uvw_u   = (p_u - DOMAIN_MIN) * inv_dom;
            let dp_u    = rd * u_dt;
            let duvw_u  = dp_u * inv_dom;
            let u_dt_op = u_dt * max(ren.render_params.y, 0.0) * opacity_mult * 0.95;

            for (var i: i32 = 0; i < N_SUB; i = i + 1) {
                if (accum_alpha >= max_alpha) { break; }

                if (!(is_dam && p_u.x >= DAM_BAFFLE_MIN.x && p_u.x <= DAM_BAFFLE_MAX.x && p_u.y >= DAM_BAFFLE_MIN.y)) {
                    let rel     = p_u - mouth;
                    let dy_up   = max(rel.y, 0.0);
                    let plume_r = R * (1.05 + 0.42 * min(dy_up, 2.6));
                    let r_xz    = length(rel.xz);
                    let in_col  = 1.0 - smoothstep(plume_r * 0.45, plume_r * 1.15, r_xz);

                    if (in_col > 0.005) {
                        let aux      = textureSampleLevel(tex_aux_vol, lin_sampler, uvw_u, 0.0).rg;
                        let air      = textureSampleLevel(tex_air_vol, lin_sampler, uvw_u, 0.0);
                        let p_pos    = max(air.r * inv_p_scale, 0.0);
                        let up_vel   = max(air.b, 0.0);
                        let spd2     = dot(air.gba, air.gba);
                        let cavity   = 1.0 - smoothstep(0.18, 0.78, aux.r);
                        let in_mouth = exp(-dot(rel, rel) / max(0.50 * R * R, 0.06));
                        let above_m  = smoothstep(-0.95 * R, 0.10 * R, rel.y);

                        if (cavity > 0.02 || p_pos > 0.05 || up_vel > 0.8 || in_mouth > 0.08) {
                            let p_log = asinh(p_pos * 2.6) * (1.0 / 2.6);
                            let p_vis = min(p_log * (1.0 / 1.45), 1.0);
                            let spd   = select(0.0, sqrt(spd2), spd2 > 0.25);

                            let cav_dens = cavity * (0.45 + 1.35 * smoothstep(0.05, 0.85, p_log) + 0.45 * smoothstep(0.8, 5.5, spd));

                            let rise_drive = in_col * above_m * (
                                smoothstep(0.06, 0.85, p_log) * 0.95 +
                                smoothstep(0.9, 5.5, up_vel) * 0.80 +
                                in_mouth * smoothstep(0.22, 0.90, aux.r) * 0.50 * min(str, 2.0)
                            );
                            var bub_dens: f32 = 0.0;
                            var sparkle: f32  = 0.0;
                            if (rise_drive > 0.02) {
                                if (MOBILE_FAST_SPEC != 0u) {
                                    let bp = vec3<f32>(p_u.x * 6.5, p_u.y * 5.2 - sim_t * 10.5, p_u.z * 6.5);
                                    let clus = smoothstep(0.35, 0.85, 0.5 + 0.5 * sin(bp.x + sin(bp.y)) * cos(bp.z - bp.y * 0.7));
                                    sparkle  = clus * clus * 0.55;
                                    bub_dens = rise_drive * (0.32 + 0.95 * clus + 0.45 * sparkle);
                                } else {
                                    let n_bub  = noise3(vec3<f32>(p_u.x * 7.2,  p_u.y * 5.6  - sim_t * 10.5, p_u.z * 7.2));
                                    let n_fine = noise3(vec3<f32>(p_u.x * 15.5, p_u.y * 13.0 - sim_t * 16.0, p_u.z * 15.5));
                                    let clus   = smoothstep(0.42, 0.78, n_bub);
                                    sparkle    = smoothstep(0.68, 0.92, n_fine) * clus;
                                    bub_dens   = rise_drive * (0.30 + 0.95 * clus + 0.55 * sparkle);
                                }
                            }

                            let total_u = cav_dens + bub_dens;
                            if (total_u > 0.004) {
                                let sub_d = max(t_u - t_fluid, 0.0);
                                let beer  = exp(-vec3<f32>(0.34, 0.11, 0.045) * sub_d);

                                let press_col = airPressureColor(max(p_vis, 0.18)) * (1.15 + 0.45 * p_vis);
                                let bub_col   = mix(vec3<f32>(0.58, 0.94, 1.00), vec3<f32>(1.00, 0.96, 0.86),
                                                    0.42 + 0.45 * sparkle + 0.25 * p_vis) * (1.28 + 0.50 * sparkle);
                                let w_cav     = cav_dens / max(total_u, 1.0e-4);
                                let emit_u    = mix(bub_col, press_col, clamp(w_cav * 0.78 + p_vis * 0.22, 0.0, 0.85)) * beer;

                                let alpha  = 1.0 - exp(-total_u * u_dt_op);
                                let remain = max(max_alpha - accum_alpha, 0.0);
                                let step_a = min((1.0 - accum_alpha) * alpha, remain);
                                accum_col   += emit_u * step_a;
                                accum_alpha += step_a;
                            }
                        }
                    }
                }

                t_u   += u_dt;
                p_u   += dp_u;
                uvw_u += duvw_u;
            }
        }
    }

    textureStore(img_air_ray, hpix, vec4<f32>(accum_col, accum_alpha));
}
