// =============================================================================
// 11. sort_scan_top.wgsl (common only)
// Pass 3 of 2-pass hierarchical scan: single WG scanning num_blocks (<= 512)
// =============================================================================

@group(0) @binding(0) var<uniform>             pc:              SimPush;
@group(0) @binding(1) var<storage, read_write> sort_block_base: array<u32>;

var<workgroup> sh_sums: array<u32, 256>;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(local_invocation_id) lid3: vec3<u32>) {
    let num_blocks = u32(pc.pass_param);
    let lid  = lid3.x;
    let idx0 = 2u * lid;
    let idx1 = idx0 + 1u;

    var c0: u32 = 0u;
    var c1: u32 = 0u;
    if (idx0 < num_blocks) { c0 = sort_block_base[idx0]; }
    if (idx1 < num_blocks) { c1 = sort_block_base[idx1]; }

    sh_sums[lid] = c0 + c1;
    workgroupBarrier();

    var offset: u32 = 1u;
    for (var d: u32 = 128u; d > 0u; d = d >> 1u) {
        if (lid < d) {
            let ai = offset * (2u * lid + 1u) - 1u;
            let bi = offset * (2u * lid + 2u) - 1u;
            sh_sums[bi] += sh_sums[ai];
        }
        offset = offset << 1u;
        workgroupBarrier();
    }

    if (lid == 0u) {
        sh_sums[255u] = 0u;
    }
    workgroupBarrier();

    for (var d: u32 = 1u; d < 256u; d = d << 1u) {
        offset = offset >> 1u;
        if (lid < d) {
            let ai = offset * (2u * lid + 1u) - 1u;
            let bi = offset * (2u * lid + 2u) - 1u;
            let t  = sh_sums[ai];
            sh_sums[ai] = sh_sums[bi];
            sh_sums[bi] += t;
        }
        workgroupBarrier();
    }

    let off = sh_sums[lid];
    if (idx0 < num_blocks) { sort_block_base[idx0] = off; }
    if (idx1 < num_blocks) { sort_block_base[idx1] = off + c0; }
}
