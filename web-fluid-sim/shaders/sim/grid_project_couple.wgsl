// =============================================================================
// 7. grid_project_couple.wgsl (+sim_physics)
// 10x10x6 axial-halo LDS pressure projection + open-face dv + semi-implicit
// two-way interfacial drag + submerged AIR BLOWER bubble pressure preservation
// =============================================================================

@group(0) @binding(1) var<storage, read_write> grid_fluid_vel:    array<vec2<u32>>;
@group(0) @binding(2) var<storage, read_write> grid_air_curr:     array<vec2<u32>>;
@group(0) @binding(3) var<storage, read>       grid_mac_old:      array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> grid_mac_new:      array<vec2<u32>>;
@group(0) @binding(5) var<storage, read>       grid_pressure:     array<f32>;
@group(0) @binding(6) var<storage, read>       grid_pressure_rhs: array<u32>;

// 10x10x6 halo-padded LDS tiles = 600 * (4 + 4 + 8) = 9,600 B LDS
var<workgroup> sh_p:   array<f32, 600>;
var<workgroup> sh_ir:  array<f32, 600>;
var<workgroup> sh_mac: array<vec2<u32>, 600>;

struct ProjFaceResult {
    u: f32,
    open: bool,
};

fn shIdx(lc: vec3<i32>) -> u32 {
    return u32(lc.x + 10 * (lc.y + 10 * lc.z));
}

fn axialHaloCoord(lid: u32) -> vec3<i32> {
    if (lid < 64u) {
        let side = i32(lid >> 5u);
        let ly   = i32((lid >> 2u) & 7u) + 1;
        let lz   = i32(lid & 3u) + 1;
        return vec3<i32>(side * 9, ly, lz);
    } else if (lid < 128u) {
        let k    = lid - 64u;
        let side = i32(k >> 5u);
        let lx   = i32((k >> 2u) & 7u) + 1;
        let lz   = i32(k & 3u) + 1;
        return vec3<i32>(lx, side * 9, lz);
    } else {
        let k    = lid - 128u;
        let side = i32(k >> 6u);
        let ly   = i32((k >> 3u) & 7u) + 1;
        let lx   = i32(k & 7u) + 1;
        return vec3<i32>(lx, ly, side * 5);
    }
}

fn projectFaceLDS(sa: u32, sb: u32, u_old: f32, for_air_cell: bool, coup: f32) -> ProjFaceResult {
    let ira     = sh_ir[sa];
    let irb     = sh_ir[sb];
    let ira_abs = abs(ira);
    let irb_abs = abs(irb);
    if (ira_abs <= 0.0 || irb_abs <= 0.0) {
        return ProjFaceResult(0.0, false);
    }

    let ir_f = (2.0 * ira_abs * irb_abs) / (ira_abs + irb_abs);
    var pa   = select(sh_p[sa], 0.0, ira < 0.0);
    var pb   = select(sh_p[sb], 0.0, irb < 0.0);

    let a_air = (ira_abs > 10.0);
    let b_air = (irb_abs > 10.0);
    if (a_air != b_air) {
        if (for_air_cell) {
            if (!a_air && b_air) { pa *= coup; }
            if (a_air && !b_air) { pb *= coup; }
        } else {
            if (!a_air && b_air) { pb *= coup; }
            if (a_air && !b_air) { pa *= coup; }
        }
    }

    let u_new = u_old - (sim.dt * INV_CELL_SIZE * ir_f) * (pb - pa);
    return ProjFaceResult(clamp(u_new, -MAX_PARTICLE_SPEED, MAX_PARTICLE_SPEED), true);
}

fn openFaceDelta(dv_m: f32, open_m: bool, dv_p: f32, open_p: bool) -> f32 {
    if (open_m && open_p) { return 0.5 * (dv_m + dv_p); }
    if (open_m) { return dv_m; }
    if (open_p) { return dv_p; }
    return 0.0;
}

@compute @workgroup_size(8, 8, 4)
fn main(
    @builtin(workgroup_id) wid: vec3<u32>,
    @builtin(local_invocation_id) lid3: vec3<u32>,
    @builtin(local_invocation_index) lid: u32
) {
    let base = vec3<i32>(wid) * vec3<i32>(8, 8, 4);
    let lt   = vec3<i32>(lid3);
    let c    = base + lt;
    let si   = shIdx(lt + vec3<i32>(1));

    if (inGrid(c)) {
        let gi     = gridIdx(c);
        sh_p[si]   = grid_pressure[gi];
        sh_ir[si]  = unpackF16x2(grid_pressure_rhs[gi]).y;
        sh_mac[si] = grid_mac_old[gi];
    } else {
        sh_p[si]   = 0.0;
        sh_ir[si]  = 0.0;
        sh_mac[si] = vec2<u32>(0u);
    }

    let hlc = axialHaloCoord(lid);
    let hgc = base + hlc - vec3<i32>(1);
    let hsi = shIdx(hlc);
    if (inGrid(hgc)) {
        let gi      = gridIdx(hgc);
        sh_p[hsi]   = grid_pressure[gi];
        sh_ir[hsi]  = unpackF16x2(grid_pressure_rhs[gi]).y;
        sh_mac[hsi] = grid_mac_old[gi];
    } else {
        sh_p[hsi]   = 0.0;
        sh_ir[hsi]  = 0.0;
        sh_mac[hsi] = vec2<u32>(0u);
    }
    workgroupBarrier();

    if (!inGrid(c)) { return; }

    let idx         = gridIdx(c);
    let inv_rho     = sh_ir[si];
    let inv_rho_abs = abs(inv_rho);

    if (inv_rho_abs <= 0.0) {
        grid_mac_new[idx]   = vec2<u32>(0u);
        grid_fluid_vel[idx] = vec2<u32>(0u);
        grid_air_curr[idx]  = vec2<u32>(0u);
        return;
    }

    let self_air = (inv_rho_abs > 10.0);
    let vented   = (inv_rho < 0.0);
    let coup     = clamp(sim.air_coupling_strength, 0.0, 2.0);

    let raw_phi = unpack2x16float(grid_fluid_vel[idx].y).y;
    let phi     = clamp(raw_phi, 0.0, 1.0);

    let u_minus_old = unpackF16x4(sh_mac[si]).xyz;
    let rxm = projectFaceLDS(si - 1u,   si, u_minus_old.x, self_air, coup);
    let rym = projectFaceLDS(si - 10u,  si, u_minus_old.y, self_air, coup);
    let rzm = projectFaceLDS(si - 100u, si, u_minus_old.z, self_air, coup);
    let u_minus_proj = vec3<f32>(rxm.u, rym.u, rzm.u);

    let u_plus_old = vec3<f32>(
        unpack2x16float(sh_mac[si + 1u].x).x,
        unpack2x16float(sh_mac[si + 10u].x).y,
        unpack2x16float(sh_mac[si + 100u].y).x
    );
    let rxp = projectFaceLDS(si, si + 1u,   u_plus_old.x, self_air, coup);
    let ryp = projectFaceLDS(si, si + 10u,  u_plus_old.y, self_air, coup);
    let rzp = projectFaceLDS(si, si + 100u, u_plus_old.z, self_air, coup);
    let u_plus_proj = vec3<f32>(rxp.u, ryp.u, rzp.u);

    var u_center_new = 0.5 * (u_minus_proj + u_plus_proj);

    let dv_m = u_minus_proj - u_minus_old;
    let dv_p = u_plus_proj  - u_plus_old;
    var dv_center = vec3<f32>(
        openFaceDelta(dv_m.x, rxm.open, dv_p.x, rxp.open),
        openFaceDelta(dv_m.y, rym.open, dv_p.y, ryp.open),
        openFaceDelta(dv_m.z, rzm.open, dv_p.z, rzp.open)
    );

    // Semi-implicit strictly dissipative interfacial aerodynamic drag (unrolled, zero local var arrays!)
    if (!self_air && coup > 1.0e-4) {
        var air_vel_sum = vec3<f32>(0.0);
        var air_cnt     = 0.0;
        if (sh_ir[si - 1u]   > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si - 1u]).xyz,   MAX_AIR_SPEED); air_cnt += 1.0; }
        if (sh_ir[si + 1u]   > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si + 1u]).xyz,   MAX_AIR_SPEED); air_cnt += 1.0; }
        if (sh_ir[si - 10u]  > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si - 10u]).xyz,  MAX_AIR_SPEED); air_cnt += 1.0; }
        if (sh_ir[si + 10u]  > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si + 10u]).xyz,  MAX_AIR_SPEED); air_cnt += 1.0; }
        if (sh_ir[si - 100u] > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si - 100u]).xyz, MAX_AIR_SPEED); air_cnt += 1.0; }
        if (sh_ir[si + 100u] > 10.0) { air_vel_sum += clampSpeed(unpackF16x4(sh_mac[si + 100u]).xyz, MAX_AIR_SPEED); air_cnt += 1.0; }

        if (air_cnt > 0.0) {
            let u_air_nb = air_vel_sum / air_cnt;
            let du       = u_air_nb - u_center_new;
            let k_drag   = clamp(0.075 * coup * min(length(du), 30.0) * sim.dt, 0.0, 0.22);
            var dv_drag  = clampSpeed(k_drag * du, 3.0);
            if (dv_drag.x < 0.0 && !rxm.open) { dv_drag.x = 0.0; }
            if (dv_drag.x > 0.0 && !rxp.open) { dv_drag.x = 0.0; }
            if (dv_drag.y < 0.0 && !rym.open) { dv_drag.y = 0.0; }
            if (dv_drag.y > 0.0 && !ryp.open) { dv_drag.y = 0.0; }
            if (dv_drag.z < 0.0 && !rzm.open) { dv_drag.z = 0.0; }
            if (dv_drag.z > 0.0 && !rzp.open) { dv_drag.z = 0.0; }
            u_center_new += dv_drag;
            dv_center    += dv_drag;
        }
    } else if (self_air && !vented && coup > 1.0e-4) {
        var fl_vel_sum = vec3<f32>(0.0);
        var fl_cnt     = 0.0;
        var nir: f32;
        nir = sh_ir[si - 1u];   if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si - 1u]).xyz;   fl_cnt += 1.0; }
        nir = sh_ir[si + 1u];   if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si + 1u]).xyz;   fl_cnt += 1.0; }
        nir = sh_ir[si - 10u];  if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si - 10u]).xyz;  fl_cnt += 1.0; }
        nir = sh_ir[si + 10u];  if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si + 10u]).xyz;  fl_cnt += 1.0; }
        nir = sh_ir[si - 100u]; if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si - 100u]).xyz; fl_cnt += 1.0; }
        nir = sh_ir[si + 100u]; if (nir > 0.0 && nir <= 10.0) { fl_vel_sum += unpackF16x4(sh_mac[si + 100u]).xyz; fl_cnt += 1.0; }

        if (fl_cnt > 0.0) {
            let u_fl_nb = fl_vel_sum / fl_cnt;
            let air_fl_blend = clamp(1.0 - exp(-23.8 * coup * sim.dt), 0.0, 0.45); // 0.180 at dt=1/120, rate-invariant at 1/60
            u_center_new = mix(u_center_new, u_fl_nb, air_fl_blend);
        }
    }

    u_center_new = clampSpeed(u_center_new, select(MAX_PARTICLE_SPEED, MAX_AIR_SPEED, self_air));
    dv_center    = clampSpeed(dv_center, MAX_PARTICLE_SPEED);

    let p_self = select(clamp(sh_p[si], -MAX_PRESSURE, MAX_PRESSURE), 0.0, vented);
    var air_dp_out = select(0.0, p_self, self_air);

    // Submerged AIR BLOWER: preserve positive bubble pressure in transitional frothy cells
    if (!self_air && phi < 0.65 && sim.tool_params.y != 0u && sim.tool_vel_strength.w > 1.0e-4 &&
        effectiveToolMode(sim.tool_params.x, sim.tool_params.z) == TOOL_AIRJET) {
        let pos_c = cellCenter(c);
        let R_b   = max(sim.tool_pos_radius.w, 0.20);
        let jdir  = -apertureUpAxis(TOOL_AIRJET, sim.tool_vel_strength.xyz);
        let mrel  = pos_c - (sim.tool_pos_radius.xyz + jdir * (0.22 * R_b));
        let r_b   = R_b * 1.45;
        let mr2   = dot(mrel, mrel);
        let str   = clamp(sim.tool_vel_strength.w, 0.0, 3.0);
        var w_bub: f32 = 0.0;
        if (mr2 < r_b * r_b) {
            w_bub = smoothstep(r_b, 0.0, sqrt(mr2));
        }
        if (mrel.y > -0.15 * R_b && mrel.y < 2.6 * R_b) {
            let r_xz = length(mrel.xz);
            let rp   = R_b * (0.72 + 0.25 * max(mrel.y / R_b, 0.0));
            if (r_xz < rp) {
                let wp = smoothstep(rp, 0.0, r_xz) * smoothstep(2.6 * R_b, 0.4 * R_b, mrel.y);
                w_bub = max(w_bub, wp * 0.85);
            }
        }
        if (w_bub > 0.01) {
            let bub_frac = clamp(1.0 - phi / 0.65, 0.0, 1.0);
            air_dp_out = clamp(max(p_self, 7.5 * str * w_bub) * bub_frac, 0.0, 26.0);
        }
    }

    if (!self_air) {
        grid_mac_new[idx] = packF16x4(vec4<f32>(u_center_new, p_self));
    }
    grid_fluid_vel[idx] = packF16x4(vec4<f32>(dv_center, phi));
    grid_air_curr[idx]  = packF16x4(vec4<f32>(
        clampSpeed(u_center_new, MAX_AIR_SPEED),
        air_dp_out
    ));
}
