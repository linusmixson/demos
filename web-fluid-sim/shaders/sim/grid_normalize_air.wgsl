// =============================================================================
// 4. grid_normalize_air.wgsl (+sim_physics)
// Fused P2G clear + fluid velocity normalization + Aperture solid-body fluid/air
// displacement + adaptive RK1/RK2 semi-Lagrangian air advection & scenario drivers
// =============================================================================

@group(0) @binding(1) var<storage, read_write> p2g_accum:      array<i32>;
@group(0) @binding(2) var<storage, read_write> grid_fluid_vel: array<vec2<u32>>;
@group(0) @binding(3) var<storage, read>       grid_air_prev:  array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> grid_air_curr:  array<vec2<u32>>;

fn sampleAirPrev(world_pos: vec3<f32>) -> vec4<f32> {
    let g = (world_pos - DOMAIN_MIN) * INV_CELL_SIZE - 0.5;
    let b = clamp(vec3<i32>(floor(g)), vec3<i32>(0), GRID_DIM - vec3<i32>(2));
    let f = clamp(g - vec3<f32>(b), vec3<f32>(0.0), vec3<f32>(1.0));

    let sy = GRID_X;
    let sz = GRID_X * GRID_Y;
    let i000 = gridIdx(b);

    let c000 = unpackF16x4(grid_air_prev[i000]);
    let c100 = unpackF16x4(grid_air_prev[i000 + 1u]);
    let c010 = unpackF16x4(grid_air_prev[i000 + sy]);
    let c110 = unpackF16x4(grid_air_prev[i000 + sy + 1u]);

    let i001 = i000 + sz;
    let c001 = unpackF16x4(grid_air_prev[i001]);
    let c101 = unpackF16x4(grid_air_prev[i001 + 1u]);
    let c011 = unpackF16x4(grid_air_prev[i001 + sy]);
    let c111 = unpackF16x4(grid_air_prev[i001 + sy + 1u]);

    let c00 = mix(c000, c100, f.x);
    let c10 = mix(c010, c110, f.x);
    let c01 = mix(c001, c101, f.x);
    let c11 = mix(c011, c111, f.x);
    return mix(mix(c00, c10, f.y), mix(c01, c11, f.y), f.z);
}

@compute @workgroup_size(8, 8, 4)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let c = vec3<i32>(gid);
    if (!inGrid(c)) { return; }

    let idx = gridIdx(c);
    let off = 4u * idx;

    // Fused P2G read + conditional in-place zeroing (skips ~65% empty air DRAM writes!)
    let im  = p2g_accum[off + 0u];
    let ipx = p2g_accum[off + 1u];
    let ipy = p2g_accum[off + 2u];
    let ipz = p2g_accum[off + 3u];

    if ((im | ipx | ipy | ipz) != 0) {
        p2g_accum[off + 0u] = 0;
        p2g_accum[off + 1u] = 0;
        p2g_accum[off + 2u] = 0;
        p2g_accum[off + 3u] = 0;
    }

    if (isSolidCell(c, sim.scenario_id)) {
        grid_fluid_vel[idx] = vec2<u32>(0u);
        grid_air_curr[idx]  = vec2<u32>(0u);
        return;
    }

    // 1. Normalize fluid velocity & raw volume fraction (mass divided by GRID_VOL_RATIO in p2g.wgsl)
    let mass      = f32(max(im, 0)) / P2G_MASS_SCALE;
    let rest_mass = scenarioRestMass(sim.scenario_id, 8000000u) / GRID_VOL_RATIO;
    let raw_phi   = clamp(mass / rest_mass, 0.0, 4.0);

    let pos          = cellCenter(c);
    let tool_on      = (sim.tool_params.y != 0u);
    let eff_tool     = select(0u, effectiveToolMode(sim.tool_params.x, sim.tool_params.z), tool_on);
    let has_aperture = tool_on && isApertureHardwareTool(eff_tool);

    var u_fluid = vec3<f32>(0.0);
    if (mass > 1.0e-4) {
        let inv_denom = 1.0 / (P2G_MOM_SCALE * mass);
        u_fluid = vec3<f32>(f32(ipx), f32(ipy), f32(ipz)) * inv_denom;
        u_fluid.y += sim.gravity * sim.dt;
        if (tool_on) {
            u_fluid += computeInteractiveFluidImpulse(pos, u_fluid, sim.dt);
            if (has_aperture) {
                let ap_rig = buildApertureBodyRig();
                if (aperturePointInBounds(ap_rig, pos, CELL_SIZE * 2.0)) {
                    let sdf = evalApertureBodySDF(ap_rig, pos);
                    if (sdf.d < CELL_SIZE * 1.5) {
                        let w_col  = smoothstep(CELL_SIZE * 1.5, -CELL_SIZE * 0.5, sdf.d);
                        let rel_vn = dot(u_fluid - sdf.v, sdf.n);
                        if (rel_vn < 0.0) {
                            u_fluid -= sdf.n * (rel_vn * (0.85 + 0.25 * w_col));
                        }
                        if (sdf.d < 0.0) {
                            u_fluid += sdf.n * min(-sdf.d * 12.0, 4.5);
                        }
                        u_fluid = mix(u_fluid, sdf.v, clamp(w_col * 0.22, 0.0, 0.28));
                    }
                }
            }
        }
        u_fluid = clampSpeed(u_fluid, MAX_PARTICLE_SPEED);
    }

    grid_fluid_vel[idx] = packF16x4(vec4<f32>(u_fluid, raw_phi));

    // Dead-work skip on fluid cells (exception: seed transitional bubbly cells near submerged AIR BLOWER)
    if (raw_phi > 0.08) {
        if (has_aperture && eff_tool == TOOL_AIRJET && raw_phi < 0.65) {
            let R_b  = max(sim.tool_pos_radius.w, 0.20);
            let jdir = -apertureUpAxis(TOOL_AIRJET, sim.tool_vel_strength.xyz);
            let mpos = sim.tool_pos_radius.xyz + jdir * (0.22 * R_b);
            let mrel = pos - mpos;
            let mr2  = dot(mrel, mrel);
            let r_b  = R_b * 1.35;
            if (mr2 < r_b * r_b) {
                let mr   = sqrt(mr2);
                let str  = clamp(sim.tool_vel_strength.w, 0.0, 3.0);
                let w    = smoothstep(r_b, 0.0, mr) * (1.0 - raw_phi / 0.65);
                let rad  = select(jdir, mrel / mr, mr > 1.0e-4);
                let u_b  = clampSpeed((rad * 0.55 + jdir * 0.45 + vec3<f32>(0.0, 0.75, 0.0)) * (11.0 * sqrt(max(str, 0.1))), MAX_AIR_SPEED);
                let dp_b = clamp(8.5 * str * w, 0.0, 26.0);
                grid_air_curr[idx] = packF16x4(vec4<f32>(u_b, dp_b));
            }
        }
        return;
    }

    // 2. Semi-Lagrangian air advection (exact-zero skip + calm-air RK1 + energetic RK2)
    let air0 = unpackF16x4(grid_air_prev[idx]);
    let air_spd2 = dot(air0.xyz, air0.xyz);
    var adv: vec4<f32>;
    if (air_spd2 == 0.0) {
        adv = air0;
    } else if (air_spd2 < 0.25) {
        let back_pos = clamp(pos - sim.dt * air0.xyz,
                             DOMAIN_MIN + vec3<f32>(CELL_SIZE),
                             DOMAIN_MAX - vec3<f32>(CELL_SIZE));
        if (isScenarioSolid(back_pos, sim.scenario_id)) { adv = air0; } else { adv = sampleAirPrev(back_pos); }
    } else {
        let mid_pos = clamp(pos - 0.5 * sim.dt * air0.xyz,
                            DOMAIN_MIN + vec3<f32>(CELL_SIZE),
                            DOMAIN_MAX - vec3<f32>(CELL_SIZE));
        let u_mid = sampleAirPrev(mid_pos).xyz;
        let back_pos = clamp(pos - sim.dt * u_mid,
                             DOMAIN_MIN + vec3<f32>(CELL_SIZE),
                             DOMAIN_MAX - vec3<f32>(CELL_SIZE));
        if (isScenarioSolid(back_pos, sim.scenario_id)) { adv = air0; } else { adv = sampleAirPrev(back_pos); }
    }

    var u_air = adv.xyz * exp(-0.45 * sim.dt);
    var dp    = adv.w   * exp(-0.65 * sim.dt);

    // 3. Scenario-specific physical air pressure / velocity drivers (rate-invariant across dt=1/120..1/55)
    if (sim.scenario_id == SCENARIO_DAM_CHAMBER) {
        if (pos.x < DAM_BAFFLE_MIN.x - 0.10 && pos.y > DOMAIN_MAX.y - 0.18) {
            dp *= exp(-61.3 * sim.dt); // 0.600 at dt=1/120
        }
    } else if (sim.scenario_id == SCENARIO_AIR_CANNON) {
        let rel = pos - CANNON_NOZZLE_POS;
        let along = dot(rel, CANNON_NOZZLE_DIR);
        let perp = rel - along * CANNON_NOZZLE_DIR;
        let r_perp = length(perp);
        let r_cone = CANNON_NOZZLE_RADIUS * (1.0 + 0.28 * max(along, 0.0));

        if (along > -0.18 && along < 0.72 && r_perp < r_cone) {
            let w_rad = smoothstep(r_cone, 0.0, r_perp);
            let w_len = smoothstep(-0.18, 0.06, along) * smoothstep(0.72, 0.22, along);
            let w = w_rad * w_len;

            let pulse = 0.72 + 0.28 * sin(sim.sim_time * 4.5);
            let swirl = cross(CANNON_NOZZLE_DIR, perp) * 4.5;
            let v_target = CANNON_NOZZLE_DIR * (28.0 * pulse) + swirl;
            let p_target = 6.8 * pulse;

            u_air = mix(u_air, v_target, clamp(dtBlend(w * 0.85, sim.dt), 0.0, 0.96));
            dp    = mix(dp,    p_target, clamp(dtBlend(w * 0.75, sim.dt), 0.0, 0.94));
        }

        let d_nozzle_xz = pos.xz - CANNON_NOZZLE_POS.xz;
        if (pos.y > DOMAIN_MAX.y - 0.14 && dot(d_nozzle_xz, d_nozzle_xz) > (1.75 * 1.75)) {
            dp *= exp(-51.7 * sim.dt); // 0.650 at dt=1/120
        }
    } else if (sim.scenario_id == SCENARIO_PRESSURE_DROP) {
        if (sim.sim_time < 0.22 && raw_phi < 0.25 && pos.y < 1.90) {
            let d_cav_xz = pos.xz - DROP_CAVITY_CENTER.xz;
            let r_cav    = DROP_CAVITY_RADIUS * 1.40;
            let r_xz2    = dot(d_cav_xz, d_cav_xz);
            if (r_xz2 < r_cav * r_cav) {
                let fade  = 1.0 - (sim.sim_time / 0.22);
                let w_cav = smoothstep(r_cav, 0.2, sqrt(r_xz2)) * fade;
                dp = max(dp, 12.5 * w_cav);
                u_air.y += 12.0 * w_cav * sim.dt;
            }
        }

        if (pos.y > DOMAIN_MAX.y - 0.48) {
            let w_top = smoothstep(DOMAIN_MAX.y - 0.48, DOMAIN_MAX.y - 0.10, pos.y);
            let phase = sim.sim_time * 5.2 - pos.x * 1.35;
            let z_mod = 0.85 + 0.15 * cos((pos.z - 2.0) * 0.6);
            let p_wave  = 4.2 * sin(phase) * z_mod;
            let vy_wave = -5.2 * cos(phase) * z_mod;
            let vx_wave =  3.0 * sin(phase) * z_mod;

            dp      = mix(dp,      p_wave,  clamp(dtBlend(w_top * 0.65, sim.dt), 0.0, 0.92));
            u_air.x = mix(u_air.x, vx_wave, clamp(dtBlend(w_top * 0.35, sim.dt), 0.0, 0.72));
            u_air.y = mix(u_air.y, vy_wave, clamp(dtBlend(w_top * 0.45, sim.dt), 0.0, 0.80));
        }
    }

    // 4. Interactive Air Blast
    if (sim.blast_pos_strength.w > 0.001) {
        let bpos = sim.blast_pos_strength.xyz;
        let bstr = sim.blast_pos_strength.w;
        let bdir_raw = sim.blast_dir_radius.xyz;
        let bdir_len = length(bdir_raw);
        let bdir = select(vec3<f32>(0.0, -1.0, 0.0), bdir_raw / bdir_len, bdir_len > 1.0e-4);
        let brad = max(sim.blast_dir_radius.w, 0.30);

        let rel   = pos - bpos;
        let r_max = brad * 1.6;
        let r2    = dot(rel, rel);
        if (r2 < r_max * r_max) {
            let dist = sqrt(r2);
            let w = smoothstep(r_max, 0.0, dist);
            let radial = select(bdir, rel / dist, dist > 1.0e-4);
            let v_blast = mix(bdir, radial, 0.25) * (30.0 * bstr);
            u_air = mix(u_air, v_blast,    clamp(dtBlend(w * 0.85, sim.dt), 0.0, 0.96));
            dp    = mix(dp,    9.0 * bstr, clamp(dtBlend(w * 0.80, sim.dt), 0.0, 0.95));
        }
    }

    // 5. Interactive 3D Tool + Aperture Solid-Body Air Parting / Bow-Wave Dipole
    if (tool_on) {
        applyInteractiveToolAir(pos, &u_air, &dp, sim.dt);

        if (has_aperture) {
            let ap_rig = buildApertureBodyRig();
            if (aperturePointInBounds(ap_rig, pos, CELL_SIZE * 3.5)) {
                let sdf      = evalApertureBodySDF(ap_rig, pos);
                let air_band = CELL_SIZE * 3.0;
                if (sdf.d < air_band) {
                    let w_air  = smoothstep(air_band, -CELL_SIZE * 0.5, sdf.d);
                    let rel_vn = dot(u_air - sdf.v, sdf.n);
                    if (rel_vn < 0.0) {
                        u_air -= sdf.n * (rel_vn * w_air);
                    }
                    u_air = mix(u_air, sdf.v, clamp(w_air * 0.72, 0.0, 0.85));
                    let vn_body   = dot(sdf.n, sdf.v);
                    let dipole_dp = clamp(vn_body * 1.35, -12.0, 12.0);
                    dp = mix(dp, dipole_dp, clamp(w_air * 0.78, 0.0, 0.88));
                }
            }
        }
    }

    grid_air_curr[idx] = packF16x4(vec4<f32>(
        clampSpeed(u_air, MAX_AIR_SPEED),
        clamp(dp, -MAX_PRESSURE, MAX_PRESSURE)
    ));
}
