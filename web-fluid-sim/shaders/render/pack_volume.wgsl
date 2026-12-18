// =============================================================================
// Pack Downsampled 3D Render Volumes (VOL_X x VOL_Y x VOL_Z rgba16float) + Curl
// Fully unrolled 4-tap tetrahedral downsample (zero local var array spills!)
// + 256-cell axial LDS halo (9.6 KB uncompressed vec3<f32> -> zero pack/unpack ALU!)
// =============================================================================

@group(0) @binding(0) var<uniform> sim: SimUBO;
@group(0) @binding(1) var<storage, read> grid_air_curr: array<vec2<u32>>;
@group(0) @binding(2) var<storage, read> grid_fluid_vel: array<vec2<u32>>;
@group(0) @binding(3) var img_air_vol: texture_storage_3d<rgba16float, write>;
@group(0) @binding(4) var img_aux_vol: texture_storage_3d<rgba16float, write>;

// 10x10x6 shared-memory coarse velocity halo (9.6 KB; fits easily in 16-32 KB LDS with zero FP16 pack/unpack!)
var<workgroup> smem_u: array<array<array<vec3<f32>, 10>, 10>, 6>;

fn sanitize(v: f32, clamp_abs: f32) -> f32 {
    if (!(abs(v) < 1.0e20)) {
        return 0.0;
    }
    return clamp(v, -clamp_abs, clamp_abs);
}

struct CoarseSample {
    dp: f32,
    u: vec3<f32>,
    phi: f32,
};

struct TapAccum {
    sum_dp: f32,
    sum_u: vec3<f32>,
    sum_phi: f32,
    w_air: f32,
    w_all: f32,
};

fn accumTap(fc: vec3<i32>, check_bound: bool, check_solid: bool, acc: ptr<function, TapAccum>) {
    if (check_bound && isBoundaryCell(fc)) { return; }
    if (check_solid && isScenarioSolid(cellCenter(fc), sim.scenario_id)) { return; }
    let idx = gridIdx(fc);
    let air = unpackF16x4(grid_air_curr[idx]);
    let fvel = unpackF16x4(grid_fluid_vel[idx]);
    let phi = clamp(sanitize(fvel.w, 1.0), 0.0, 1.0);

    (*acc).sum_phi += phi;
    (*acc).w_all += 1.0;

    let dp = sanitize(air.w, 250.0);
    let u = vec3<f32>(
        sanitize(air.x, 120.0),
        sanitize(air.y, 120.0),
        sanitize(air.z, 120.0)
    );
    let wa = select(0.15, 1.0, phi < 0.85);
    (*acc).sum_dp += dp * wa;
    (*acc).sum_u  += u  * wa;
    (*acc).w_air  += wa;
}

fn sampleCoarseVoxel(c_coarse: vec3<i32>) -> CoarseSample {
    let base = clamp(c_coarse, vec3<i32>(0), VOL_DIM - vec3<i32>(1)) * 2;
    let check_bound = (c_coarse.x == 0 || c_coarse.x >= i32(VOL_X) - 1 ||
                       c_coarse.y == 0 || c_coarse.y >= i32(VOL_Y) - 1 ||
                       c_coarse.z == 0 || c_coarse.z >= i32(VOL_Z) - 1);
    let inv_coarse = 0.5 * INV_CELL_SIZE;
    let baf_x0 = i32(floor((DAM_BAFFLE_MIN.x - DOMAIN_MIN.x) * inv_coarse)) - 1;
    let baf_x1 = i32(ceil((DAM_BAFFLE_MAX.x - DOMAIN_MIN.x) * inv_coarse)) + 1;
    let baf_y0 = i32(floor((DAM_BAFFLE_MIN.y - DOMAIN_MIN.y) * inv_coarse)) - 1;
    let check_solid = (sim.scenario_id == SCENARIO_DAM_CHAMBER) &&
                      (c_coarse.x >= baf_x0 && c_coarse.x <= baf_x1 && c_coarse.y >= baf_y0);

    var acc = TapAccum(0.0, vec3<f32>(0.0), 0.0, 0.0, 0.0);
    accumTap(base,                          check_bound, check_solid, &acc);
    accumTap(base + vec3<i32>(1, 1, 0),     check_bound, check_solid, &acc);
    accumTap(base + vec3<i32>(1, 0, 1),     check_bound, check_solid, &acc);
    accumTap(base + vec3<i32>(0, 1, 1),     check_bound, check_solid, &acc);

    if (acc.w_all > 0.0) {
        let out_phi = acc.sum_phi / acc.w_all;
        let inv_wa = 1.0 / max(acc.w_air, 1.0e-4);
        return CoarseSample(acc.sum_dp * inv_wa, acc.sum_u * inv_wa, out_phi);
    }
    return CoarseSample(0.0, vec3<f32>(0.0), 0.0);
}

fn loadCoarseVelFast(c_coarse: vec3<i32>) -> vec3<f32> {
    let fc = clamp(c_coarse, vec3<i32>(0), VOL_DIM - vec3<i32>(1)) * 2;
    if (isBoundaryCell(fc) || isScenarioSolid(cellCenter(fc), sim.scenario_id)) {
        return vec3<f32>(0.0);
    }
    let u = unpackF16x4(grid_air_curr[gridIdx(fc)]).xyz;
    return vec3<f32>(
        sanitize(u.x, 120.0),
        sanitize(u.y, 120.0),
        sanitize(u.z, 120.0)
    );
}

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(global_invocation_id) gid: vec3<u32>,
    @builtin(local_invocation_id) lid: vec3<u32>,
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_index) tid: u32
) {
    let c = vec3<i32>(gid);
    let l = vec3<i32>(lid);
    let wg_base = vec3<i32>(wid) * vec3<i32>(8, 8, 4) - vec3<i32>(1);

    // Step 1: Interior voxels compute full unrolled 4-tap tetrahedral downsample
    var dp: f32 = 0.0;
    var u: vec3<f32> = vec3<f32>(0.0);
    var phi: f32 = 0.0;
    let in_bounds = all(c < VOL_DIM);
    if (in_bounds) {
        let s = sampleCoarseVoxel(c);
        dp = s.dp;
        u = s.u;
        phi = s.phi;
        smem_u[l.z + 1][l.y + 1][l.x + 1] = u;
    }

    // Step 2: Exact 256-cell axial halo load (2x 8x8 Z + 2x 8x4 Y + 2x 8x4 X = 256)
    var hl: vec3<i32>;
    if (tid < 128u) {
        hl = vec3<i32>(i32(tid & 7u) + 1, i32((tid >> 3u) & 7u) + 1, i32(tid >> 6u) * 5);
    } else if (tid < 192u) {
        let t = tid - 128u;
        hl = vec3<i32>(i32(t & 7u) + 1, i32(t >> 5u) * 9, i32((t >> 3u) & 3u) + 1);
    } else {
        let t = tid - 192u;
        hl = vec3<i32>(i32(t >> 5u) * 9, i32(t & 7u) + 1, i32((t >> 3u) & 3u) + 1);
    }
    smem_u[hl.z][hl.y][hl.x] = loadCoarseVelFast(wg_base + hl);
    workgroupBarrier();

    if (!in_bounds) {
        return;
    }

    var vort_mag: f32 = 0.0;
    if (phi < 0.85) {
        let u_xp = smem_u[l.z + 1][l.y + 1][l.x + 2];
        let u_xm = smem_u[l.z + 1][l.y + 1][l.x    ];
        let u_yp = smem_u[l.z + 1][l.y + 2][l.x + 1];
        let u_ym = smem_u[l.z + 1][l.y    ][l.x + 1];
        let u_zp = smem_u[l.z + 2][l.y + 1][l.x + 1];
        let u_zm = smem_u[l.z    ][l.y + 1][l.x + 1];

        let curl_u = vec3<f32>(
            (u_yp.z - u_ym.z) - (u_zp.y - u_zm.y),
            (u_zp.x - u_zm.x) - (u_xp.z - u_xm.z),
            (u_xp.y - u_xm.y) - (u_yp.x - u_ym.x)
        ) * (0.25 * INV_CELL_SIZE);

        vort_mag = sanitize(length(curl_u), 200.0) * (1.0 - smoothstep(0.45, 0.85, phi));
    }

    textureStore(img_air_vol, c, vec4<f32>(dp, u));
    textureStore(img_aux_vol, c, vec4<f32>(phi, vort_mag, 0.0, 0.0));
}
