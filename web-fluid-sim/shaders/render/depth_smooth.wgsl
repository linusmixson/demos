// =============================================================================
// Separable Narrow-Range Bilateral Depth Filter (16x32 LDS = 8 KB + Empty-Tile Skip)
// Pass 0 (H): unpacks raster_vis SSBO -> img_smooth_out
// Pass 1 (V): reads tex_smooth_in     -> img_smooth_out
// =============================================================================

@group(0) @binding(0) var<uniform> ren: RenderUBO;
@group(0) @binding(1) var<uniform> spc: SmoothPush;
@group(0) @binding(2) var<storage, read> raster_vis: array<u32>;
@group(0) @binding(3) var tex_smooth_in: texture_2d<f32>;
@group(0) @binding(4) var img_smooth_out: texture_storage_2d<rgba16float, write>;

var<workgroup> smem: array<array<vec4<f32>, 32>, 16>;
var<workgroup> tile_has_fluid: atomic<u32>;

fn isFluidDepth(rel_d: f32) -> bool {
    return abs(rel_d) < 50.0;
}

fn fetchSample(q: vec2<i32>, vp: vec2<i32>) -> vec4<f32> {
    let c = clamp(q, vec2<i32>(0), vp - vec2<i32>(1));
    if (spc.pass_idx == 0) {
        return unpackRasterVis(raster_vis[u32(c.y * vp.x + c.x)], ren.depth_bounds);
    }
    return textureLoad(tex_smooth_in, c, 0);
}

@compute @workgroup_size(16, 16, 1)
fn main(
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_id) lid: vec3<u32>,
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_index) tid: u32
) {
    let pix = vec2<i32>(gid.xy);
    let vp  = vec2<i32>(ren.viewport_viz.xy + 0.5);

    if (tid == 0u) {
        atomicStore(&tile_has_fluid, 0u);
    }
    workgroupBarrier();

    let viz_mode = u32(ren.viewport_viz.z + 0.5);
    let max_r = select(8, 3, viz_mode == VIZ_PRESSURE_PARTICLES);
    let radius = clamp(spc.filter_radius, 1, max_r);

    let horiz = (spc.dir_x != 0);
    let wg_origin = vec2<i32>(wid.xy) * 16;

    // Cooperative load of 16 x 32 = 512 elements by 256 threads (2 loads/thread)
    var local_hit: u32 = 0u;
    for (var k: u32 = 0u; k < 2u; k = k + 1u) {
        let idx = tid + k * 256u;
        let ortho = idx >> 5u;   // 0..15
        let along = idx & 31u;   // 0..31 (halo 8 on each side)
        let q = select(
            wg_origin + vec2<i32>(i32(ortho), i32(along) - 8),
            wg_origin + vec2<i32>(i32(along) - 8, i32(ortho)),
            horiz
        );
        let s = fetchSample(q, vp);
        smem[ortho][along] = s;
        if (isFluidDepth(s.r)) {
            local_hit = 1u;
        }
    }
    if (local_hit != 0u) {
        atomicOr(&tile_has_fluid, 1u);
    }
    workgroupBarrier();

    if (pix.x >= vp.x || pix.y >= vp.y) {
        return;
    }

    if (atomicLoad(&tile_has_fluid) == 0u) {
        textureStore(img_smooth_out, pix, vec4<f32>(1.0e4, 0.0, 0.0, 0.0));
        return;
    }

    let ortho = select(i32(lid.x), i32(lid.y), horiz);
    let along = select(i32(lid.y), i32(lid.x), horiz) + 8;

    let center = smem[ortho][along];
    if (!isFluidDepth(center.r)) {
        textureStore(img_smooth_out, pix, center);
        return;
    }

    let center_lin_d = max(center.r + ren.depth_bounds.w, 0.2);

    let sigma_s = max(f32(radius) * 0.54, 1.4);
    let inv_2sigma_s2 = 0.5 / (sigma_s * sigma_s);

    let sigma_r = select(
        clamp(0.034 + center_lin_d * 0.0075, 0.055, 0.145),
        clamp(0.020 + center_lin_d * 0.004, 0.035, 0.08),
        viz_mode == VIZ_PRESSURE_PARTICLES
    );
    let inv_2sigma_r2 = 0.5 / (sigma_r * sigma_r);
    let max_depth_jump = sigma_r * 2.65;

    var sum = center;
    var w_sum: f32 = 1.0;

    for (var i: i32 = -radius; i <= radius; i = i + 1) {
        if (i == 0) { continue; }
        let s = smem[ortho][along + i];
        if (!isFluidDepth(s.r)) { continue; }

        let dd = s.r - center.r;
        if (abs(dd) > max_depth_jump) { continue; }

        let fi = f32(i);
        let w = exp(-fi * fi * inv_2sigma_s2 - dd * dd * inv_2sigma_r2);
        sum += s * w;
        w_sum += w;
    }

    textureStore(img_smooth_out, pix, sum / max(w_sum, 1.0e-5));
}
