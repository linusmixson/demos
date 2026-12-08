// =============================================================================
// 5. pressure_divergence.wgsl (+sim_physics)
// 10x10x6 axial-halo LDS divergence + cavitation void suppression (with submerged
// AIR BLOWER exemption) + volumetric barometric air source/sink
// =============================================================================

@group(0) @binding(1) var<storage, read>       grid_fluid_vel:    array<vec2<u32>>;
@group(0) @binding(2) var<storage, read>       grid_air_curr:     array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_mac_old:      array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> grid_pressure:     array<f32>;
@group(0) @binding(5) var<storage, read_write> grid_pressure_rhs: array<u32>;

// 10x10x6 halo-padded LDS tiles = 600 cells * 16 B = 9,600 B LDS
var<workgroup> sh_fv: array<vec2<u32>, 600>;
var<workgroup> sh_av: array<vec2<u32>, 600>;

fn shIdx(lc: vec3<i32>) -> u32 {
    return u32(lc.x + 10 * (lc.y + 10 * lc.z));
}

fn axialHaloCoord(lid: u32) -> vec3<i32> {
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

fn vecAxis(v: vec4<f32>, axis: i32) -> f32 {
    if (axis == 0) { return v.x; }
    if (axis == 1) { return v.y; }
    return v.z;
}

fn computeFaceVelWithSelf(
    fa: vec4<f32>,
    aa: vec4<f32>,
    phi_a: f32,
    a_fluid: bool,
    sb: u32,
    axis: i32,
    coup: f32
) -> f32 {
    let fb = unpackF16x4(sh_fv[sb]);
    if (fb.w < 0.0) { return 0.0; }

    let phi_b   = min(fb.w, 1.0);
    let b_fluid = (phi_b > 0.08);

    if (a_fluid && b_fluid) {
        return (phi_a * vecAxis(fa, axis) + phi_b * vecAxis(fb, axis)) / max(phi_a + phi_b, 1.0e-4);
    }

    if (a_fluid) {
        let ab = unpackF16x4(sh_av[sb]);
        let wa = max(mix(RHO_AIR, RHO_WATER, phi_a), 0.15);
        let wb = RHO_AIR * coup;
        return (wa * vecAxis(fa, axis) + wb * vecAxis(ab, axis)) / (wa + wb);
    }

    if (b_fluid) {
        let wa = RHO_AIR * coup;
        let wb = max(mix(RHO_AIR, RHO_WATER, phi_b), 0.15);
        return (wa * vecAxis(aa, axis) + wb * vecAxis(fb, axis)) / (wa + wb);
    }

    let ab = unpackF16x4(sh_av[sb]);
    return 0.5 * (vecAxis(aa, axis) + vecAxis(ab, axis));
}

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>,
    @builtin(local_invocation_index) lid: u32
) {
    let base = vec3<i32>(wid) * vec3<i32>(8, 8, 4);
    let lt   = vec3<i32>(lid3);
    let c    = base + lt;
    let si   = shIdx(lt + vec3<i32>(1));

    let solid_sentinel = packF16x4(vec4<f32>(0.0, 0.0, 0.0, -1.0));

    if (inGrid(c) && !isSolidCell(c, sim.scenario_id)) {
        let gi = gridIdx(c);
        let fv_in = grid_fluid_vel[gi];
        sh_fv[si] = fv_in;
        if (unpack2x16float(fv_in.y).y > 0.08) {
            sh_av[si] = vec2<u32>(0u);
        } else {
            sh_av[si] = grid_air_curr[gi];
        }
    } else {
        sh_fv[si] = solid_sentinel;
        sh_av[si] = vec2<u32>(0u);
    }

    let hlc = axialHaloCoord(lid);
    let hgc = base + hlc - vec3<i32>(1);
    let hsi = shIdx(hlc);
    if (inGrid(hgc) && !isSolidCell(hgc, sim.scenario_id)) {
        let gi = gridIdx(hgc);
        let fv_in = grid_fluid_vel[gi];
        sh_fv[hsi] = fv_in;
        if (unpack2x16float(fv_in.y).y > 0.08) {
            sh_av[hsi] = vec2<u32>(0u);
        } else {
            sh_av[hsi] = grid_air_curr[gi];
        }
    } else {
        sh_fv[hsi] = solid_sentinel;
        sh_av[hsi] = vec2<u32>(0u);
    }
    workgroupBarrier();

    if (!inGrid(c)) { return; }

    let idx   = gridIdx(c);
    let fv    = unpackF16x4(sh_fv[si]);
    if (fv.w < 0.0) {
        grid_mac_old[idx]      = packF16x4(vec4<f32>(0.0, 0.0, 0.0, CELL_SOLID));
        grid_pressure_rhs[idx] = packF16x2(vec2<f32>(0.0, 0.0));
        grid_pressure[idx]     = 0.0;
        return;
    }

    let coup     = clamp(sim.air_coupling_strength, 0.0, 2.0);
    let raw_phi  = fv.w;
    let phi      = min(raw_phi, 1.0);
    let is_fluid = (phi > 0.08);
    var av       = vec4<f32>(0.0);
    if (!is_fluid) {
        av = unpackF16x4(sh_av[si]);
    }
    let dp_adv   = av.w;
    let ctype    = select(CELL_AIR, CELL_FLUID, is_fluid);

    let u_xm = computeFaceVelWithSelf(fv, av, phi, is_fluid, si - 1u,   0, coup);
    let v_ym = computeFaceVelWithSelf(fv, av, phi, is_fluid, si - 10u,  1, coup);
    let w_zm = computeFaceVelWithSelf(fv, av, phi, is_fluid, si - 100u, 2, coup);

    grid_mac_old[idx] = packF16x4(vec4<f32>(u_xm, v_ym, w_zm, ctype));

    // Vented atmospheric boundary air cell: inv_rho = -INV_RHO_AIR (Dirichlet p = 0)
    if (!is_fluid && isVentedAirCell(c, sim.scenario_id)) {
        grid_pressure_rhs[idx] = packF16x2(vec2<f32>(0.0, -INV_RHO_AIR));
        grid_pressure[idx]     = 0.0;
        return;
    }

    // Sub-grid numerical cavitation void suppression (exempt near active submerged AIR BLOWER!)
    if (!is_fluid) {
        var near_blower = false;
        if (sim.tool_params.y != 0u && sim.tool_vel_strength.w > 1.0e-4 &&
            effectiveToolMode(sim.tool_params.x, sim.tool_params.z) == TOOL_AIRJET) {
            let pos_c = cellCenter(c);
            let R_b   = max(sim.tool_pos_radius.w, 0.20);
            let jdir  = -apertureUpAxis(TOOL_AIRJET, sim.tool_vel_strength.xyz);
            let mrel  = pos_c - (sim.tool_pos_radius.xyz + jdir * (0.22 * R_b));
            let r_ex  = R_b * 1.50;
            let in_cav   = (dot(mrel, mrel) < r_ex * r_ex);
            let in_plume = (mrel.y > -0.20 * R_b && mrel.y < 2.6 * R_b &&
                            dot(mrel.xz, mrel.xz) < (1.15 * R_b) * (1.15 * R_b));
            near_blower = in_cav || in_plume;
        }

        if (!near_blower) {
            var fluid_nb: i32 = 0;
            var solid_nb: i32 = 0;
            var nw: f32;
            nw = unpack2x16float(sh_fv[si - 1u].y).y;   if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }
            nw = unpack2x16float(sh_fv[si + 1u].y).y;   if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }
            nw = unpack2x16float(sh_fv[si - 10u].y).y;  if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }
            nw = unpack2x16float(sh_fv[si + 10u].y).y;  if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }
            nw = unpack2x16float(sh_fv[si - 100u].y).y; if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }
            nw = unpack2x16float(sh_fv[si + 100u].y).y; if (nw < 0.0) { solid_nb += 1; } else if (nw > 0.08) { fluid_nb += 1; }

            if (fluid_nb >= 4 || (fluid_nb >= 3 && (fluid_nb + solid_nb) >= 5)) {
                grid_pressure_rhs[idx] = packF16x2(vec2<f32>(0.0, -INV_RHO_AIR));
                grid_pressure[idx]     = 0.0;
                return;
            }
        }
    }

    let rho     = select(RHO_AIR, RHO_WATER, is_fluid);
    let inv_rho = 1.0 / rho;

    let u_xp = computeFaceVelWithSelf(fv, av, phi, is_fluid, si + 1u,   0, coup);
    let v_yp = computeFaceVelWithSelf(fv, av, phi, is_fluid, si + 10u,  1, coup);
    let w_zp = computeFaceVelWithSelf(fv, av, phi, is_fluid, si + 100u, 2, coup);

    var div_u = (u_xp - u_xm + v_yp - v_ym + w_zp - w_zm) * INV_CELL_SIZE;

    let dt_safe = max(sim.dt, 1.0e-4);
    if (is_fluid && raw_phi > 1.55) {
        let excess = clamp(raw_phi - 1.55, 0.0, 0.6);
        div_u -= 0.025 * excess / dt_safe;
    }

    // True Volumetric Air Mass Source (AIR BLOWER) / Sink (AIR VACUUM)
    if (sim.tool_params.y != 0u && sim.tool_vel_strength.w > 1.0e-4) {
        let eff_tool = effectiveToolMode(sim.tool_params.x, sim.tool_params.z);
        if (eff_tool == TOOL_AIRJET && (!is_fluid || raw_phi < 0.65)) {
            let pos   = cellCenter(c);
            let R     = max(sim.tool_pos_radius.w, 0.20);
            let jdir  = -apertureUpAxis(TOOL_AIRJET, sim.tool_vel_strength.xyz);
            let tpos  = sim.tool_pos_radius.xyz + select(vec3<f32>(0.0), jdir * (0.22 * R), is_fluid);
            let str   = clamp(sim.tool_vel_strength.w, 0.0, 3.0);
            let r_src = R * 0.95;
            let rel   = pos - tpos;
            let r2    = dot(rel, rel);
            if (r2 < r_src * r_src) {
                let r = sqrt(r2);
                let w = smoothstep(r_src, 0.0, r) * (0.40 + 0.60 * exp(-r2 / (0.35 * R * R)));
                if (!is_fluid) {
                    let headroom = clamp(1.0 - dp_adv / 28.0, 0.0, 1.0);
                    div_u -= 95.0 * str * w * headroom;
                } else {
                    let bub_w = clamp(1.0 - raw_phi / 0.65, 0.0, 1.0);
                    div_u -= 48.0 * str * w * bub_w;
                }
            }
        } else if (eff_tool == TOOL_AIR_VAC && !is_fluid) {
            let pos   = cellCenter(c);
            let tpos  = sim.tool_pos_radius.xyz;
            let R     = max(sim.tool_pos_radius.w, 0.20);
            let str   = clamp(sim.tool_vel_strength.w, 0.0, 3.0);
            let r_src = R * 0.90;
            let rel   = pos - tpos;
            let r2    = dot(rel, rel);
            if (r2 < r_src * r_src) {
                let r = sqrt(r2);
                let w = smoothstep(r_src, 0.0, r) * (0.40 + 0.60 * exp(-r2 / (0.35 * R * R)));
                let headroom = clamp(1.0 + dp_adv / 24.0, 0.0, 1.0);
                div_u += 95.0 * str * w * headroom;
            }
        }
    }

    let beta_diag = select(airBetaAtLevel(0, dt_safe), 0.0, is_fluid);
    var rhs = -(CELL_SIZE * CELL_SIZE / dt_safe) * div_u + beta_diag * dp_adv;
    rhs = clamp(rhs, -60000.0, 60000.0);

    grid_pressure_rhs[idx] = packF16x2(vec2<f32>(rhs, inv_rho));

    if (!is_fluid) {
        grid_pressure[idx] = clamp(dp_adv, -MAX_PRESSURE, MAX_PRESSURE);
    } else {
        grid_pressure[idx] = clamp(grid_pressure[idx] * 0.97, -MAX_PRESSURE, MAX_PRESSURE);
    }
}
