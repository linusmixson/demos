// =============================================================================
// 12. sort_scatter.wgsl (common only)
// Pass 4 of 2-pass hierarchical spatial binning: block-relative raw uvec2 scatter
// =============================================================================

@group(0) @binding(0) var<uniform>             sim:             SimUBO;
@group(0) @binding(1) var<uniform>             pc:              SimPush;
@group(0) @binding(2) var<storage, read>       pos_in:          array<vec2<u32>>;
@group(0) @binding(3) var<storage, read>       vel_in:          array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> pos_out:         array<vec2<u32>>;
@group(0) @binding(5) var<storage, read_write> vel_out:         array<vec2<u32>>;
@group(0) @binding(6) var<storage, read_write> sort_counts:     array<atomic<u32>>;
@group(0) @binding(7) var<storage, read>       sort_block_base: array<u32>;

fn particleBin(packedPos: vec2<u32>, shift: u32) -> u32 {
    let bx_dim = GRID_X >> shift;
    let by_dim = GRID_Y >> shift;
    let bz_dim = GRID_Z >> shift;

    let qx = packedPos.x & POS_MASK.x;
    let y7 = packedPos.y & 127u;
    let z7 = (packedPos.y >> 19u) & 127u;
    let bx = (qx * bx_dim) >> 20u;
    let by = (y7 * by_dim) >> 7u;
    let bz = (z7 * bz_dim) >> 7u;
    return bx + bx_dim * (by + by_dim * bz);
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let id = particleGlobalId(gid);
    if (id >= sim.num_particles) { return; }

    let shift     = u32(pc.pass_param);
    let p         = pos_in[id];
    let b         = particleBin(p, shift);
    let local_idx = atomicAdd(&sort_counts[b], 1u);
    let dst       = sort_block_base[b >> 10u] + local_idx;

    pos_out[dst] = p;
    vel_out[dst] = vel_in[id];
}
