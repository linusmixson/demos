// =============================================================================
// 13. resample_particles.wgsl (+sim_physics)
// Single-Pass Atomic-Free Smooth GPU Particle Resampler (0.15M .. 64M+)
// Uses exact pure-u32 64-bit mul64 + restoring division (zero u64 extension!)
// =============================================================================

@group(0) @binding(1) var<uniform>             pc:      SimPush;
@group(0) @binding(2) var<storage, read>       pos_in:  array<vec2<u32>>;
@group(0) @binding(3) var<storage, read>       vel_in:  array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> pos_out: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read_write> vel_out: array<vec2<u32>>;

// Exact 32x32 -> 64-bit unsigned product (lo = x, hi = y)
fn mul64(a: u32, b: u32) -> vec2<u32> {
    let a0  = a & 0xFFFFu;
    let a1  = a >> 16u;
    let b0  = b & 0xFFFFu;
    let b1  = b >> 16u;
    let p00 = a0 * b0;
    let p01 = a0 * b1;
    let p10 = a1 * b0;
    let p11 = a1 * b1;
    let mid = (p00 >> 16u) + (p01 & 0xFFFFu) + (p10 & 0xFFFFu);
    let lo  = (p00 & 0xFFFFu) | ((mid & 0xFFFFu) << 16u);
    let hi  = p11 + (p01 >> 16u) + (p10 >> 16u) + (mid >> 16u);
    return vec2<u32>(lo, hi);
}

// Exact floor((a * b) / d) and ceil((a * b) / d) for any 0 <= a < d, b <= 2^32-1, d >= 1
fn mulDivRemU32(a: u32, b: u32, d: u32) -> vec2<u32> {
    let prod = mul64(a, b);
    var rem  = prod.y; // guaranteed < d because a < d
    let lsb  = prod.x;
    var q: u32 = 0u;
    for (var i: i32 = 31; i >= 0; i = i - 1) {
        let shift = u32(i);
        let bit   = (lsb >> shift) & 1u;
        let carry = (rem >= 0x80000000u);
        rem = (rem << 1u) | bit;
        if (carry || rem >= d) {
            rem -= d;
            q |= (1u << shift);
        }
    }
    return vec2<u32>(q, rem);
}

fn mulDivU32(a: u32, b: u32, d: u32) -> u32 {
    return mulDivRemU32(a, b, d).x;
}

fn mulDivCeilU32(a: u32, b: u32, d: u32) -> u32 {
    let qr = mulDivRemU32(a, b, d);
    return qr.x + select(0u, 1u, qr.y != 0u);
}

fn isPaddedScenarioSolid(p: vec3<f32>, scenario_id: u32) -> bool {
    if (scenario_id == SCENARIO_DAM_CHAMBER) {
        let pad: f32 = 0.008;
        let bmin = DAM_BAFFLE_MIN - vec3<f32>(pad, pad, 0.0);
        let bmax = DAM_BAFFLE_MAX + vec3<f32>(pad, 0.0, 0.0);
        return (p.x > bmin.x && p.x < bmax.x && p.y > bmin.y);
    }
    return isScenarioSolid(p, scenario_id);
}

@compute @workgroup_size(256, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let dst   = particleGlobalId(gid);
    let n_old = u32(pc.pass_param);
    let n_new = u32(pc.iter_idx);
    if (dst >= n_new || n_old == 0u || n_new == 0u) { return; }

    let src = mulDivU32(dst, n_old, n_new);
    var prev_src: u32 = 0xFFFFFFFFu;
    if (dst > 0u) {
        prev_src = mulDivU32(dst - 1u, n_old, n_new);
    }

    let raw_pos  = pos_in[src];
    let raw_vel  = vel_in[src];
    let jitter_r = pc.sor_omega;

    if (src != prev_src || jitter_r <= 0.0) {
        pos_out[dst] = raw_pos;
        vel_out[dst] = raw_vel;
        return;
    }

    // Extra upsampled daughter: deterministic isotropic 3D Fibonacci-ball jitter
    var first_dst: u32 = 0u;
    if (src > 0u) {
        first_dst = mulDivCeilU32(src, n_new, n_old);
    }
    var next_first: u32 = n_new;
    if (src + 1u < n_old) {
        next_first = mulDivCeilU32(src + 1u, n_new, n_old);
    }
    let rank       = dst - first_dst;
    let n_extra    = max(next_first - first_dst - 1u, 1u);

    let p_parent = unpackPos(raw_pos);
    let foam     = unpackFoam(raw_pos);

    let GOLDEN_ANGLE: f32 = 2.39996323;
    let h0 = mix32(src ^ 0x9E3779B9u);
    let h1 = mix32(src ^ (rank * 0x85EBCA6Bu) ^ (sim.frame_idx * 0xC2B2AE35u));

    let u_z   = (f32(rank) - 0.5) / f32(n_extra);
    let cos_t = clamp(
        1.0 - 2.0 * u_z + (f32(h1 & 0xFFu) * (1.0 / 256.0) - 0.5) * (1.0 / f32(n_extra)),
        -1.0, 1.0
    );
    let sin_t = sqrt(max(0.0, 1.0 - cos_t * cos_t));
    let phi_a = f32(h0 & 0xFFFFu) * (6.283185307 / 65536.0) + f32(rank) * GOLDEN_ANGLE;
    let u_r   = 0.15 + 0.85 * (f32((h1 >> 8u) & 0xFFFFu) * (1.0 / 65536.0));
    let r     = jitter_r * pow(u_r, 1.0 / 3.0);

    let dir   = vec3<f32>(sin_t * cos(phi_a), cos_t, sin_t * sin(phi_a));
    var child = clamp(p_parent + dir * r, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));

    if (isPaddedScenarioSolid(child, sim.scenario_id)) {
        let alt = clamp(p_parent - dir * r, DOMAIN_MIN + vec3<f32>(WALL_PAD), DOMAIN_MAX - vec3<f32>(WALL_PAD));
        child = select(alt, p_parent, isPaddedScenarioSolid(alt, sim.scenario_id));
    }

    pos_out[dst] = packPosFoam(child, foam, dst, sim.frame_idx);
    vel_out[dst] = raw_vel;
}
