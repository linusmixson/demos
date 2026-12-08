// =============================================================================
// 14. portal_emit.wgsl (+sim_physics)
// Aperture Water Hose Dispenser Emitter (circular 0.36*R spout + over-rim free-fall)
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:      SimPush;
@group(0) @binding(2) var<storage, read_write> pos_aux: array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> vel_aux: array<vec2<u32>>;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let local_id   = particleGlobalId(gid);
    let emit_count = u32(pc.iter_idx);
    if (local_id >= emit_count) { return; }

    let start_idx = u32(pc.pass_param);
    let dst       = start_idx + local_id;

    let tpos      = sim.tool_pos_radius.xyz;
    let R         = max(sim.tool_pos_radius.w, 0.20);
    let jet_speed = clamp(pc.sor_omega, 3.0, 22.0);

    let raw_dir   = sim.tool_vel_strength.xyz;
    let dlen      = length(raw_dir);
    var pour_dir  = select(vec3<f32>(0.0, -1.0, 0.0), raw_dir / dlen, dlen > 0.10);
    if (pour_dir.y > -0.25) {
        pour_dir = normalize(vec3<f32>(pour_dir.x, -0.45, pour_dir.z));
    }

    let ref_up    = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(pour_dir.y) < 0.92);
    let tangent_u = normalize(cross(ref_up, pour_dir));
    let tangent_v = cross(pour_dir, tangent_u);

    let GOLDEN_ANGLE: f32 = 2.39996323;
    let seed   = mix32(dst ^ (sim.frame_idx * 0x9E3779B9u) ^ 0x51F15E5u);
    let u_r    = (f32(local_id) + hash01(seed)) / f32(max(emit_count, 1u));
    let r_norm = sqrt(clamp(u_r, 0.0, 1.0));
    let theta  = f32(local_id) * GOLDEN_ANGLE + hash01(seed ^ 0x85EBCA6Bu) * 6.283185307;

    let mouth_r = 0.36 * R;
    let ru = r_norm * cos(theta) * mouth_r;
    let rv = r_norm * sin(theta) * mouth_r;

    // Project cleanly down to tank entry plane when nozzle is lifted above the 4.0m glass rim
    var spawn_origin = tpos;
    var entry_speed  = jet_speed;
    let y_entry      = DOMAIN_MAX.y - WALL_PAD - 0.02;
    if (tpos.y > y_entry) {
        let drop_h = tpos.y - y_entry;
        let t_drop = drop_h / max(-pour_dir.y, 0.25);
        spawn_origin = tpos + pour_dir * t_drop;
        spawn_origin.y = y_entry;
        entry_speed = min(sqrt(jet_speed * jet_speed + 2.0 * abs(sim.gravity) * drop_h), MAX_PARTICLE_SPEED * 0.85);
    }

    let axial_span = max(entry_speed * sim.dt, 0.03);
    let axial      = hash01(seed ^ 0xC2B2AE35u) * axial_span;

    var pos = spawn_origin + tangent_u * ru + tangent_v * rv + pour_dir * axial;

    let radial_dir = tangent_u * cos(theta) + tangent_v * sin(theta);
    let core_prof  = mix(1.08, 0.88, r_norm * r_norm);
    let spread     = (0.03 + 0.06 * r_norm) * entry_speed;
    let swirl_spd  = 0.05 * entry_speed * r_norm;
    let swirl_dir  = -tangent_u * sin(theta) + tangent_v * cos(theta);
    let jit_v      = (hash3(dst, sim.frame_idx + 73u) - 0.5) * (0.10 * entry_speed);

    var vel = pour_dir * (entry_speed * core_prof)
            + radial_dir * spread
            + swirl_dir * swirl_spd
            + jit_v;
    vel = clampSpeed(vel, MAX_PARTICLE_SPEED);

    pos = clamp(pos, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));
    let _hit = collideParticleBounds(&pos, &vel, sim.scenario_id, dst);
    pos = clamp(pos, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));

    let foam = clamp(mix(0.62, 0.88, r_norm), 0.0, 1.0);

    pos_aux[dst] = packPosFoam(pos, foam, dst, sim.frame_idx);
    vel_aux[dst] = packF16x4(vec4<f32>(vel, 1.5));
}
