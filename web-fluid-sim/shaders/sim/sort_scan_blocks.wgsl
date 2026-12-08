// =============================================================================
// 10. sort_scan_blocks.wgsl (common only)
// Pass 2 of 2-pass hierarchical scan: 256 threads x 4 bins = 1,024 bins/WG
// =============================================================================

@group(0) @binding(0) var<storage, read_write> sort_counts:     array<u32>;
@group(0) @binding(1) var<storage, read_write> sort_block_base: array<u32>;

var<workgroup> sh_sums: array<u32, 256>;

@compute @workgroup_size(256, 1, 1)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>
) {
    let wg   = wid.x;
    let lid  = lid3.x;
    let base = wg * SORT_BLOCK_SIZE + lid * 4u;

    let c0 = sort_counts[base + 0u];
    let c1 = sort_counts[base + 1u];
    let c2 = sort_counts[base + 2u];
    let c3 = sort_counts[base + 3u];

    sh_sums[lid] = c0 + c1 + c2 + c3;
    workgroupBarrier();

    // Blelloch up-sweep over 256 4-bin sums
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
        sort_block_base[wg] = sh_sums[255u];
        sh_sums[255u] = 0u;
    }
    workgroupBarrier();

    // Blelloch down-sweep (exclusive prefix sum)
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

    var off = sh_sums[lid];
    sort_counts[base + 0u] = off; off += c0;
    sort_counts[base + 1u] = off; off += c1;
    sort_counts[base + 2u] = off; off += c2;
    sort_counts[base + 3u] = off;
}
