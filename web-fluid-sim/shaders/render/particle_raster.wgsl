// =============================================================================
// Standalone Compute Particle Rasterizer (Paused / Orbit-Only Fallback)
// Matches fused g2p_advect.wgsl bit-for-bit; supports 2D particle dispatch!
// =============================================================================

@group(0) @binding(0) var<uniform> sim: SimUBO;
@group(0) @binding(1) var<storage, read> pos_aux: array<vec2<u32>>;
@group(0) @binding(2) var<storage, read> vel_aux: array<vec2<u32>>;

@group(1) @binding(0) var<uniform> ren: RenderUBO;
@group(1) @binding(1) var<storage, read_write> raster_vis: array<atomic<u32>>;
@group(1) @binding(2) var<storage, read_write> raster_thick: array<atomic<u32>>;

const PARTICLE_VOL_8M: f32 = 3.5e-6;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let tid = particleGlobalId(gid);
    let n_active = select(sim.num_particles, ren.hud_particles_u.x, ren.hud_particles_u.x > 0u);
    if (tid >= n_active) {
        return;
    }

    let W  = i32(ren.viewport_viz.x + 0.5);
    let H  = i32(ren.viewport_viz.y + 0.5);
    let HW = max(W >> 1u, 1);
    let HH = max(H >> 1u, 1);
    let viz_mode = u32(ren.viewport_viz.z + 0.5);

    let flip_z = ((sim.flags & SIM_FLAG_FLIP_Z_ORDER) != 0u) || (ren.cam_pos.z >= 2.0);
    let idx = select(tid, n_active - 1u - tid, flip_z);

    let pa = pos_aux[idx];
    if (pa.x == PARTICLE_DEAD_SENTINEL) {
        return;
    }

    let world_pos = unpackPos(pa);
    let view_pos = ren.view * vec4<f32>(world_pos, 1.0);
    let view_depth = -view_pos.z;
    if (!(view_depth > 0.08 && view_depth < 1.0e20)) {
        return;
    }

    let clip_pos = ren.proj * view_pos;
    let inv_w = 1.0 / max(clip_pos.w, 1.0e-6);
    let ndc = clip_pos.xyz * inv_w;
    if (abs(ndc.x) > 1.06 || abs(ndc.y) > 1.06 || ndc.z < 0.0 || ndc.z > 1.0) {
        return;
    }

    // Host maintains Vulkan Y-down proj -> (0,0) top-left screen coordinates
    let fx = (ndc.x * 0.5 + 0.5) * ren.viewport_viz.x;
    let fy = (ndc.y * 0.5 + 0.5) * ren.viewport_viz.y;
    let foam = unpackFoam(pa);

    // Stage 1: Dynamic strided thickness accumulation (half-res)
    let thick_mask = ren.hud_particles_u.z;
    if ((viz_mode == VIZ_COMBINED || viz_mode == VIZ_FLUID_ONLY) && ((idx & thick_mask) == 0u)) {
        let hx = clamp(i32(fx * 0.5), 0, HW - 1);
        let hy = clamp(i32(fy * 0.5), 0, HH - 1);
        let hidx = u32(hy * HW + hx);

        let half_pix_w = (2.0 * view_depth) / max(ren.cam_pos.w, 1.0);
        let half_pix_area = max(half_pix_w * half_pix_w, 1.0e-6);
        let thick_w = max(ren.hud_particles.w, 1.0e-4);
        let dL = clamp((PARTICLE_VOL_8M * thick_w) / half_pix_area, 0.001, max(1.0, 0.25 * thick_w));

        let t_add = max(1u, u32(round(dL * RASTER_THICK_SCALE)));
        atomicAdd(&raster_thick[hidx * 2u], t_add);
        if (foam > 0.06) {
            let f_add = u32(round(f32(t_add) * foam));
            if (f_add != 0u) {
                atomicAdd(&raster_thick[hidx * 2u + 1u], f_add);
            }
        }
    }

    // Stage 2: Tapered spherical footprint + 5-point convex Early-Z + lazy vel_aux load
    let base_r = max(ren.domain_min.w, 0.0045);
    let spray_taper = mix(1.0, 0.64, smoothstep(0.28, 0.88, foam));
    let mode_scale = select(1.36 * spray_taper, 1.02, viz_mode == VIZ_PRESSURE_PARTICLES);
    let radius_w = base_r * mode_scale;
    let max_r_px = select(5.2, 7.5, sim.mass_scale > 16.0);
    let r_px = clamp((radius_w * ren.cam_pos.w) / view_depth, 0.55, max_r_px);

    let x0 = max(i32(floor(fx - r_px)), 0);
    let x1 = min(i32(ceil(fx + r_px)) - 1, W - 1);
    let y0 = max(i32(floor(fy - r_px)), 0);
    let y1 = min(i32(ceil(fy + r_px)) - 1, H - 1);
    if (x0 > x1 || y0 > y1) {
        return;
    }

    let front_d = view_depth - radius_w;
    let z_min = ren.depth_bounds.x;
    let inv_span = ren.depth_bounds.z;
    let front_d16 = u32(round(clamp((front_d - z_min) * inv_span, 0.0, 1.0) * 65534.0));

    let cx = clamp(i32(fx), x0, x1);
    let cy = clamp(i32(fy), y0, y1);
    var d_max = atomicLoad(&raster_vis[u32(cy * W + cx)]) >> 16u;
    if (d_max <= front_d16) {
        if (x0 != cx) { d_max = max(d_max, atomicLoad(&raster_vis[u32(cy * W + x0)]) >> 16u); }
        if (x1 != cx) { d_max = max(d_max, atomicLoad(&raster_vis[u32(cy * W + x1)]) >> 16u); }
        if (y0 != cy) { d_max = max(d_max, atomicLoad(&raster_vis[u32(y0 * W + cx)]) >> 16u); }
        if (y1 != cy) { d_max = max(d_max, atomicLoad(&raster_vis[u32(y1 * W + cx)]) >> 16u); }
    }
    if (d_max <= front_d16) {
        return;
    }

    let inv_r = 1.0 / r_px;

    // Lazy FP16 vel_aux load ONLY for visible particles
    let va = unpackF16x4(vel_aux[idx]);
    let speed = length(va.xyz);
    let local_p = va.w;
    let attr16 = packRasterAttr16(speed, foam, local_p);

    for (var py: i32 = y0; py <= y1; py = py + 1) {
        let dy = (f32(py) + 0.5 - fy) * inv_r;
        let dy2 = dy * dy;
        if (dy2 >= 1.0) { continue; }
        let row_off = u32(py * W);
        for (var px: i32 = x0; px <= x1; px = px + 1) {
            let dx = (f32(px) + 0.5 - fx) * inv_r;
            let r2 = dx * dx + dy2;
            if (r2 > 1.0) { continue; }

            let pidx = row_off + u32(px);
            let cur_d16 = atomicLoad(&raster_vis[pidx]) >> 16u;
            if (cur_d16 <= front_d16) { continue; }

            let nz = sqrt(max(0.0, 1.0 - r2));
            let sphere_d = view_depth - radius_w * nz;
            let d16 = u32(round(clamp((sphere_d - z_min) * inv_span, 0.0, 1.0) * 65534.0));

            if (cur_d16 > d16) {
                atomicMin(&raster_vis[pidx], (d16 << 16u) | attr16);
            }
        }
    }
}
