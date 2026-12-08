// =============================================================================
// 9. sort_hist.wgsl (common only)
// Periodic GPU Spatial Binning Pass 1: Z-slab-major bin histogram
// =============================================================================

@group(0) @binding(0) var<uniform>             sim:         SimUBO;
@group(0) @binding(1) var<uniform>             pc:          SimPush;
@group(0) @binding(2) var<storage, read>       pos_aux:     array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> sort_counts: array<atomic<u32>>;

fn particleBin(packedPos: vec2<u32>, shift: u32) -> u32 {
    let bx_dim = GRID_X >> shift;
    let by_dim = GRID_Y >> shift;
    let bz_dim = GRID_Z >> shift;

    let qx = packedPos.x & POS_MASK.x;
    let bx = (qx * bx_dim) >> 20u;
    let by = (packedPos.y >> shift) & (by_dim - 1u);
    let bz = (packedPos.y >> (19u + shift)) & (bz_dim - 1u);
    return bx + bx_dim * (by + by_dim * bz);
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let id = particleGlobalId(gid);
    if (id >= sim.num_particles) { return; }

    let shift = u32(pc.pass_param);
    let b = particleBin(pos_aux[id], shift);
    atomicAdd(&sort_counts[b], 1u);
}
