// =============================================================================
// 6a. mg_smooth.wgsl (+sim_physics)
// 10x10x6 axial-halo LDS branchless 6-FMA Red-Black Gauss-Seidel / SOR smoother
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:                SimPush;
@group(0) @binding(2) var<storage, read_write> grid_pressure:     array<f32>;
@group(0) @binding(3) var<storage, read>       grid_pressure_rhs: array<u32>;
@group(0) @binding(4) var<storage, read_write> mg_p_coarse:       array<f32>;
@group(0) @binding(5) var<storage, read_write> mg_rhs_coarse:     array<u32>;

// 10x10x6 halo-padded shared tile = 600 cells (4.8 KB total LDS)
var<workgroup> sh_p:  array<f32, 600>;
var<workgroup> sh_ir: array<f32, 600>;

fn mgLoadP(level: i32, dim: vec3<i32>, c: vec3<i32>) -> f32 {
    let local_idx = u32(c.x) + u32(dim.x) * (u32(c.y) + u32(dim.y) * u32(c.z));
    if (level == 0) { return grid_pressure[local_idx]; }
    return mg_p_coarse[mgOffset(level) + local_idx];
}

fn mgStoreP(level: i32, dim: vec3<i32>, c: vec3<i32>, val: f32) {
    let local_idx = u32(c.x) + u32(dim.x) * (u32(c.y) + u32(dim.y) * u32(c.z));
    if (level == 0) { grid_pressure[local_idx] = val; }
    else { mg_p_coarse[mgOffset(level) + local_idx] = val; }
}

fn mgLoadRhsIR(level: i32, dim: vec3<i32>, c: vec3<i32>) -> vec2<f32> {
    let local_idx = u32(c.x) + u32(dim.x) * (u32(c.y) + u32(dim.y) * u32(c.z));
    if (level == 0) { return unpackF16x2(grid_pressure_rhs[local_idx]); }
    return unpackF16x2(mg_rhs_coarse[mgOffset(level) + local_idx]);
}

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

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>,
    @builtin(local_invocation_index) lid: u32
) {
    let level      = pc.pass_param;
    let num_sweeps = max(pc.iter_idx, 1);
    let dim        = mgDim(level);
    let base       = vec3<i32>(wid) * vec3<i32>(8, 8, 4);

    let lt        = vec3<i32>(lid3);
    let gc        = base + lt;
    let in_bounds = all(gc < dim);
    let si        = shIdx(lt + vec3<i32>(1));

    var my_rhs: f32 = 0.0;
    var my_ir:  f32 = 0.0;
    if (in_bounds) {
        let rir   = mgLoadRhsIR(level, dim, gc);
        sh_p[si]  = mgLoadP(level, dim, gc);
        sh_ir[si] = rir.y;
        my_rhs    = rir.x;
        my_ir     = rir.y;
    } else {
        sh_p[si]  = 0.0;
        sh_ir[si] = 0.0;
    }

    let hlc = axialHaloCoord(lid);
    let hgc = base + hlc - vec3<i32>(1);
    let hsi = shIdx(hlc);
    if (all(hgc >= vec3<i32>(0)) && all(hgc < dim)) {
        sh_p[hsi]  = mgLoadP(level, dim, hgc);
        sh_ir[hsi] = mgLoadRhsIR(level, dim, hgc).y;
    } else {
        sh_p[hsi]  = 0.0;
        sh_ir[hsi] = 0.0;
    }
    workgroupBarrier();

    let is_active = in_bounds && (my_ir > 0.0);
    let my_parity = (gc.x + gc.y + gc.z) & 1;

    var w0: f32 = 0.0; var w1: f32 = 0.0;
    var w2: f32 = 0.0; var w3: f32 = 0.0;
    var w4: f32 = 0.0; var w5: f32 = 0.0;

    if (is_active) {
        let self_air = (my_ir > 10.0);
        let coup     = clamp(sim.air_coupling_strength, 0.0, 2.0);
        var diag     = select(0.0, airBetaAtLevel(level, sim.dt), self_air);

        var nb_ir: f32; var nb_abs: f32; var ir_f: f32; var eff: f32;

        nb_ir = sh_ir[si - 1u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w0 = ir_f * eff;
        }
        nb_ir = sh_ir[si + 1u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w1 = ir_f * eff;
        }
        nb_ir = sh_ir[si - 10u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w2 = ir_f * eff;
        }
        nb_ir = sh_ir[si + 10u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w3 = ir_f * eff;
        }
        nb_ir = sh_ir[si - 100u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w4 = ir_f * eff;
        }
        nb_ir = sh_ir[si + 100u]; nb_abs = abs(nb_ir);
        if (nb_abs > 0.0) {
            ir_f = (2.0 * my_ir * nb_abs) / (my_ir + nb_abs);
            diag += ir_f;
            eff = select(select(1.0, coup, self_air != (nb_abs > 10.0)), 0.0, nb_ir < 0.0);
            w5 = ir_f * eff;
        }

        let inv_diag = select(0.0, 1.0 / diag, diag > 1.0e-8);
        w0     *= inv_diag;
        w1     *= inv_diag;
        w2     *= inv_diag;
        w3     *= inv_diag;
        w4     *= inv_diag;
        w5     *= inv_diag;
        my_rhs *= inv_diag;
    }

    let omega  = select(clamp(min(pc.sor_omega, 1.40), 1.0, 1.40), 1.0, level < 3);
    let do_sor = (level == 3 && omega > 1.001);

    for (var sw: i32 = 0; sw < num_sweeps; sw = sw + 1) {
        if (is_active && my_parity == 0) {
            let p_gs = my_rhs
                     + w0 * sh_p[si - 1u]   + w1 * sh_p[si + 1u]
                     + w2 * sh_p[si - 10u]  + w3 * sh_p[si + 10u]
                     + w4 * sh_p[si - 100u] + w5 * sh_p[si + 100u];
            let p_new = select(p_gs, mix(sh_p[si], p_gs, omega), do_sor);
            sh_p[si] = clamp(p_new, -MAX_PRESSURE, MAX_PRESSURE);
        }
        workgroupBarrier();

        if (is_active && my_parity == 1) {
            let p_gs = my_rhs
                     + w0 * sh_p[si - 1u]   + w1 * sh_p[si + 1u]
                     + w2 * sh_p[si - 10u]  + w3 * sh_p[si + 10u]
                     + w4 * sh_p[si - 100u] + w5 * sh_p[si + 100u];
            let p_new = select(p_gs, mix(sh_p[si], p_gs, omega), do_sor);
            sh_p[si] = clamp(p_new, -MAX_PRESSURE, MAX_PRESSURE);
        }
        if (sw + 1 < num_sweeps) {
            workgroupBarrier();
        }
    }

    if (is_active) {
        mgStoreP(level, dim, gc, sh_p[si]);
    }
}
