// =============================================================================
// 2. init_grid.wgsl (+sim_physics)
// Host clears p2g_accum, grid_fluid_vel, grid_mac_new, grid_pressure_rhs,
// mg_p_coarse, mg_rhs_coarse via encoder.clearBuffer before this pass.
// =============================================================================

@group(0) @binding(1) var<storage, read_write> grid_air_prev: array<vec2<u32>>;
@group(0) @binding(2) var<storage, read_write> grid_air_curr: array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_mac_old:  array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> grid_pressure: array<f32>;

@compute @workgroup_size(8, 8, 4)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let c = vec3<i32>(gid);
    if (!inGrid(c)) { return; }

    let idx   = gridIdx(c);
    let solid = isSolidCell(c, sim.scenario_id);
    let ctype = select(CELL_AIR, CELL_SOLID, solid);

    grid_mac_old[idx] = packF16x4(vec4<f32>(0.0, 0.0, 0.0, ctype));

    var air_vel = vec3<f32>(0.0);
    var delta_p: f32 = 0.0;

    // Seed pressurized underwater air cavity for Scenario 2 (pressure_drop)
    if (!solid && sim.scenario_id == SCENARIO_PRESSURE_DROP) {
        let p = cellCenter(c);
        let r = length(p - DROP_CAVITY_CENTER);
        if (r < DROP_CAVITY_RADIUS * 1.12) {
            let w = smoothstep(DROP_CAVITY_RADIUS * 1.12, DROP_CAVITY_RADIUS * 0.45, r);
            delta_p = 15.0 * w;
            air_vel = vec3<f32>(0.0, 3.0 * w, 0.0);
        }
    }

    let air_h = packF16x4(vec4<f32>(air_vel, delta_p));
    grid_air_prev[idx] = air_h;
    grid_air_curr[idx] = air_h;
    grid_pressure[idx] = delta_p;
}
