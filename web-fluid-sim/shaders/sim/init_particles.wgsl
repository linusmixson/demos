// =============================================================================
// 1. init_particles.wgsl (+sim_physics)
// Pure-GPU initialization of all particles across 3 showcase scenarios
// =============================================================================

@group(0) @binding(1) var<storage, read_write> pos_aux: array<vec2<u32>>;
@group(0) @binding(2) var<storage, read_write> vel_aux: array<vec2<u32>>;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let id = particleGlobalId(gid);
    if (id >= sim.num_particles) { return; }

    var bmin = DAM_WATER_MIN;
    var bmax = DAM_WATER_MAX;
    if (sim.scenario_id == SCENARIO_AIR_CANNON) {
        bmin = CANNON_POOL_MIN;
        bmax = CANNON_POOL_MAX;
    } else if (sim.scenario_id == SCENARIO_PRESSURE_DROP) {
        bmin = DROP_POOL_MIN;
        bmax = DROP_POOL_MAX;
    }

    // Keep initial water box strictly inside interior cells [1..GRID-2] on both 192^3 and 96^3
    bmin = max(bmin, DOMAIN_MIN + vec3<f32>(WALL_PAD + 0.002));
    bmax = min(bmax, DOMAIN_MAX - vec3<f32>(WALL_PAD + 0.002));

    let ext = bmax - bmin;
    let vol = ext.x * ext.y * ext.z;
    let spacing = pow(vol / f32(max(sim.num_particles, 1u)), 1.0 / 3.0);

    let nx  = max(1u, u32(floor(ext.x / spacing + 0.5)));
    let ny  = max(1u, u32(floor(ext.y / spacing + 0.5)));
    let nxy = nx * ny;

    let ix = id % nx;
    let iy = (id / nx) % ny;

    let jit = hash3(id, sim.scenario_id + 1u);
    // Continuous full-depth Z stratification eliminates any partial last-Z slab void
    // across all particle counts (250K mobile floor .. 64M+ desktop).
    let z_norm = (f32(id) + 0.5 + (jit.z - 0.5) * 0.76 * f32(nxy)) / f32(max(sim.num_particles, 1u));
    let uvw = vec3<f32>(
        (f32(ix) + 0.12 + 0.76 * jit.x) / f32(nx),
        (f32(iy) + 0.12 + 0.76 * jit.y) / f32(ny),
        z_norm
    );
    var pos = bmin + clamp(uvw, vec3<f32>(0.0), vec3<f32>(1.0)) * ext;

    // Scenario 2 (pressure_drop): carve pressurized underwater spherical air cavity
    if (sim.scenario_id == SCENARIO_PRESSURE_DROP) {
        let d = pos - DROP_CAVITY_CENTER;
        if (dot(d, d) < DROP_CAVITY_RADIUS * DROP_CAVITY_RADIUS) {
            var placed = false;
            let r_safe = DROP_CAVITY_RADIUS + 0.015;
            for (var attempt: u32 = 1u; attempt <= 16u; attempt = attempt + 1u) {
                let r = hash3(id, 100u + attempt);
                let cand = bmin + r * ext;
                let dc = cand - DROP_CAVITY_CENTER;
                if (dot(dc, dc) >= r_safe * r_safe) {
                    pos = cand;
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                let dlen = length(d);
                let dir = select(vec3<f32>(0.0, 1.0, 0.0), d / dlen, dlen > 1.0e-4);
                pos = DROP_CAVITY_CENTER + dir * (DROP_CAVITY_RADIUS + 0.02);
            }
        }
    }

    var vel = vec3<f32>(0.0);
    let _hit = collideParticleBounds(&pos, &vel, sim.scenario_id, id);

    pos_aux[id] = packPosFoam(pos, 0.0, id, 0u);
    vel_aux[id] = packF16x4(vec4<f32>(vel, 0.0));
}
