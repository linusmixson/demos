// =============================================================================
// 3. p2g.wgsl (+sim_physics)
// Unrolled 8-corner scalar trilinear fixed-point atomic P2G with zero-component
// atomic elision and resolution-invariant sim.mass_scale (0.25M .. 64M+ particles).
// Uniformly switches to 3x3x3 quadratic B-spline scatter ONLY when mass_scale > 12
// (N < 667K ultra-low mobile tiers) to eliminate sub-cell porosity with 0 desktop cost.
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

fn p2gScatterQuadPlane(
    row0: u32,
    wz: f32,
    wx0: f32, wx1: f32, wx2: f32,
    wy0: f32, wy1: f32, wy2: f32,
    mass_scaled: f32,
    mom_scaled: vec3<f32>
) {
    let sy   = GRID_X;
    let row1 = row0 + sy;
    let row2 = row1 + sy;
    let wy0z = wy0 * wz;
    let wy1z = wy1 * wz;
    let wy2z = wy2 * wz;

    p2gScatterCorner(row0,      wx0 * wy0z, mass_scaled, mom_scaled);
    p2gScatterCorner(row0 + 1u, wx1 * wy0z, mass_scaled, mom_scaled);
    p2gScatterCorner(row0 + 2u, wx2 * wy0z, mass_scaled, mom_scaled);

    p2gScatterCorner(row1,      wx0 * wy1z, mass_scaled, mom_scaled);
    p2gScatterCorner(row1 + 1u, wx1 * wy1z, mass_scaled, mom_scaled);
    p2gScatterCorner(row1 + 2u, wx2 * wy1z, mass_scaled, mom_scaled);

    p2gScatterCorner(row2,      wx0 * wy2z, mass_scaled, mom_scaled);
    p2gScatterCorner(row2 + 1u, wx1 * wy2z, mass_scaled, mom_scaled);
    p2gScatterCorner(row2 + 2u, wx2 * wy2z, mass_scaled, mom_scaled);
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let id = particleGlobalId(gid);
    if (id >= sim.num_particles) { return; }

    let pos = unpackPos(pos_aux[id]);
    var vel = unpackF16x4(vel_aux[id]).xyz;

    if (isBadVec3(vel)) { return; }

    vel = clamp(vel, vec3<f32>(-MAX_PARTICLE_SPEED), vec3<f32>(MAX_PARTICLE_SPEED));

    let gpos            = (pos - DOMAIN_MIN) * INV_CELL_SIZE - 0.5;
    let cell_mass_scale = sim.mass_scale / GRID_VOL_RATIO;
    let mass_scaled     = P2G_MASS_SCALE * cell_mass_scale;
    let mom_scaled      = vel * (P2G_MOM_SCALE * cell_mass_scale);
    let stride_y        = GRID_X;
    let stride_z        = GRID_X * GRID_Y;

    // Ultra-sparse tier ONLY (cell_mass_scale > 12 -> N < 667K on 192^3, N < 83K on 96^3):
    // 3x3x3 quadratic B-spline prevents sub-cell porosity; 150K..1.5M on 96^3 stays on fast 8-corner trilinear.
    if (cell_mass_scale > 12.0) {
        let center = clamp(vec3<i32>(round(gpos)), vec3<i32>(1), GRID_DIM - vec3<i32>(2));
        let fx     = clamp(gpos - vec3<f32>(center), vec3<f32>(-0.5), vec3<f32>(0.5));
        let wx0 = 0.5 * (0.5 - fx.x) * (0.5 - fx.x);
        let wx1 = 0.75 - fx.x * fx.x;
        let wx2 = 0.5 * (0.5 + fx.x) * (0.5 + fx.x);
        let wy0 = 0.5 * (0.5 - fx.y) * (0.5 - fx.y);
        let wy1 = 0.75 - fx.y * fx.y;
        let wy2 = 0.5 * (0.5 + fx.y) * (0.5 + fx.y);
        let wz0 = 0.5 * (0.5 - fx.z) * (0.5 - fx.z);
        let wz1 = 0.75 - fx.z * fx.z;
        let wz2 = 0.5 * (0.5 + fx.z) * (0.5 + fx.z);

        let base0 = gridIdx(center - vec3<i32>(1));
        p2gScatterQuadPlane(base0,                wz0, wx0, wx1, wx2, wy0, wy1, wy2, mass_scaled, mom_scaled);
        p2gScatterQuadPlane(base0 + stride_z,     wz1, wx0, wx1, wx2, wy0, wy1, wy2, mass_scaled, mom_scaled);
        p2gScatterQuadPlane(base0 + 2u * stride_z,wz2, wx0, wx1, wx2, wy0, wy1, wy2, mass_scaled, mom_scaled);
        return;
    }

    let base = clamp(vec3<i32>(floor(gpos)), vec3<i32>(0), GRID_DIM - vec3<i32>(2));
    let f    = clamp(gpos - vec3<f32>(base), vec3<f32>(0.0), vec3<f32>(1.0));

    let wx0 = 1.0 - f.x; let wx1 = f.x;
    let wy0 = 1.0 - f.y; let wy1 = f.y;
    let wz0 = 1.0 - f.z; let wz1 = f.z;

    let w00 = wx0 * wy0; let w10 = wx1 * wy0;
    let w01 = wx0 * wy1; let w11 = wx1 * wy1;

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
