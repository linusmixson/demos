// =============================================================================
// 15. portal_compact.wgsl (common only)
// Zero-Subgroup Workgroup-Shared Blelloch Stream Compaction (1 atomic / 256 threads!)
// =============================================================================

@group(0) @binding(0) var<uniform>             pc:          SimPush;
@group(0) @binding(1) var<storage, read>       pos_in:      array<vec2<u32>>;
@group(0) @binding(2) var<storage, read>       vel_in:      array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> pos_out:     array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> vel_out:     array<vec2<u32>>;
@group(0) @binding(5) var<storage, read_write> sort_counts: array<atomic<u32>>;

var<workgroup> sh_scan: array<u32, 256>;
var<workgroup> sh_base: u32;

@compute @workgroup_size(256, 1, 1)
fn main(
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>
) {
    let id    = particleGlobalId(gid);
    let lid   = lid3.x;
    let n_in  = u32(pc.pass_param);
    let valid = (id < n_in);

    var p = vec2<u32>(PARTICLE_DEAD_SENTINEL, PARTICLE_DEAD_SENTINEL);
    if (valid) {
        p = pos_in[id];
    }
    let alive = valid && (p.x != PARTICLE_DEAD_SENTINEL);

    sh_scan[lid] = select(0u, 1u, alive);
    workgroupBarrier();

    // Blelloch up-sweep over 256 lanes (all 256 threads participate -> uniform barriers!)
    var offset: u32 = 1u;
    for (var d: u32 = 128u; d > 0u; d = d >> 1u) {
        if (lid < d) {
            let ai = offset * (2u * lid + 1u) - 1u;
            let bi = offset * (2u * lid + 2u) - 1u;
            sh_scan[bi] += sh_scan[ai];
        }
        offset = offset << 1u;
        workgroupBarrier();
    }

    if (lid == 0u) {
        let wg_total = sh_scan[255u];
        sh_scan[255u] = 0u;
        if (wg_total > 0u) {
            sh_base = atomicAdd(&sort_counts[0], wg_total);
        } else {
            sh_base = 0u;
        }
    }
    workgroupBarrier();

    // Blelloch down-sweep (exclusive rank per lane)
    for (var d: u32 = 1u; d < 256u; d = d << 1u) {
        offset = offset >> 1u;
        if (lid < d) {
            let ai = offset * (2u * lid + 1u) - 1u;
            let bi = offset * (2u * lid + 2u) - 1u;
            let t  = sh_scan[ai];
            sh_scan[ai] = sh_scan[bi];
            sh_scan[bi] += t;
        }
        workgroupBarrier();
    }

    if (alive) {
        let dst = sh_base + sh_scan[lid];
        pos_out[dst] = p;
        vel_out[dst] = vel_in[id];
    }
}
