// =============================================================================
// 3. p2g.wgsl (+sim_physics)
// Unrolled 8-corner scalar trilinear fixed-point atomic P2G with zero-component
// atomic elision and resolution-invariant sim.mass_scale (0.5M .. 64M+ particles)
// =============================================================================

@group(0) @binding(1) var<storage, read>       pos_aux:   array<vec2<u32>>;
@group(0) @binding(2) var<storage, read>       vel_aux:   array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> p2g_accum: array<atomic<i32>>;

fn p2gScatterCorner(cell_idx: u32, w: f32, mass_scaled: f32, mom_scaled: vec3<f32>) {
    if (w > 1.0e-5) {
        let off = 4u * cell_idx;
        let im  = i32(round(w * mass_scaled));
        let ix  = i32(round(w * mom_scaled.x));
        let iy  = i32(round(w * mom_scaled.y));
        let iz  = i32(round(w * mom_scaled.z));
        if (im != 0) { atomicAdd(&p2g_accum[off + 0u], im); }
        if (ix != 0) { atomicAdd(&p2g_accum[off + 1u], ix); }
        if (iy != 0) { atomicAdd(&p2g_accum[off + 2u], iy); }
        if (iz != 0) { atomicAdd(&p2g_accum[off + 3u], iz); }
    }
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let id = particleGlobalId(gid);
    if (id >= sim.num_particles) { return; }

    let pos = unpackPos(pos_aux[id]);
    var vel = unpackF16x4(vel_aux[id]).xyz;

    if (isBadVec3(vel)) { return; }

    vel = clamp(vel, vec3<f32>(-MAX_PARTICLE_SPEED), vec3<f32>(MAX_PARTICLE_SPEED));

    let gpos = (pos - DOMAIN_MIN) * INV_CELL_SIZE - 0.5;
    let base = clamp(vec3<i32>(floor(gpos)), vec3<i32>(0), GRID_DIM - vec3<i32>(2));
    let f    = clamp(gpos - vec3<f32>(base), vec3<f32>(0.0), vec3<f32>(1.0));

    let wx0 = 1.0 - f.x; let wx1 = f.x;
    let wy0 = 1.0 - f.y; let wy1 = f.y;
    let wz0 = 1.0 - f.z; let wz1 = f.z;

    let w00 = wx0 * wy0; let w10 = wx1 * wy0;
    let w01 = wx0 * wy1; let w11 = wx1 * wy1;

    let mass_scaled = P2G_MASS_SCALE * sim.mass_scale;
    let mom_scaled  = vel * (P2G_MOM_SCALE * sim.mass_scale);

    let stride_y = GRID_X;
    let stride_z = GRID_X * GRID_Y;
    let idx000 = gridIdx(base);
    let idx001 = idx000 + stride_z;

    p2gScatterCorner(idx000,                 w00 * wz0, mass_scaled, mom_scaled);
    p2gScatterCorner(idx000 + 1u,            w10 * wz0, mass_scaled, mom_scaled);
    p2gScatterCorner(idx000 + stride_y,      w01 * wz0, mass_scaled, mom_scaled);
    p2gScatterCorner(idx000 + stride_y + 1u, w11 * wz0, mass_scaled, mom_scaled);
    p2gScatterCorner(idx001,                 w00 * wz1, mass_scaled, mom_scaled);
    p2gScatterCorner(idx001 + 1u,            w10 * wz1, mass_scaled, mom_scaled);
    p2gScatterCorner(idx001 + stride_y,      w01 * wz1, mass_scaled, mom_scaled);
    p2gScatterCorner(idx001 + stride_y + 1u, w11 * wz1, mass_scaled, mom_scaled);
}
