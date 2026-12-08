// =============================================================================
// Single-Dispatch 2D Separable 9-Tap Gaussian Thickness Blur (Half-Res W/2 x H/2)
// Pure workgroup LDS (7.7 KB) + fully unrolled Gaussian taps (zero array spills!)
// =============================================================================

@group(0) @binding(0) var<uniform> ren: RenderUBO;
@group(0) @binding(1) var<storage, read> raster_thick: array<u32>;
@group(0) @binding(2) var img_fluid_thick: texture_storage_2d<rgba16float, write>;

var<workgroup> smem_in: array<array<vec2<f32>, 24>, 24>;
var<workgroup> smem_h: array<array<vec2<f32>, 16>, 24>;
var<workgroup> tile_nonzero: atomic<u32>;
var<workgroup> tile_nz_uniform: u32;

@compute @workgroup_size(16, 16, 1)
fn main(
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_id) lid: vec3<u32>,
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_index) tid: u32
) {
    let HW = max(i32(ren.viewport_viz.x + 0.5) >> 1u, 1);
    let HH = max(i32(ren.viewport_viz.y + 0.5) >> 1u, 1);

    if (tid == 0u) {
        atomicStore(&tile_nonzero, 0u);
    }
    workgroupBarrier();

    let wg_base = vec2<i32>(wid.xy) * 16 - vec2<i32>(4);
    let inv_scale = 1.0 / RASTER_THICK_SCALE;

    // Cooperative load of 24x24 = 576 half-res bins by 256 threads
    var local_nz: u32 = 0u;
    for (var i: u32 = tid; i < 576u; i = i + 256u) {
        let lx = i % 24u;
        let ly = i / 24u;
        let c = clamp(wg_base + vec2<i32>(i32(lx), i32(ly)), vec2<i32>(0), vec2<i32>(HW - 1, HH - 1));
        let idx = u32(c.y * HW + c.x);
        let t_u = raster_thick[idx * 2u];
        let f_u = raster_thick[idx * 2u + 1u];
        local_nz |= t_u;
        smem_in[ly][lx] = vec2<f32>(f32(t_u), f32(f_u)) * inv_scale;
    }
    if (local_nz != 0u) {
        atomicOr(&tile_nonzero, 1u);
    }
    workgroupBarrier();

    if (tid == 0u) {
        tile_nz_uniform = atomicLoad(&tile_nonzero);
    }
    let any_nz = workgroupUniformLoad(&tile_nz_uniform);

    let pix = vec2<i32>(gid.xy);
    if (any_nz == 0u) {
        if (pix.x < HW && pix.y < HH) {
            textureStore(img_fluid_thick, pix, vec4<f32>(0.0));
        }
        return;
    }

    // Fully unrolled horizontal 9-tap Gaussian for 24 rows x 16 cols (384 elements)
    for (var i: u32 = tid; i < 384u; i = i + 256u) {
        let lx = i & 15u;
        let ly = i >> 4u;
        let cx = i32(lx) + 4;
        smem_h[ly][lx] =
            smem_in[ly][cx] * 0.227027 +
            (smem_in[ly][cx - 1] + smem_in[ly][cx + 1]) * 0.194595 +
            (smem_in[ly][cx - 2] + smem_in[ly][cx + 2]) * 0.121622 +
            (smem_in[ly][cx - 3] + smem_in[ly][cx + 3]) * 0.054054 +
            (smem_in[ly][cx - 4] + smem_in[ly][cx + 4]) * 0.016216;
    }
    workgroupBarrier();

    if (pix.x >= HW || pix.y >= HH) {
        return;
    }

    // Fully unrolled vertical 9-tap Gaussian for this thread's pixel
    let lx = i32(lid.x);
    let cy = i32(lid.y) + 4;
    let out_tf =
        smem_h[cy][lx] * 0.227027 +
        (smem_h[cy - 1][lx] + smem_h[cy + 1][lx]) * 0.194595 +
        (smem_h[cy - 2][lx] + smem_h[cy + 2][lx]) * 0.121622 +
        (smem_h[cy - 3][lx] + smem_h[cy + 3][lx]) * 0.054054 +
        (smem_h[cy - 4][lx] + smem_h[cy + 4][lx]) * 0.016216;

    textureStore(img_fluid_thick, pix, vec4<f32>(out_tf, 0.0, 0.0));
}
