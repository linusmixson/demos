// =============================================================================
// 6b. mg_restrict.wgsl (+sim_physics)
// Strict phase-separated residual restriction with packed f16x2 sh_ir (19.44 KB LDS)
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:                SimPush;
@group(0) @binding(2) var<storage, read_write> grid_pressure:     array<f32>;
@group(0) @binding(3) var<storage, read>       grid_pressure_rhs: array<u32>;
@group(0) @binding(4) var<storage, read_write> mg_p_coarse:       array<f32>;
@group(0) @binding(5) var<storage, read_write> mg_rhs_coarse:     array<u32>;

// 18x18x10 = 3,240 cells: 3240 * 4B + 1620 * 4B = 19,440 B (19.44 KB LDS)
var<workgroup> sh_p:       array<f32, 3240>;
var<workgroup> sh_ir_pair: array<u32, 1620>;

fn mgLoadP(level: i32, dim: vec3<i32>, c: vec3<i32>) -> f32 {
    let local_idx = u32(c.x) + u32(dim.x) * (u32(c.y) + u32(dim.y) * u32(c.z));
    if (level == 0) { return grid_pressure[local_idx]; }
    return mg_p_coarse[mgOffset(level) + local_idx];
}

fn mgLoadRhsIR(level: i32, dim: vec3<i32>, c: vec3<i32>) -> vec2<f32> {
    let local_idx = u32(c.x) + u32(dim.x) * (u32(c.y) + u32(dim.y) * u32(c.z));
    if (level == 0) { return unpackF16x2(grid_pressure_rhs[local_idx]); }
    return unpackF16x2(mg_rhs_coarse[mgOffset(level) + local_idx]);
}

fn shIdx(lc: vec3<i32>) -> u32 {
    return u32(lc.x + 18 * (lc.y + 18 * lc.z));
}

fn loadShIr(idx: u32) -> f32 {
    let v = unpackF16x2(sh_ir_pair[idx >> 1u]);
    return select(v.x, v.y, (idx & 1u) != 0u);
}

fn decodeTileCoord(s: u32, fbase: vec3<i32>) -> vec3<i32> {
    let lz  = (s * 12946u) >> 22u;   // exact s / 324 for s < 3240
    let rem = s - lz * 324u;
    let ly  = (rem * 29128u) >> 19u; // exact rem / 18 for rem < 324
    let lx  = rem - ly * 18u;
    return fbase + vec3<i32>(i32(lx) - 1, i32(ly) - 1, i32(lz) - 1);
}

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>,
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_index) lid: u32
) {
    let coarse_level = pc.pass_param;
    let fine_level   = coarse_level - 1;
    let cdim         = mgDim(coarse_level);
    let fdim         = mgDim(fine_level);

    let cbase = vec3<i32>(wid) * vec3<i32>(8, 8, 4);
    let fbase = cbase * 2;

    // 1. Race-free cooperative pair load of 18x18x10 fine tile into 19.44 KB LDS
    for (var pair: u32 = lid; pair < 1620u; pair = pair + 256u) {
        let s0  = pair * 2u;
        let s1  = s0 + 1u;
        let fc0 = decodeTileCoord(s0, fbase);
        let fc1 = decodeTileCoord(s1, fbase);

        var ir0: f32 = 0.0;
        if (all(fc0 >= vec3<i32>(0)) && all(fc0 < fdim)) {
            sh_p[s0] = mgLoadP(fine_level, fdim, fc0);
            ir0      = mgLoadRhsIR(fine_level, fdim, fc0).y;
        } else {
            sh_p[s0] = 0.0;
        }

        var ir1: f32 = 0.0;
        if (all(fc1 >= vec3<i32>(0)) && all(fc1 < fdim)) {
            sh_p[s1] = mgLoadP(fine_level, fdim, fc1);
            ir1      = mgLoadRhsIR(fine_level, fdim, fc1).y;
        } else {
            sh_p[s1] = 0.0;
        }

        sh_ir_pair[pair] = packF16x2(vec2<f32>(ir0, ir1));
    }
    workgroupBarrier();

    let cc = vec3<i32>(gid);
    if (!all(cc < cdim)) { return; }

    let lt         = vec3<i32>(lid3);
    let beta_air_f = airBetaAtLevel(fine_level, sim.dt);
    let coup       = clamp(sim.air_coupling_strength, 0.0, 2.0);

    var any_vented    = false;
    var sum_r_fluid   = 0.0;
    var sum_rho_fluid = 0.0;
    var fluid_cnt     = 0.0;
    var sum_r_air     = 0.0;
    var air_cnt       = 0.0;

    // 2. Evaluate exact fine residual r_f = rhs_f - A_f p_f over 2x2x2 fine children (zero local var arrays!)
    for (var oz: i32 = 0; oz < 2; oz = oz + 1) {
        for (var oy: i32 = 0; oy < 2; oy = oy + 1) {
            for (var ox: i32 = 0; ox < 2; ox = ox + 1) {
                let fc = cc * 2 + vec3<i32>(ox, oy, oz);
                let lc = lt * 2 + vec3<i32>(ox + 1, oy + 1, oz + 1);
                let si = shIdx(lc);

                let my_ir = loadShIr(si);
                if (my_ir < 0.0) {
                    any_vented = true;
                    continue;
                }
                if (my_ir <= 0.0) {
                    continue;
                }

                let my_p     = sh_p[si];
                let my_rhs   = mgLoadRhsIR(fine_level, fdim, fc).x;
                let self_air = (my_ir > 10.0);

                var diag   = select(0.0, beta_air_f, self_air);
                var sum_nb = 0.0;

                {
                    let ni = si - 1u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }
                {
                    let ni = si + 1u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }
                {
                    let ni = si - 18u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }
                {
                    let ni = si + 18u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }
                {
                    let ni = si - 324u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }
                {
                    let ni = si + 324u; let nb_ir = loadShIr(ni); let nb_abs = abs(nb_ir);
                    if (nb_abs > 0.0) {
                        let ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
                        var p_nb = select(sh_p[ni], 0.0, nb_ir < 0.0);
                        if (self_air != (nb_abs > 10.0)) { p_nb *= coup; }
                        diag += ir_f; sum_nb += ir_f * p_nb;
                    }
                }

                let r_f = my_rhs - (diag * my_p - sum_nb);
                if (self_air) {
                    sum_r_air += r_f;
                    air_cnt   += 1.0;
                } else {
                    sum_r_fluid   += r_f;
                    sum_rho_fluid += 1.0 / my_ir;
                    fluid_cnt     += 1.0;
                }
            }
        }
    }

    let cidx = mgIdx(coarse_level, cc);
    mg_p_coarse[cidx] = 0.0;

    if (any_vented) {
        mg_rhs_coarse[cidx] = packF16x2(vec2<f32>(0.0, -INV_RHO_AIR));
    } else if (fluid_cnt == 0.0 && air_cnt == 0.0) {
        mg_rhs_coarse[cidx] = packF16x2(vec2<f32>(0.0, 0.0));
    } else if (fluid_cnt >= air_cnt) {
        let rhs_c = clamp(0.5 * sum_r_fluid, -60000.0, 60000.0);
        let ir_c  = fluid_cnt / max(sum_rho_fluid, 1.0e-6);
        mg_rhs_coarse[cidx] = packF16x2(vec2<f32>(rhs_c, ir_c));
    } else {
        let rhs_c = clamp(0.5 * sum_r_air, -60000.0, 60000.0);
        mg_rhs_coarse[cidx] = packF16x2(vec2<f32>(rhs_c, INV_RHO_AIR));
    }
}
