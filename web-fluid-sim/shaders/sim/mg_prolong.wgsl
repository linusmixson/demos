// =============================================================================
// 6c. mg_prolong.wgsl (+sim_physics)
// Strict same-phase trilinear coarse-to-fine correction prolongation via 6x6x4 LDS
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:                SimPush;
@group(0) @binding(2) var<storage, read_write> grid_pressure:     array<f32>;
@group(0) @binding(3) var<storage, read>       grid_pressure_rhs: array<u32>;
@group(0) @binding(4) var<storage, read_write> mg_p_coarse:       array<f32>;
@group(0) @binding(5) var<storage, read_write> mg_rhs_coarse:     array<u32>;

var<workgroup> sh_cp:  array<f32, 144>;
var<workgroup> sh_cir: array<f32, 144>;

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

fn cShIdx(lc: vec3<i32>) -> u32 {
    return u32(lc.x + 6 * (lc.y + 6 * lc.z));
}

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_index) lid: u32
) {
    let fine_level   = pc.pass_param;
    let coarse_level = fine_level + 1;
    let fdim         = mgDim(fine_level);
    let cdim         = mgDim(coarse_level);

    let fbase = vec3<i32>(wid) * vec3<i32>(8, 8, 4);
    let cbase = fbase / 2;

    if (lid < 144u) {
        let lx = i32(lid % 6u);
        let ly = i32((lid / 6u) % 6u);
        let lz = i32(lid / 36u);
        let cc = clamp(cbase + vec3<i32>(lx - 1, ly - 1, lz - 1), vec3<i32>(0), cdim - vec3<i32>(1));
        let ci = mgIdx(coarse_level, cc);
        sh_cp[lid]  = mg_p_coarse[ci];
        sh_cir[lid] = unpackF16x2(mg_rhs_coarse[ci]).y;
    }
    workgroupBarrier();

    let fc = vec3<i32>(gid);
    if (!all(fc < fdim)) { return; }

    let fine_ir = mgLoadRhsIR(fine_level, fdim, fc).y;
    if (fine_ir <= 0.0) { return; }

    let self_air = (fine_ir > 10.0);

    let cg = 0.5 * vec3<f32>(fc) - 0.25;
    let cb = clamp(vec3<i32>(floor(cg)), vec3<i32>(0), cdim - vec3<i32>(2));
    let f  = clamp(cg - vec3<f32>(cb), vec3<f32>(0.0), vec3<f32>(1.0));

    let lb = clamp(cb - cbase + vec3<i32>(1), vec3<i32>(0), vec3<i32>(4, 4, 2));
    let b0 = cShIdx(lb);

    let wx0 = 1.0 - f.x; let wx1 = f.x;
    let wy0 = 1.0 - f.y; let wy1 = f.y;
    let wz0 = 1.0 - f.z; let wz1 = f.z;

    let w00 = wx0 * wy0; let w10 = wx1 * wy0;
    let w01 = wx0 * wy1; let w11 = wx1 * wy1;

    var corr_sum: f32 = 0.0;
    var w_sum:    f32 = 0.0;

    // Fully unrolled 8-corner register-only strict same-phase prolongation (zero local var arrays!)
    {
        let off = b0; let wt = w00 * wz0; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 1u; let wt = w10 * wz0; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 6u; let wt = w01 * wz0; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 7u; let wt = w11 * wz0; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 36u; let wt = w00 * wz1; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 37u; let wt = w10 * wz1; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 42u; let wt = w01 * wz1; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }
    {
        let off = b0 + 43u; let wt = w11 * wz1; let cir = sh_cir[off]; let ca = abs(cir);
        if (ca > 0.0 && ((ca > 10.0) == self_air)) { corr_sum += wt * select(sh_cp[off], 0.0, cir < 0.0); w_sum += wt; }
    }

    if (w_sum > 1.0e-6) {
        let p_old = mgLoadP(fine_level, fdim, fc);
        let p_new = clamp(p_old + (corr_sum / w_sum), -MAX_PRESSURE, MAX_PRESSURE);
        mgStoreP(fine_level, fdim, fc, p_new);
    }
}
