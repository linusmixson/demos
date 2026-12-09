// =============================================================================
// 8. g2p_advect.wgsl (+sim_physics)
// Mega-fused Fluid-Masked G2P + Adaptive FLIP/PIC + RK2 Advection + Wall/Baffle
// & Aperture Solid-Body Collision + Pump Capture + Single-Pass Compute Rasterizer
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:             SimPush;
@group(0) @binding(2) var<storage, read_write> pos_aux:        array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> vel_aux:        array<vec2<u32>>;
@group(0) @binding(4) var<storage, read>       grid_fluid_vel: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read>       grid_mac_new:   array<vec2<u32>>;

@group(1) @binding(0) var<uniform>             ren:            RenderUBO;
@group(1) @binding(1) var<storage, read_write> raster_vis:     array<atomic<u32>>;
@group(1) @binding(2) var<storage, read_write> raster_thick:   array<atomic<u32>>;

const PARTICLE_VOL_8M: f32 = 3.5e-6;

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let tid = particleGlobalId(gid);
    if (tid >= sim.num_particles) { return; }

    // Front-to-back index traversal when viewing from +Z establishes early-Z immediately
    let id = select(tid, sim.num_particles - 1u - tid, (sim.flags & SIM_FLAG_FLIP_Z_ORDER) != 0u);

    // Uniform tool flags only (zero ApertureBodyRig register/stack allocation on normal frames!)
    let tool_on      = (sim.tool_params.y != 0u);
    let eff_tool     = select(0u, effectiveToolMode(sim.tool_params.x, sim.tool_params.z), tool_on);
    let has_aperture = tool_on && isApertureHardwareTool(eff_tool);
    let pump_active  = has_aperture && (eff_tool == TOOL_PUMP) && (sim.num_particles > PUMP_MIN_PARTICLES);

    // =========================================================================
    // STAGE A: Fluid-Masked G2P + Full-Gravity FLIP/PIC + RK2 Advection
    // =========================================================================
    let pa = pos_aux[id];
    let va = unpackF16x4(vel_aux[id]);

    var pos  = unpackPos(pa);
    var foam = unpackFoam(pa);
    var vel  = va.xyz;

    if (isBadVec3(pos) || isBadVec3(vel)) {
        pos  = vec3<f32>(3.0, 1.0, 2.0);
        vel  = vec3<f32>(0.0);
        foam = 0.0;
    }

    // Unrolled cell-center trilinear G2P (strictly masked to FLUID cells)
    let cell_pos = (pos - DOMAIN_MIN) * INV_CELL_SIZE;
    let gpos     = cell_pos - 0.5;
    let b        = clamp(vec3<i32>(floor(gpos)), vec3<i32>(0), GRID_DIM - vec3<i32>(2));
    let f        = clamp(gpos - vec3<f32>(b), vec3<f32>(0.0), vec3<f32>(1.0));

    let sy   = GRID_X;
    let sz   = GRID_X * GRID_Y;
    let i000 = gridIdx(b);
    let i001 = i000 + sz;

    let wx0 = 1.0 - f.x; let wx1 = f.x;
    let wy0 = 1.0 - f.y; let wy1 = f.y;
    let wz0 = 1.0 - f.z; let wz1 = f.z;

    let w00 = wx0 * wy0; let w10 = wx1 * wy0;
    let w01 = wx0 * wy1; let w11 = wx1 * wy1;

    var pic_p_sum = vec4<f32>(0.0);
    var dv_sum    = vec3<f32>(0.0);
    var phi_loc: f32 = 0.0;
    var w_fluid: f32 = 0.0;

    // Fully unrolled 8-corner register-only G2P (zero local var arrays -> zero Metal stack spills!)
    {
        let wk = w00 * wz0;
        let d  = unpackF16x4(grid_fluid_vel[i000]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[i000]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w10 * wz0;
        let ci = i000 + 1u;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w01 * wz0;
        let ci = i000 + sy;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w11 * wz0;
        let ci = i000 + sy + 1u;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w00 * wz1;
        let d  = unpackF16x4(grid_fluid_vel[i001]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[i001]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w10 * wz1;
        let ci = i001 + 1u;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w01 * wz1;
        let ci = i001 + sy;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }
    {
        let wk = w11 * wz1;
        let ci = i001 + sy + 1u;
        let d  = unpackF16x4(grid_fluid_vel[ci]);
        phi_loc += wk * d.w;
        if (d.w > 0.08) { pic_p_sum += wk * unpackF16x4(grid_mac_new[ci]); dv_sum += wk * d.xyz; w_fluid += wk; }
    }

    let inv_wf  = select(0.0, 1.0 / w_fluid, w_fluid > 1.0e-5);
    let v_pic   = select(vel + vec3<f32>(0.0, sim.gravity * sim.dt, 0.0), pic_p_sum.xyz * inv_wf, inv_wf > 0.0);
    var p_loc   = pic_p_sum.w * inv_wf;
    let dv_grid = dv_sum * inv_wf;

    var dv_tool = vec3<f32>(0.0);
    if (sim.tool_params.y != 0u) {
        dv_tool = computeInteractiveFluidImpulse(pos, vel, sim.dt);
    }
    let v_flip  = vel + vec3<f32>(0.0, sim.gravity * sim.dt, 0.0) + dv_tool + dv_grid;
    let flip_w  = mix(0.84, 0.92, smoothstep(0.6, 4.0, length(v_pic)));
    var v_new   = mix(v_pic, v_flip, flip_w);
    v_new *= pc.sor_omega; // precomputed exp(-0.15 * dt)
    v_new = clampSpeed(v_new, MAX_PARTICLE_SPEED);

    var speed      = length(v_new);
    let dv_mag     = length(dv_grid);
    let surface    = 1.0 - smoothstep(0.25, 0.88, phi_loc);
    let foam_gen   = smoothstep(2.4, 8.8, speed) * (0.30 + 0.70 * surface)
                   + smoothstep(1.0, 4.5, dv_mag) * 0.55;
    foam = clamp(max(foam * pc.param_f, foam_gen), 0.0, 1.0); // pc.param_f = exp(-1.5 * dt)

    // Submerged AIR BLOWER bubble aeration foam (uniform-gated -> 0 cost when off)
    if (has_aperture && eff_tool == TOOL_AIRJET) {
        let R_b  = max(sim.tool_pos_radius.w, 0.20);
        let jdir = -apertureUpAxis(TOOL_AIRJET, sim.tool_vel_strength.xyz);
        let mrel = pos - (sim.tool_pos_radius.xyz + jdir * (0.25 * R_b));
        let mr2  = dot(mrel, mrel);
        let r_c  = R_b * 1.35;
        var w_b: f32 = 0.0;
        if (mr2 < r_c * r_c) {
            w_b = smoothstep(r_c, 0.0, sqrt(mr2));
        }
        if (mrel.y > -0.15 * R_b && mrel.y < 3.0 * R_b) {
            let r_xz = length(mrel.xz);
            let rp   = R_b * (0.72 + 0.28 * max(mrel.y / R_b, 0.0));
            if (r_xz < rp) {
                let wp = smoothstep(rp, 0.0, r_xz)
                       * smoothstep(-0.15 * R_b, 0.25 * R_b, mrel.y)
                       * smoothstep(3.0 * R_b, 0.65 * R_b, mrel.y);
                w_b = max(w_b, wp * 0.90);
            }
        }
        if (w_b > 0.01) {
            let str_b = clamp(sim.tool_vel_strength.w, 0.2, 2.5);
            foam = min(1.0, foam + 0.55 * w_b * str_b);
        }
    }

    // RK2 Midpoint Advection
    let mid_pos = clamp(pos + 0.5 * sim.dt * v_new,
                        DOMAIN_MIN + vec3<f32>(WALL_PAD),
                        DOMAIN_MAX - vec3<f32>(WALL_PAD));
    let cur_c = clamp(vec3<i32>(floor(cell_pos)), vec3<i32>(1), GRID_DIM - vec3<i32>(2));
    let mid_c = clamp(vec3<i32>(floor((mid_pos - DOMAIN_MIN) * INV_CELL_SIZE)), vec3<i32>(1), GRID_DIM - vec3<i32>(2));

    var v_adv = v_new;
    if (any(mid_c != cur_c)) {
        let mid_i = gridIdx(mid_c);
        if (unpackF16x4(grid_fluid_vel[mid_i]).w > 0.20) {
            let v_grid_mid = unpackF16x4(grid_mac_new[mid_i]).xyz;
            v_adv = clamp(v_new + 0.5 * (v_grid_mid - v_pic), vec3<f32>(-MAX_PARTICLE_SPEED), vec3<f32>(MAX_PARTICLE_SPEED));
        }
    }

    var pos_next = pos + sim.dt * v_adv;
    let wall_hit = collideParticleBounds(&pos_next, &v_new, sim.scenario_id, id);

    if (isBadVec3(pos_next) || isBadVec3(v_new)) {
        pos_next = vec3<f32>(3.0, 1.0, 2.0);
        v_new    = vec3<f32>(0.0);
        foam     = 0.0;
        p_loc    = 0.0;
        speed    = 0.0;
    } else if (wall_hit) {
        speed = length(v_new);
    }
    pos_next = clamp(pos_next, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));
    p_loc    = clamp(p_loc, -MAX_PRESSURE, MAX_PRESSURE);

    // Blue Pump capture: stamp devoured particles for portal_compact.wgsl (id >= 1024u safety floor)
    if (pump_active && id >= 1024u) {
        let d_portal = pos_next - sim.tool_pos_radius.xyz;
        let cap_r    = max(sim.tool_pos_radius.w, 0.20) * 0.72;
        if (dot(d_portal, d_portal) < cap_r * cap_r) {
            pos_aux[id] = vec2<u32>(PARTICLE_DEAD_SENTINEL, PARTICLE_DEAD_SENTINEL);
            return;
        }
    }

    // Physical particle-vs-Aperture solid collision (only builds rig when Aperture tool is active!)
    if (has_aperture) {
        let ap_rig = buildApertureBodyRig();
        if (aperturePointInBounds(ap_rig, pos_next, 0.02)) {
            let sdf = evalApertureBodySDF(ap_rig, pos_next);
            if (sdf.d < 0.0) {
                pos_next += sdf.n * (0.012 - sdf.d);
                let rel_vn = dot(v_new - sdf.v, sdf.n);
                if (rel_vn < 0.0) {
                    v_new -= sdf.n * (1.15 * rel_vn);
                    foam = min(1.0, foam + 0.25 * clamp(-rel_vn / 6.0, 0.0, 1.0));
                }
                v_new = clampSpeed(v_new, MAX_PARTICLE_SPEED);
                let _wh2 = collideParticleBounds(&pos_next, &v_new, sim.scenario_id, id);
                pos_next = clamp(pos_next, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));
                speed    = length(v_new);
            }
        }
    }

    // Pack ONCE via shared packPosFoamQ (committed quantized values match paused redraws bit-for-bit)
    let pf = packPosFoamQ(pos_next, foam, id, sim.frame_idx);
    pos_aux[id] = pf.packed;
    vel_aux[id] = packF16x4(vec4<f32>(v_new, p_loc));

    pos_next = pf.pos;
    foam     = pf.foam;

    // =========================================================================
    // STAGE C: Fused Single-Pass Compute Rasterizer (Zero DRAM re-read!)
    // =========================================================================
    if ((sim.flags & SIM_FLAG_FUSED_RASTER) == 0u) { return; }

    let view_pos   = ren.view * vec4<f32>(pos_next, 1.0);
    let view_depth = -view_pos.z;
    if (!(view_depth > 0.08) || isBadFloat(view_depth)) { return; }

    let clip_pos = ren.proj * view_pos;
    let inv_w    = 1.0 / max(clip_pos.w, 1.0e-6);
    let ndc      = clip_pos.xyz * inv_w;
    if (abs(ndc.x) > 1.06 || abs(ndc.y) > 1.06 || ndc.z < 0.0 || ndc.z > 1.0) { return; }

    let W        = i32(ren.viewport_viz.x + 0.5);
    let H        = i32(ren.viewport_viz.y + 0.5);
    let viz_mode = u32(ren.viewport_viz.z + 0.5);
    let fx       = (ndc.x * 0.5 + 0.5) * ren.viewport_viz.x;
    let fy       = (ndc.y * 0.5 + 0.5) * ren.viewport_viz.y;

    // Stage C.1: Dynamic power-of-2 strided half-res thickness & spray accumulation
    if ((viz_mode == VIZ_COMBINED || viz_mode == VIZ_FLUID_ONLY) && ((id & sim.thick_mask) == 0u)) {
        let HW   = max(W >> 1u, 1);
        let HH   = max(H >> 1u, 1);
        let hx   = clamp(i32(fx * 0.5), 0, HW - 1);
        let hy   = clamp(i32(fy * 0.5), 0, HH - 1);
        let hidx = u32(hy * HW + hx);

        let half_pix_w    = (2.0 * view_depth) / max(ren.cam_pos.w, 1.0);
        let half_pix_area = max(half_pix_w * half_pix_w, 1.0e-6);
        let thick_w       = max(sim.thick_weight_scale, 1.0e-4);
        let dL_eff        = clamp((PARTICLE_VOL_8M * thick_w) / half_pix_area, 0.001, max(1.0, 0.25 * thick_w));

        let t_add = max(1u, u32(round(dL_eff * RASTER_THICK_SCALE)));
        atomicAdd(&raster_thick[hidx * 2u], t_add);
        if (foam > 0.06) {
            let f_add = u32(round(f32(t_add) * foam));
            if (f_add != 0u) { atomicAdd(&raster_thick[hidx * 2u + 1u], f_add); }
        }
    }

    // Stage C.2: Tapered spherical footprint + Non-Atomic Early-Z + 32-bit atomicMin
    let base_r      = max(ren.domain_min.w, 0.0045);
    let spray_taper = mix(1.0, 0.64, smoothstep(0.28, 0.88, foam));
    let mode_scale  = select(1.36 * spray_taper, 1.02, viz_mode == VIZ_PRESSURE_PARTICLES);
    let radius_w    = base_r * mode_scale;
    // Allow slightly wider screen-space spheres on sparse mobile tiers (<500K) so 150K-350K
    // particles stay watertight at crisp 1.5x-2.0x Retina DPR; desktop 8M stays exact 5.2px.
    let max_r_px    = select(5.2, 7.5, sim.mass_scale > 16.0);
    let r_px        = clamp((radius_w * ren.cam_pos.w) / view_depth, 0.55, max_r_px);

    let x0 = max(i32(floor(fx - r_px)), 0);
    let x1 = min(i32(ceil(fx + r_px)) - 1, W - 1);
    let y0 = max(i32(floor(fy - r_px)), 0);
    let y1 = min(i32(ceil(fy + r_px)) - 1, H - 1);
    if (x0 > x1 || y0 > y1) { return; }

    let front_d   = view_depth - radius_w;
    let z_min     = ren.depth_bounds.x;
    let inv_span  = ren.depth_bounds.z;
    let front_d16 = u32(round(clamp((front_d - z_min) * inv_span, 0.0, 1.0) * 65534.0));

    // Fast collapsed convex early-Z cull
    let cpx = clamp(i32(fx), x0, x1);
    let cpy = clamp(i32(fy), y0, y1);
    if ((atomicLoad(&raster_vis[u32(cpy * W + cpx)]) >> 16u) <= front_d16) {
        if (x0 == x1 && y0 == y1) { return; }
        var occluded = ((atomicLoad(&raster_vis[u32(y0 * W + x0)]) >> 16u) <= front_d16);
        if (occluded && x1 != x0) { occluded = ((atomicLoad(&raster_vis[u32(y0 * W + x1)]) >> 16u) <= front_d16); }
        if (occluded && y1 != y0) {
            occluded = ((atomicLoad(&raster_vis[u32(y1 * W + x0)]) >> 16u) <= front_d16);
            if (occluded && x1 != x0) { occluded = ((atomicLoad(&raster_vis[u32(y1 * W + x1)]) >> 16u) <= front_d16); }
        }
        if (occluded) { return; }
    }

    let inv_r     = 1.0 / r_px;
    var have_attr = false;
    var attr16: u32 = 0u;

    for (var py: i32 = y0; py <= y1; py = py + 1) {
        let dy  = (f32(py) + 0.5 - fy) * inv_r;
        let dy2 = dy * dy;
        if (dy2 >= 1.0) { continue; }
        let row_off = u32(py * W);

        for (var px: i32 = x0; px <= x1; px = px + 1) {
            let dx = (f32(px) + 0.5 - fx) * inv_r;
            let r2 = dx * dx + dy2;
            if (r2 > 1.0) { continue; }

            let pidx    = row_off + u32(px);
            let cur_d16 = atomicLoad(&raster_vis[pidx]) >> 16u;
            if (cur_d16 <= front_d16) { continue; }

            let nz       = sqrt(max(0.0, 1.0 - r2));
            let sphere_d = view_depth - radius_w * nz;
            let d16      = u32(round(clamp((sphere_d - z_min) * inv_span, 0.0, 1.0) * 65534.0));

            if (cur_d16 > d16) {
                if (!have_attr) {
                    attr16    = packRasterAttr16(speed, foam, p_loc);
                    have_attr = true;
                }
                atomicMin(&raster_vis[pidx], (d16 << 16u) | attr16);
            }
        }
    }
}
