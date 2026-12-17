// =============================================================================
// WebGPU Shared GPU/Host ABI (Zero-Extension Core WGSL Edition)
// 8,000,000+ Particle Coupled Fluid + Compressible Air Pressure Simulator
// Prepended by JS before every sim & render .wgsl module (zero duplication).
//
// ZERO OPTIONAL EXTENSIONS REQUIRED:
// - No shader-f16: FP16 storage buffers use core pack2x16float / unpack2x16float
//   (vec2<u32> = 8 B for f16x4, u32 = 4 B for f16x2).
// - No subgroups: workgroup shared-memory Blelloch scan in portal_compact.wgsl.
// - All 2D/3D render storage textures use core rgba16float (write + linear sample).
// - Every shader stage uses <= 6 storage buffers (guaranteed WebGPU floor is 8).
// - 2D particle dispatch via particleGlobalId(gid) supports 0.5M .. 64M+ particles
//   without hitting maxComputeWorkgroupsPerDimension (65535).
// =============================================================================
//
// EXACT PER-PASS BIND GROUP CONTRACT (Host JS <-> WGSL Shaders):
//
// [SIM SHADERS — prepended with common.wgsl (+ sim_physics.wgsl where noted)]
//   1. init_particles.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read_write> pos_aux: array<vec2<u32>>
//                b2: storage<read_write> vel_aux: array<vec2<u32>>
//   2. init_grid.wgsl (+sim_physics) [host clears p2g_accum, grid_fluid_vel,
//      grid_mac_new, grid_pressure_rhs, mg_p_coarse, mg_rhs_coarse via clearBuffer]:
//      @group(0) b0: uniform SimUBO
//                b1: storage<read_write> grid_air_prev: array<vec2<u32>>
//                b2: storage<read_write> grid_air_curr: array<vec2<u32>>
//                b3: storage<read_write> grid_mac_old:  array<vec2<u32>>
//                b4: storage<read_write> grid_pressure: array<f32>
//   3. p2g.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read>       pos_aux:   array<vec2<u32>>
//                b2: storage<read>       vel_aux:   array<vec2<u32>>
//                b3: storage<read_write> p2g_accum: array<atomic<i32>>
//   4. grid_normalize_air.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read_write> p2g_accum:      array<i32>
//                b2: storage<read_write> grid_fluid_vel: array<vec2<u32>>
//                b3: storage<read>       grid_air_prev:  array<vec2<u32>>
//                b4: storage<read_write> grid_air_curr:  array<vec2<u32>>
//   5. pressure_divergence.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read>       grid_fluid_vel:    array<vec2<u32>>
//                b2: storage<read>       grid_air_curr:     array<vec2<u32>>
//                b3: storage<read_write> grid_mac_old:      array<vec2<u32>>
//                b4: storage<read_write> grid_pressure:     array<f32>
//                b5: storage<read_write> grid_pressure_rhs: array<u32>
//   6. mg_smooth.wgsl, mg_restrict.wgsl, mg_prolong.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset)
//                b2: storage<read_write> grid_pressure:     array<f32>
//                b3: storage<read>       grid_pressure_rhs: array<u32>
//                b4: storage<read_write> mg_p_coarse:       array<f32>
//                b5: storage<read_write> mg_rhs_coarse:     array<u32>
//   7. grid_project_couple.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read_write> grid_fluid_vel:    array<vec2<u32>>
//                b2: storage<read_write> grid_air_curr:     array<vec2<u32>>
//                b3: storage<read>       grid_mac_old:      array<vec2<u32>>
//                b4: storage<read_write> grid_mac_new:      array<vec2<u32>>
//                b5: storage<read>       grid_pressure:     array<f32>
//                b6: storage<read>       grid_pressure_rhs: array<u32>
//   8. g2p_advect.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset: sor_omega=vel_damp, param_f=foam_damp)
//                b2: storage<read_write> pos_aux:        array<vec2<u32>>
//                b3: storage<read_write> vel_aux:        array<vec2<u32>>
//                b4: storage<read>       grid_fluid_vel: array<vec2<u32>>
//                b5: storage<read>       grid_mac_new:   array<vec2<u32>>
//      @group(1) b0: uniform RenderUBO
//                b1: storage<read_write> raster_vis:     array<atomic<u32>>
//                b2: storage<read_write> raster_thick:   array<atomic<u32>>
//   9. sort_hist.wgsl (common only):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset: pass_param=shift)
//                b2: storage<read>       pos_aux:     array<vec2<u32>>
//                b3: storage<read_write> sort_counts: array<atomic<u32>>
//  10. sort_scan_blocks.wgsl (common only):
//      @group(0) b0: storage<read_write> sort_counts:     array<u32>
//                b1: storage<read_write> sort_block_base: array<u32>
//  11. sort_scan_top.wgsl (common only):
//      @group(0) b0: uniform SimPush (dynamic offset: pass_param=num_blocks)
//                b1: storage<read_write> sort_block_base: array<u32>
//  12. sort_scatter.wgsl (common only):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset: pass_param=shift)
//                b2: storage<read>       pos_in:          array<vec2<u32>>
//                b3: storage<read>       vel_in:          array<vec2<u32>>
//                b4: storage<read_write> pos_out:         array<vec2<u32>>
//                b5: storage<read_write> vel_out:         array<vec2<u32>>
//                b6: storage<read_write> sort_counts:     array<atomic<u32>>
//                b7: storage<read>       sort_block_base: array<u32>
//  13. resample_particles.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset: pass_param=N_old, iter_idx=N_new, sor_omega=jitter_r)
//                b2: storage<read>       pos_in:  array<vec2<u32>>
//                b3: storage<read>       vel_in:  array<vec2<u32>>
//                b4: storage<read_write> pos_out: array<vec2<u32>>
//                b5: storage<read_write> vel_out: array<vec2<u32>>
//  14. portal_emit.wgsl (+sim_physics):
//      @group(0) b0: uniform SimUBO
//                b1: uniform SimPush (dynamic offset: pass_param=start_idx, iter_idx=emit_count, sor_omega=jet_speed)
//                b2: storage<read_write> pos_aux: array<vec2<u32>>
//                b3: storage<read_write> vel_aux: array<vec2<u32>>
//  15. portal_compact.wgsl (common only):
//      @group(0) b0: uniform SimPush (dynamic offset: pass_param=N_in)
//                b1: storage<read>       pos_in:      array<vec2<u32>>
//                b2: storage<read>       vel_in:      array<vec2<u32>>
//                b3: storage<read_write> pos_out:     array<vec2<u32>>
//                b4: storage<read_write> vel_out:     array<vec2<u32>>
//                b5: storage<read_write> sort_counts: array<atomic<u32>> (sort_counts[0] = live count)
//
// [RENDER SHADERS — prepended with common.wgsl]
//  16. pack_volume.wgsl:
//      @group(0) b0: uniform SimUBO
//                b1: storage<read> grid_air_curr:  array<vec2<u32>>
//                b2: storage<read> grid_fluid_vel: array<vec2<u32>>
//                b3: texture_storage_3d<rgba16float, write> img_air_vol
//                b4: texture_storage_3d<rgba16float, write> img_aux_vol
//  17. particle_raster.wgsl (paused fallback; shares @group(1) 1:1 with g2p_advect):
//      @group(0) b0: uniform SimUBO
//                b1: storage<read> pos_aux: array<vec2<u32>>
//                b2: storage<read> vel_aux: array<vec2<u32>>
//      @group(1) b0: uniform RenderUBO
//                b1: storage<read_write> raster_vis:   array<atomic<u32>>
//                b2: storage<read_write> raster_thick: array<atomic<u32>>
//  18. thick_blur.wgsl:
//      @group(0) b0: uniform RenderUBO
//                b1: storage<read> raster_thick: array<u32>
//                b2: texture_storage_2d<rgba16float, write> img_fluid_thick
//  19. depth_smooth.wgsl:
//      @group(0) b0: uniform RenderUBO
//                b1: uniform SmoothPush (dynamic offset)
//                b2: storage<read> raster_vis: array<u32>
//                b3: texture_2d<f32> tex_smooth_in
//                b4: texture_storage_2d<rgba16float, write> img_smooth_out
//  20. air_raymarch.wgsl:
//      @group(0) b0: uniform RenderUBO
//                b1: sampler lin_sampler
//                b2: texture_2d<f32> tex_fluid_smooth
//                b3: texture_3d<f32> tex_air_vol
//                b4: texture_3d<f32> tex_aux_vol
//                b5: texture_storage_2d<rgba16float, write> img_air_ray
//  21. fluid_composite.wgsl (@vertex vs_main + @fragment fs_main; override VIZ_MODE_SPEC: u32 = 0u):
//      @group(0) b0: uniform RenderUBO
//                b1: sampler lin_sampler
//                b2: texture_2d<f32> tex_fluid_smooth
//                b3: texture_2d<f32> tex_fluid_thick
//                b4: texture_3d<f32> tex_air_vol
//                b5: texture_3d<f32> tex_aux_vol
//                b6: texture_2d<f32> tex_air_ray
//                b7: storage<read> raster_vis:     array<u32>
//                b8: storage<read> grid_air_curr:  array<vec2<u32>>
//                b9: storage<read> grid_fluid_vel: array<vec2<u32>>
// =============================================================================

// >>> GRID_PROFILE_BEGIN >>>
// 3D Eulerian Grid & World Domain (exact cubic voxels: dx = dy = dz = 0.03125 on desktop 192; 0.0625 on mobile 96)
const GRID_X: u32 = 192u;
const GRID_Y: u32 = 128u;
const GRID_Z: u32 = 128u;
const GRID_CELLS: u32 = 3145728u; // 192 * 128 * 128

// Downsampled 3D render volume dimensions (8x smaller, SLC-resident)
const VOL_X: u32 = 96u;
const VOL_Y: u32 = 64u;
const VOL_Z: u32 = 64u;
const VOL_DIM: vec3<i32> = vec3<i32>(96, 64, 64);

// 4-Level Geometric Multigrid dimensions & packed coarse offsets
const MG_DIM_L0: vec3<i32> = vec3<i32>(192, 128, 128);
const MG_DIM_L1: vec3<i32> = vec3<i32>(96,  64,  64);
const MG_DIM_L2: vec3<i32> = vec3<i32>(48,  32,  32);
const MG_DIM_L3: vec3<i32> = vec3<i32>(24,  16,  16);

const MG_OFF_L1: u32 = 0u;
const MG_OFF_L2: u32 = 393216u;
const MG_OFF_L3: u32 = 442368u;
const MG_COARSE_CELLS: u32 = 448512u;

const GRID_DIM: vec3<i32> = vec3<i32>(192, 128, 128);
const DOMAIN_MIN: vec3<f32> = vec3<f32>(0.0, 0.0, 0.0);
const DOMAIN_MAX: vec3<f32> = vec3<f32>(6.0, 4.0, 4.0);
const CELL_SIZE: f32 = 0.03125;
const INV_CELL_SIZE: f32 = 32.0;
const GRID_VOL_RATIO: f32 = 1.0; // (CELL_SIZE / 0.03125)^3 -> 1.0 on 192^3, 8.0 on 96^3

// Periodic GPU Spatial Binning bounds (2-pass hierarchical scan)
const SORT_MAX_BINS: u32   = 393216u;
const SORT_MAX_BLOCKS: u32 = 384u;
// <<< GRID_PROFILE_END <<<

// Workgroup sizes & 2D particle dispatch stride
const WG_PARTICLE_X: u32 = 256u;
const PARTICLE_DISPATCH_X_STRIDE: u32 = 32768u; // 32768 * 256 = 8,388,608 threads/row
const WG_GRID_X: u32 = 8u;
const WG_GRID_Y: u32 = 8u;
const WG_GRID_Z: u32 = 4u;
const WG_IMAGE_X: u32 = 16u;
const WG_IMAGE_Y: u32 = 16u;
const WG_AIR_RAY_X: u32 = 16u;
const WG_AIR_RAY_Y: u32 = 16u;

fn particleGlobalId(gid: vec3<u32>) -> u32 {
    return gid.x + gid.y * (PARTICLE_DISPATCH_X_STRIDE * WG_PARTICLE_X);
}

fn particleWorkgroupId(wid: vec3<u32>) -> u32 {
    return wid.x + wid.y * PARTICLE_DISPATCH_X_STRIDE;
}

const SORT_BLOCK_SIZE: u32 = 1024u;

// Scenario IDs
const SCENARIO_DAM_CHAMBER: u32   = 0u;
const SCENARIO_AIR_CANNON: u32    = 1u;
const SCENARIO_PRESSURE_DROP: u32 = 2u;

// Visualization modes
const VIZ_COMBINED: u32           = 0u;
const VIZ_FLUID_ONLY: u32         = 1u;
const VIZ_AIR_VOLUME: u32         = 2u;
const VIZ_PRESSURE_PARTICLES: u32 = 3u;

// Interactive 3D Tool Modes
const TOOL_STIR: u32    = 0u;
const TOOL_AIRJET: u32  = 1u;
const TOOL_VORTEX: u32  = 2u;
const TOOL_BLAST: u32   = 3u;
const TOOL_HOSE: u32    = 4u;
const TOOL_PUMP: u32    = 5u;
const TOOL_AIR_VAC: u32 = 6u;
const TOOL_COUNT: u32   = 7u;

const PARTICLE_DEAD_SENTINEL: u32 = 0xFFFFFFFFu;
const PUMP_MIN_PARTICLES: u32     = 50000u;

// Shared Aperture Hardware Geometry Factors (1:1 sim SDF <-> render SDF)
const APERTURE_HOSE_BODY_R_FACTOR: f32 = 0.42;
const APERTURE_PUMP_BODY_R_FACTOR: f32 = 0.46;
const APERTURE_BODY_LEN_FACTOR: f32    = 0.90;
const APERTURE_HOSE_TUBE_R_FACTOR: f32 = 0.135;

fn effectiveToolMode(mode: u32, invert: u32) -> u32 {
    if (invert != 0u) {
        if (mode == TOOL_HOSE)    { return TOOL_PUMP; }
        if (mode == TOOL_PUMP)    { return TOOL_HOSE; }
        if (mode == TOOL_AIRJET)  { return TOOL_AIR_VAC; }
        if (mode == TOOL_AIR_VAC) { return TOOL_AIRJET; }
    }
    return mode;
}

fn isApertureHardwareTool(eff_tool: u32) -> bool {
    return eff_tool == TOOL_AIRJET || eff_tool == TOOL_HOSE ||
           eff_tool == TOOL_PUMP   || eff_tool == TOOL_AIR_VAC;
}

fn apertureUpAxis(eff_tool: u32, tool_vel: vec3<f32>) -> vec3<f32> {
    if (eff_tool == TOOL_HOSE || eff_tool == TOOL_AIRJET) {
        let vl = length(tool_vel);
        var pour = select(vec3<f32>(0.0, -1.0, 0.0), tool_vel / vl, vl > 1.0e-4);
        if (pour.y > -0.25) {
            pour = normalize(vec3<f32>(pour.x, -0.25, pour.z));
        }
        return -pour;
    }
    let tilt = vec3<f32>(clamp(-tool_vel.x * 0.16, -0.28, 0.28), 1.0, clamp(-tool_vel.z * 0.16, -0.28, 0.28));
    return normalize(tilt);
}

struct ApertureBezier {
    b0: vec3<f32>,
    b1: vec3<f32>,
    b2: vec3<f32>,
    b3: vec3<f32>,
};

fn apertureHoseBezierControls(neck: vec3<f32>, ax_u: vec3<f32>, ctrl1: vec3<f32>, ctrl2: vec3<f32>, anchor: vec3<f32>) -> ApertureBezier {
    let _unused = ax_u;
    return ApertureBezier(neck, ctrl1, ctrl2, anchor);
}

fn evalApertureHosePoint(t: f32, b0: vec3<f32>, b1: vec3<f32>, b2: vec3<f32>, b3: vec3<f32>) -> vec3<f32> {
    let u = 1.0 - t;
    return (u * u * u) * b0 + (3.0 * u * u * t) * b1 + (3.0 * u * t * t) * b2 + (t * t * t) * b3;
}

const TOOL_STRENGTH_MIN: f32 = 0.20;
const TOOL_STRENGTH_MAX: f32 = 3.00;
const TOOL_RADIUS_MIN: f32   = 0.25;
const TOOL_RADIUS_MAX: f32   = 1.25;

// Unified 4-Row UI Tool Dropdown (exact 1:1 match to vulkan-fluid-sim/shaders/common/sim_shared.glsl)
const UI_TOOL_STIR: u32   = 0u;
const UI_TOOL_VORTEX: u32 = 1u;
const UI_TOOL_BLAST: u32  = 2u;
const UI_TOOL_HOSE: u32   = 3u;
const UI_TOOL_COUNT: u32  = 4u;

// Pure-Shader HUD Flags & Hover IDs (shared 1:1 between JS hit-test and WGSL render)
const HUD_FLAG_SHOW: u32           = 1u << 0u;
const HUD_FLAG_DROPDOWN: u32       = 1u << 1u;
const HUD_FLAG_INVERT: u32         = 1u << 2u;
const HUD_FLAG_DRAG_STRENGTH: u32  = 1u << 3u;
const HUD_FLAG_DRAG_RADIUS: u32    = 1u << 4u;
const HUD_FLAG_DRAG_PARTICLES: u32 = 1u << 5u;
const HUD_FLAG_HOSE_AIR: u32       = 1u << 6u;
const HUD_FLAG_MOBILE: u32         = 1u << 7u;

const HUD_HOVER_NONE: u32      = 0u;
const HUD_HOVER_DROPDOWN: u32  = 1u;
const HUD_HOVER_ITEM_0: u32    = 2u;
const HUD_HOVER_ITEM_1: u32    = 3u;
const HUD_HOVER_ITEM_2: u32    = 4u;
const HUD_HOVER_ITEM_3: u32    = 5u;
const HUD_HOVER_STRENGTH: u32  = 6u;
const HUD_HOVER_RADIUS: u32    = 7u;
const HUD_HOVER_INVERT: u32    = 8u;
const HUD_HOVER_MEDIUM: u32    = 9u;
const HUD_HOVER_PARTICLES: u32 = 10u;

// Shared HUD Layout in Logical Pixels (origin = top-left; divide fragCoord by dpi_scale)
const HUD_PANEL_X: f32      = 18.0;
const HUD_PANEL_Y: f32      = 18.0;
const HUD_PANEL_W: f32      = 244.0;
const HUD_PANEL_H: f32      = 278.0; // y = 18..296
const HUD_INNER_X0: f32     = 30.0;
const HUD_INNER_X1: f32     = 250.0; // width = 220
const HUD_TRACK_X0: f32     = 36.0;
const HUD_TRACK_X1: f32     = 244.0; // slider track width = 208
const HUD_DROPDOWN_Y0: f32  = 40.0;
const HUD_DROPDOWN_Y1: f32  = 68.0;
const HUD_MENU_Y0: f32      = 70.0;
const HUD_MENU_ROW_H: f32   = 30.0;  // 4 rows: y = 70..190
const HUD_STRENGTH_Y0: f32  = 92.0;
const HUD_STRENGTH_Y1: f32  = 114.0; // track center y = 103
const HUD_RADIUS_Y0: f32    = 138.0;
const HUD_RADIUS_Y1: f32    = 160.0; // track center y = 149
const HUD_INVERT_Y0: f32    = 172.0;
const HUD_INVERT_Y1: f32    = 198.0;
const HUD_MEDIUM_Y0: f32    = 206.0;
const HUD_MEDIUM_Y1: f32    = 232.0;
const HUD_PARTICLES_Y0: f32 = 256.0;
const HUD_PARTICLES_Y1: f32 = 278.0; // track center y = 267
const HUD_PARTICLES_LABEL_Y: f32 = 242.0;
const HUD_TOGGLE_ROW_STEP: f32   = 34.0;

// Context-sensitive HUD layout helpers (shared 1:1 with js/hose_physics.js & vulkan-fluid-sim)
// STIR omits INVERT + MEDIUM (panel_h=210); VORTEX/BLAST omit MEDIUM (panel_h=244); HOSE shows all (panel_h=278)
fn hudHasInvert(ui_tool: u32) -> bool {
    return ui_tool != UI_TOOL_STIR;
}

fn hudHasMedium(ui_tool: u32) -> bool {
    return ui_tool == UI_TOOL_HOSE;
}

fn hudRowShift(ui_tool: u32) -> f32 {
    return select(HUD_TOGGLE_ROW_STEP, 0.0, hudHasInvert(ui_tool))
         + select(HUD_TOGGLE_ROW_STEP, 0.0, hudHasMedium(ui_tool));
}

fn hudPanelH(ui_tool: u32) -> f32 {
    return HUD_PANEL_H - hudRowShift(ui_tool);
}

fn hudParticlesY0(ui_tool: u32) -> f32 {
    return HUD_PARTICLES_Y0 - hudRowShift(ui_tool);
}

fn hudParticlesY1(ui_tool: u32) -> f32 {
    return HUD_PARTICLES_Y1 - hudRowShift(ui_tool);
}

fn hudParticlesLabelY(ui_tool: u32) -> f32 {
    return HUD_PARTICLES_LABEL_Y - hudRowShift(ui_tool);
}

// SimUBO.flags bitmask
const SIM_FLAG_STATS: u32        = 1u << 0u;
const SIM_FLAG_FUSED_RASTER: u32 = 1u << 1u;
const SIM_FLAG_FLIP_Z_ORDER: u32 = 1u << 2u;

// Cell types stored in grid_mac_old.w
const CELL_AIR: f32   = 0.0;
const CELL_FLUID: f32 = 1.0;
const CELL_SOLID: f32 = 2.0;

// Scenario 0: dam_chamber geometry
const DAM_BAFFLE_MIN: vec3<f32> = vec3<f32>(3.65,  1.15,  0.0);
const DAM_BAFFLE_MAX: vec3<f32> = vec3<f32>(3.85,  4.00,  4.0);
const DAM_WATER_MIN: vec3<f32>  = vec3<f32>(0.036, 0.036, 0.036);
const DAM_WATER_MAX: vec3<f32>  = vec3<f32>(2.25,  3.45,  3.964);

// Scenario 1: air_cannon geometry
const CANNON_POOL_MIN: vec3<f32>   = vec3<f32>(0.036, 0.036, 0.036);
const CANNON_POOL_MAX: vec3<f32>   = vec3<f32>(5.964, 1.55,  3.964);
const CANNON_NOZZLE_POS: vec3<f32> = vec3<f32>(2.35,  3.55,  2.00);
const CANNON_NOZZLE_DIR: vec3<f32> = vec3<f32>(0.3192252, -0.9476789, 0.0);
const CANNON_NOZZLE_RADIUS: f32    = 0.38;

// Scenario 2: pressure_drop geometry
const DROP_POOL_MIN: vec3<f32>      = vec3<f32>(0.036, 0.036, 0.036);
const DROP_POOL_MAX: vec3<f32>      = vec3<f32>(5.964, 2.15,  3.964);
const DROP_CAVITY_CENTER: vec3<f32> = vec3<f32>(3.00,  0.95,  2.00);
const DROP_CAVITY_RADIUS: f32       = 0.62;

// Grid indexing helpers
fn gridIdx(c: vec3<i32>) -> u32 {
    return u32(c.x) + GRID_X * (u32(c.y) + GRID_Y * u32(c.z));
}

fn mgDim(level: i32) -> vec3<i32> {
    if (level == 0) { return MG_DIM_L0; }
    if (level == 1) { return MG_DIM_L1; }
    if (level == 2) { return MG_DIM_L2; }
    return MG_DIM_L3;
}

fn mgOffset(level: i32) -> u32 {
    if (level == 1) { return MG_OFF_L1; }
    if (level == 2) { return MG_OFF_L2; }
    return MG_OFF_L3;
}

fn mgIdx(level: i32, c: vec3<i32>) -> u32 {
    let d = mgDim(level);
    return mgOffset(level) + u32(c.x) + u32(d.x) * (u32(c.y) + u32(d.y) * u32(c.z));
}

fn inGrid(c: vec3<i32>) -> bool {
    return all(c >= vec3<i32>(0)) && all(c < GRID_DIM);
}

fn cellCenter(c: vec3<i32>) -> vec3<f32> {
    return DOMAIN_MIN + (vec3<f32>(c) + 0.5) * CELL_SIZE;
}

fn isScenarioSolid(p: vec3<f32>, scenario_id: u32) -> bool {
    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        return all(p >= DAM_BAFFLE_MIN) && all(p <= DAM_BAFFLE_MAX);
    }
    return false;
}

fn isBoundaryCell(c: vec3<i32>) -> bool {
    return c.x <= 0 || c.x >= i32(GRID_X) - 1 ||
           c.y <= 0 || c.y >= i32(GRID_Y) - 1 ||
           c.z <= 0 || c.z >= i32(GRID_Z) - 1;
}

// =============================================================================
// Zero-Extension FP16 Packing (core WGSL pack2x16float / unpack2x16float)
// =============================================================================
fn packF16x2(v: vec2<f32>) -> u32 {
    return pack2x16float(clamp(v, vec2<f32>(-65000.0), vec2<f32>(65000.0)));
}

fn unpackF16x2(p: u32) -> vec2<f32> {
    return unpack2x16float(p);
}

fn packF16x4(v: vec4<f32>) -> vec2<u32> {
    let c = clamp(v, vec4<f32>(-65000.0), vec4<f32>(65000.0));
    return vec2<u32>(pack2x16float(c.xy), pack2x16float(c.zw));
}

fn unpackF16x4(p: vec2<u32>) -> vec4<f32> {
    return vec4<f32>(unpack2x16float(p.x), unpack2x16float(p.y));
}

// =============================================================================
// 16-Byte Particle Position + Foam Packing (vec2<u32>: 20+19+19 XYZ + 6-bit foam)
// =============================================================================
const POS_MASK: vec3<u32>    = vec3<u32>(0xFFFFFu, 0x7FFFFu, 0x7FFFFu);
const POS_MAXF: vec3<f32>    = vec3<f32>(1048575.0, 524287.0, 524287.0);
const POS_INV_EXT: vec3<f32> = vec3<f32>(1.0 / 6.0, 1.0 / 4.0, 1.0 / 4.0);
const POS_STEP: vec3<f32>    = vec3<f32>(6.0 / 1048575.0, 4.0 / 524287.0, 4.0 / 524287.0);

fn mix32(x_in: u32) -> u32 {
    var x = x_in;
    x ^= x >> 16u;
    x *= 0x7feb352du;
    x ^= x >> 15u;
    x *= 0x846ca68bu;
    return x ^ (x >> 16u);
}

fn packPosFoam(p: vec3<f32>, foam: f32, pid: u32, step_idx: u32) -> vec2<u32> {
    let t = clamp((p - DOMAIN_MIN) * POS_INV_EXT, vec3<f32>(0.0), vec3<f32>(1.0));
    let q = vec3<u32>(round(t * POS_MAXF));
    let fs = clamp(foam, 0.0, 1.0) * 63.0;
    let rnd = f32(mix32(pid ^ mix32(step_idx)) >> 8u) * (1.0 / 16777216.0);
    let fq = min(63u, u32(floor(fs)) + select(0u, 1u, rnd < fract(fs)));
    return vec2<u32>(
        q.x | ((q.y & 0xFFFu) << 20u),
        (q.y >> 12u) | (q.z << 7u) | ((fq & 63u) << 26u)
    );
}

struct PackedPosFoam {
    packed: vec2<u32>,
    pos: vec3<f32>,
    foam: f32,
};

fn packPosFoamQ(p: vec3<f32>, foam: f32, pid: u32, step_idx: u32) -> PackedPosFoam {
    let t = clamp((p - DOMAIN_MIN) * POS_INV_EXT, vec3<f32>(0.0), vec3<f32>(1.0));
    let q = vec3<u32>(round(t * POS_MAXF));
    let fs = clamp(foam, 0.0, 1.0) * 63.0;
    let rnd = f32(mix32(pid ^ mix32(step_idx)) >> 8u) * (1.0 / 16777216.0);
    let fq = min(63u, u32(floor(fs)) + select(0u, 1u, rnd < fract(fs)));
    let out_pos = DOMAIN_MIN + vec3<f32>(q) * POS_STEP;
    let out_foam = f32(fq) * (1.0 / 63.0);
    let packed = vec2<u32>(
        q.x | ((q.y & 0xFFFu) << 20u),
        (q.y >> 12u) | (q.z << 7u) | ((fq & 63u) << 26u)
    );
    return PackedPosFoam(packed, out_pos, out_foam);
}

fn unpackPos(a: vec2<u32>) -> vec3<f32> {
    let q = vec3<u32>(
        a.x & POS_MASK.x,
        (a.x >> 20u) | ((a.y & 127u) << 12u),
        (a.y >> 7u) & POS_MASK.z
    );
    return DOMAIN_MIN + vec3<f32>(q) * POS_STEP;
}

fn unpackFoam(a: vec2<u32>) -> f32 {
    return f32(a.y >> 26u) * (1.0 / 63.0);
}

// =============================================================================
// 32-bit Compute Rasterizer Visibility Packing (shared across sim & render)
// Layout: [31:16] depth_u16 (0..65534, 65535=empty)
//         [15:10] speed_u6  (0..63  -> [0, 12] m/s)
//         [9:5]   foam_u5   (0..31  -> [0, 1])
//         [4:0]   press_u5  (0..31  -> [-8, +23] kPa)
// =============================================================================
const RASTER_EMPTY_U32: u32   = 0xFFFFFFFFu;
const RASTER_SPEED_MAX: f32   = 12.0;
const RASTER_PRESS_MIN: f32   = -8.0;
const RASTER_PRESS_SPAN: f32  = 31.0;
const RASTER_THICK_SCALE: f32 = 1024.0;

fn packRasterAttr16(speed: f32, foam: f32, local_p: f32) -> u32 {
    let s6 = u32(round(clamp(speed * (1.0 / RASTER_SPEED_MAX), 0.0, 1.0) * 63.0));
    let f5 = u32(round(clamp(foam, 0.0, 1.0) * 31.0));
    let p5 = u32(round(clamp((local_p - RASTER_PRESS_MIN) * (1.0 / RASTER_PRESS_SPAN), 0.0, 1.0) * 31.0));
    return (s6 << 10u) | (f5 << 5u) | p5;
}

fn packRasterVis(linear_depth: f32, speed: f32, foam: f32, local_p: f32, depth_bounds: vec4<f32>) -> u32 {
    let dn = clamp((linear_depth - depth_bounds.x) * depth_bounds.z, 0.0, 1.0);
    let d16 = u32(round(dn * 65534.0));
    return (d16 << 16u) | packRasterAttr16(speed, foam, local_p);
}

fn unpackRasterVis(packed: u32, depth_bounds: vec4<f32>) -> vec4<f32> {
    if (packed == RASTER_EMPTY_U32) {
        return vec4<f32>(1.0e4, 0.0, 0.0, 0.0);
    }
    let d16 = packed >> 16u;
    let s6  = (packed >> 10u) & 63u;
    let f5  = (packed >> 5u) & 31u;
    let p5  = packed & 31u;
    let linear_depth = depth_bounds.x + (f32(d16) / 65534.0) * (depth_bounds.y - depth_bounds.x);
    let rel_depth    = linear_depth - depth_bounds.w;
    let speed        = (f32(s6) / 63.0) * RASTER_SPEED_MAX;
    let foam         = f32(f5) / 31.0;
    let local_p      = RASTER_PRESS_MIN + (f32(p5) / 31.0) * RASTER_PRESS_SPAN;
    return vec4<f32>(rel_depth, speed, foam, local_p);
}

// =============================================================================
// Uniform Structs (100% 16-byte aligned, exact byte match to JS TypedArrays)
// =============================================================================

// SimUBO: 192 bytes (48 x 4-byte words)
struct SimUBO {
    num_particles: u32,
    frame_idx: u32,
    scenario_id: u32,
    flags: u32,

    dt: f32,
    sim_time: f32,
    air_coupling_strength: f32,
    gravity: f32,

    blast_pos_strength: vec4<f32>, // xyz = world pos, w = blast strength
    blast_dir_radius: vec4<f32>,   // xyz = unit dir, w = blast radius

    tool_pos_radius: vec4<f32>,    // xyz = world pos, w = radius
    tool_vel_strength: vec4<f32>,  // xyz = drag vel or aim dir, w = strength
    tool_params: vec4<u32>,        // x = mode (0..6), y = active, z = invert, w = preview

    mass_scale: f32,               // 1.0 at 8M
    thick_weight_scale: f32,       // 4.0 at 8M
    thick_mask: u32,               // 3u at 8M
    particle_spacing: f32,

    hose_anchor: vec4<f32>,        // xyz = ceiling anchor (3.0, 6.2, 2.0), w = stretch_ratio
    hose_ctrl: vec4<f32>,          // xyz = lower elastic node (b1), w = sway_amp
    hose_ctrl_vel: vec4<f32>,      // xyz = lower node vel, w = nozzle_body_radius
    hose_ctrl2: vec4<f32>,         // xyz = upper elastic node (b2), w = 0
};

// SimPush: 16 bytes (bound via dynamic-offset uniform buffer, stride 256 B)
struct SimPush {
    pass_param: i32,
    iter_idx: i32,
    sor_omega: f32,
    param_f: f32,
};

// SmoothPush: 16 bytes (bound via dynamic-offset uniform buffer, stride 256 B)
struct SmoothPush {
    dir_x: i32,
    dir_y: i32,
    filter_radius: i32,
    pass_idx: i32, // 0 = H pass (reads raster_vis), 1 = V pass (reads tex_smooth_in)
};

// RenderUBO: 544 bytes (136 x 4-byte words)
struct RenderUBO {
    view: mat4x4<f32>,
    proj: mat4x4<f32>,
    inv_view: mat4x4<f32>,
    inv_proj: mat4x4<f32>,

    cam_pos: vec4<f32>,       // xyz = camera world pos, w = focal_y_px
    domain_min: vec4<f32>,    // xyz = (0,0,0), w = particle_radius
    domain_max: vec4<f32>,    // xyz = (6,4,4), w = sim_time
    viewport_viz: vec4<f32>,  // x = width, y = height, z = viz_mode, w = scenario_id
    render_params: vec4<f32>, // x = pressure_scale, y = air_opacity, z = output_is_srgb, w = slice_z_norm
    blast_info: vec4<f32>,    // xyz = blast_pos, w = blast_strength
    depth_bounds: vec4<f32>,  // x = z_min, y = z_max, z = inv_z_span, w = tank_center_depth

    tool_pos_radius: vec4<f32>,
    tool_vel_strength: vec4<f32>,
    tool_params: vec4<u32>,

    hud_values: vec4<f32>,
    hud_state: vec4<u32>,       // x = 0 (HTML/CSS HUD in WebGPU), y = 0, z = ui_tool, w = 100
    hud_particles: vec4<f32>,   // x = norm, y = float(N), z = float(N_max), w = thick_weight_scale
    hud_particles_u: vec4<u32>, // x = N_active, y = N_max, z = thick_mask, w = 0

    hose_anchor: vec4<f32>,
    hose_ctrl: vec4<f32>,
    hose_ctrl_vel: vec4<f32>,
    hose_ctrl2: vec4<f32>,
};
