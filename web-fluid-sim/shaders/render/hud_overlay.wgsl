// =============================================================================
// Dedicated 3-Quad Pure-Shader 3x5 Bitmap-Font + SDF HUD, Legend & Controls Hint
// Drawn in the SAME RenderPass after fluid_composite via draw(6, 3, 0, 0)
//   iid == 0: Top-left interactive tool HUD
//   iid == 1: Bottom-right air pressure / particle speed legend
//   iid == 2: Top-right discrete mouse controls hint ("LEFT: TOOL / RIGHT: ROTATE")
// Premultiplied alpha (srcFactor: 'one', dstFactor: 'one-minus-src-alpha') ->
// Zero local var arrays (pure register switch lookups -> < 0.03 ms!).
// =============================================================================

@group(0) @binding(0) var<uniform> ren: RenderUBO;

const HINT_PANEL_W: f32 = 132.0;
const HINT_PANEL_H: f32 = 42.0;

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) @interpolate(flat) kind: u32,
};

struct LegendRect {
    bmin: vec2<f32>,
    box_w: f32,
    box_h: f32,
    s: f32,
};

// Shared legend layout between vs_main quad bounds and evalLegend SDF.
// Wide desktop (>= 760x520 CSS px) is 100% bit-for-bit unchanged;
// narrow/portrait/mobile-landscape viewports scale cleanly to width and lift above the mobile dock.
fn legendLayout(vp: vec2<f32>) -> LegendRect {
    let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
    let vp_log = vp / dpi;

    if (vp_log.x >= 760.0 && vp_log.y >= 520.0) {
        let s = clamp(vp.y / 720.0, 0.75, 1.8);
        let box_w = 244.0 * s;
        let box_h = 56.0  * s;
        let pad   = 16.0  * s;
        let bmin  = vec2<f32>(vp.x - pad - box_w, vp.y - pad - box_h);
        return LegendRect(bmin, box_w, box_h, s);
    }

    let pad_x = 12.0 * dpi;
    let pad_y = select(134.0, 148.0, vp_log.y > vp_log.x) * dpi;
    let s_w = (vp.x * 0.52) / 244.0;
    let s_h = (vp.y * 0.16) / 56.0;
    let s_max_fit = max((vp.x - 2.0 * pad_x) / 244.0, 0.35);
    let s = min(clamp(min(0.84 * dpi, min(s_w, s_h)), 0.56 * dpi, 1.25 * dpi), s_max_fit);
    let box_w = 244.0 * s;
    let box_h = 56.0  * s;
    let bmin  = floor(vec2<f32>(max(pad_x, vp.x - pad_x - box_w), max(pad_x, vp.y - pad_y - box_h)));
    return LegendRect(bmin, box_w, box_h, s);
}

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
    let vp = max(ren.viewport_viz.xy, vec2<f32>(1.0));
    let viz_mode = u32(ren.viewport_viz.z + 0.5);
    var out: VsOut;
    out.kind = iid;

    var rmin = vec2<f32>(0.0);
    var rmax = vec2<f32>(0.0);
    var visible = false;

    if (iid == 0u) {
        if ((ren.hud_state.x & HUD_FLAG_SHOW) != 0u) {
            let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
            let ui_tool = min(ren.hud_state.z, UI_TOOL_COUNT - 1u);
            let y_shift = select(68.0, select(34.0, 0.0, ui_tool == UI_TOOL_HOSE), ui_tool != UI_TOOL_STIR);
            let panel_h = HUD_PANEL_H - y_shift;
            rmin = vec2<f32>(HUD_PANEL_X - 10.0, HUD_PANEL_Y - 10.0) * dpi;
            rmax = vec2<f32>(HUD_PANEL_X + HUD_PANEL_W + 10.0, HUD_PANEL_Y + panel_h + 12.0) * dpi;
            visible = true;
        }
    } else if (iid == 1u) {
        if (viz_mode != VIZ_FLUID_ONLY) {
            let lr = legendLayout(vp);
            rmin = lr.bmin - vec2<f32>(2.0);
            rmax = lr.bmin + vec2<f32>(lr.box_w + 2.0, lr.box_h + 2.0);
            visible = true;
        }
    } else {
        let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
        let vp_log = vp / dpi;
        if ((ren.hud_state.x & HUD_FLAG_SHOW) != 0u &&
            (ren.hud_state.x & HUD_FLAG_MOBILE) == 0u &&
            vp_log.x >= 680.0) {
            let hmin = vec2<f32>(floor(vp_log.x - HUD_PANEL_X - HINT_PANEL_W), HUD_PANEL_Y);
            let hmax = hmin + vec2<f32>(HINT_PANEL_W, HINT_PANEL_H);
            rmin = (hmin - vec2<f32>(8.0, 8.0)) * dpi;
            rmax = (hmax + vec2<f32>(8.0, 10.0)) * dpi;
            visible = true;
        }
    }

    if (!visible) {
        out.pos = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        return out;
    }

    let cx = select(0.0, 1.0, vid == 1u || vid == 4u || vid == 5u);
    let cy = select(0.0, 1.0, vid == 2u || vid == 3u || vid == 5u);
    let p = mix(rmin, rmax, vec2<f32>(cx, cy));
    let ndc = vec2<f32>((p.x / vp.x) * 2.0 - 1.0, 1.0 - (p.y / vp.y) * 2.0);
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    return out;
}

struct Premul {
    rgb: vec3<f32>,
    a: f32,
};

fn overColor(dst: Premul, c: vec3<f32>, a: f32) -> Premul {
    let oma = 1.0 - a;
    return Premul(dst.rgb * oma + c * a, dst.a * oma + a);
}

fn addGlow(dst: Premul, g: vec3<f32>) -> Premul {
    return Premul(dst.rgb + g, dst.a);
}

fn airPressureColor(p_norm: f32) -> vec3<f32> {
    let a = clamp(abs(p_norm), 0.0, 1.0);
    if (p_norm >= 0.0) {
        let c0 = vec3<f32>(1.00, 0.68, 0.08);
        let c1 = vec3<f32>(1.00, 0.30, 0.04);
        let c2 = vec3<f32>(0.96, 0.10, 0.14);
        let c3 = vec3<f32>(1.00, 0.28, 0.12);
        if (a < 0.38) { return mix(c0, c1, a / 0.38); }
        if (a < 0.78) { return mix(c1, c2, (a - 0.38) / 0.40); }
        return mix(c2, c3, (a - 0.78) / 0.22);
    } else {
        let c0 = vec3<f32>(0.04, 0.84, 1.00);
        let c1 = vec3<f32>(0.10, 0.42, 1.00);
        let c2 = vec3<f32>(0.48, 0.16, 1.00);
        let c3 = vec3<f32>(0.68, 0.28, 1.00);
        if (a < 0.38) { return mix(c0, c1, a / 0.38); }
        if (a < 0.78) { return mix(c1, c2, (a - 0.38) / 0.40); }
        return mix(c2, c3, (a - 0.78) / 0.22);
    }
}

fn particleEnergyColor(speed_norm: f32) -> vec3<f32> {
    let t = clamp(speed_norm, 0.0, 1.0);
    let c0 = vec3<f32>(0.03, 0.12, 0.42);
    let c1 = vec3<f32>(0.02, 0.68, 0.88);
    let c2 = vec3<f32>(0.98, 0.76, 0.10);
    let c3 = vec3<f32>(1.00, 0.18, 0.24);
    if (t < 0.35) { return mix(c0, c1, t / 0.35); }
    if (t < 0.72) { return mix(c1, c2, (t - 0.35) / 0.37); }
    return mix(c2, c3, (t - 0.72) / 0.28);
}

fn toolAccentColor(mode: u32, invert: bool) -> vec3<f32> {
    let eff = effectiveToolMode(mode, select(0u, 1u, invert));
    if (eff == TOOL_STIR)    { return vec3<f32>(0.30, 0.96, 1.00); }
    if (eff == TOOL_AIRJET)  { return vec3<f32>(1.00, 0.67, 0.13); }
    if (eff == TOOL_VORTEX)  { return select(vec3<f32>(0.14, 0.88, 1.00), vec3<f32>(0.76, 0.34, 1.00), invert); }
    if (eff == TOOL_HOSE)    { return vec3<f32>(1.00, 0.48, 0.08); }
    if (eff == TOOL_PUMP)    { return vec3<f32>(0.10, 0.66, 1.00); }
    if (eff == TOOL_AIR_VAC) { return vec3<f32>(0.55, 0.40, 1.00); }
    return select(vec3<f32>(1.00, 0.32, 0.10), vec3<f32>(0.22, 0.76, 1.00), invert);
}

fn sampleGlyph(ch: i32, cx: i32, cy: i32) -> bool {
    if (cx < 0 || cx >= 3 || cy < 0 || cy >= 5) { return false; }
    var bits: u32 = 0u;
    switch (ch) {
        case 65: { bits = (2u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // A
        case 66: { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 6u; } // B
        case 67: { bits = (3u << 12u) | (4u << 9u) | (4u << 6u) | (4u << 3u) | 3u; } // C
        case 68: { bits = (6u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 6u; } // D
        case 69: { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (4u << 3u) | 7u; } // E
        case 70: { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (4u << 3u) | 4u; } // F
        case 71: { bits = (3u << 12u) | (4u << 9u) | (5u << 6u) | (5u << 3u) | 3u; } // G
        case 72: { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // H
        case 73: { bits = (7u << 12u) | (2u << 9u) | (2u << 6u) | (2u << 3u) | 7u; } // I
        case 74: { bits = (1u << 12u) | (1u << 9u) | (1u << 6u) | (5u << 3u) | 2u; } // J
        case 75: { bits = (5u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 5u; } // K
        case 76: { bits = (4u << 12u) | (4u << 9u) | (4u << 6u) | (4u << 3u) | 7u; } // L
        case 77: { bits = (5u << 12u) | (7u << 9u) | (7u << 6u) | (5u << 3u) | 5u; } // M
        case 78: { bits = (6u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 5u; } // N
        case 79: { bits = (2u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 2u; } // O
        case 80: { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (4u << 3u) | 4u; } // P
        case 82: { bits = (6u << 12u) | (5u << 9u) | (6u << 6u) | (5u << 3u) | 5u; } // R
        case 83: { bits = (3u << 12u) | (4u << 9u) | (2u << 6u) | (1u << 3u) | 6u; } // S
        case 84: { bits = (7u << 12u) | (2u << 9u) | (2u << 6u) | (2u << 3u) | 2u; } // T
        case 85: { bits = (5u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 7u; } // U
        case 86: { bits = (5u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 2u; } // V
        case 87: { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (7u << 3u) | 5u; } // W
        case 88: { bits = (5u << 12u) | (5u << 9u) | (2u << 6u) | (5u << 3u) | 5u; } // X
        case 48: { bits = (7u << 12u) | (5u << 9u) | (5u << 6u) | (5u << 3u) | 7u; } // 0
        case 49: { bits = (2u << 12u) | (6u << 9u) | (2u << 6u) | (2u << 3u) | 7u; } // 1
        case 50: { bits = (6u << 12u) | (1u << 9u) | (2u << 6u) | (4u << 3u) | 7u; } // 2
        case 51: { bits = (6u << 12u) | (1u << 9u) | (2u << 6u) | (1u << 3u) | 6u; } // 3
        case 52: { bits = (5u << 12u) | (5u << 9u) | (7u << 6u) | (1u << 3u) | 1u; } // 4
        case 53: { bits = (7u << 12u) | (4u << 9u) | (6u << 6u) | (1u << 3u) | 6u; } // 5
        case 54: { bits = (3u << 12u) | (4u << 9u) | (7u << 6u) | (5u << 3u) | 7u; } // 6
        case 55: { bits = (7u << 12u) | (1u << 9u) | (2u << 6u) | (2u << 3u) | 2u; } // 7
        case 56: { bits = (7u << 12u) | (5u << 9u) | (7u << 6u) | (5u << 3u) | 7u; } // 8
        case 57: { bits = (7u << 12u) | (5u << 9u) | (7u << 6u) | (1u << 3u) | 6u; } // 9
        case 45: { bits = (0u << 12u) | (0u << 9u) | (7u << 6u) | (0u << 3u) | 0u; } // -
        case 43: { bits = (0u << 12u) | (2u << 9u) | (7u << 6u) | (2u << 3u) | 0u; } // +
        case 46: { bits = (0u << 12u) | (0u << 9u) | (0u << 6u) | (0u << 3u) | 2u; } // .
        case 47: { bits = (1u << 12u) | (1u << 9u) | (2u << 6u) | (4u << 3u) | 4u; } // /
        case 58: { bits = (0u << 12u) | (2u << 9u) | (0u << 6u) | (2u << 3u) | 0u; } // :
        default: { return false; }
    }
    let bit_idx = u32((4 - cy) * 3 + (2 - cx));
    return ((bits >> bit_idx) & 1u) != 0u;
}

fn sdRoundBox(p: vec2<f32>, bmin: vec2<f32>, bmax: vec2<f32>, r: f32) -> f32 {
    let center = 0.5 * (bmin + bmax);
    let half_sz = 0.5 * (bmax - bmin);
    let q = abs(p - center) - (half_sz - vec2<f32>(r));
    return length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn uiToolToInternal(ui_tool: u32, hose_air: bool) -> u32 {
    if (ui_tool == UI_TOOL_STIR)   { return TOOL_STIR; }
    if (ui_tool == UI_TOOL_VORTEX) { return TOOL_VORTEX; }
    if (ui_tool == UI_TOOL_BLAST)  { return TOOL_BLAST; }
    return select(TOOL_HOSE, TOOL_AIRJET, hose_air);
}

// Register-only ASCII lookup (zero stack arrays!)
fn uiToolNameChar(ui_tool: u32, invert: bool, hose_air: bool, menu_mode: bool, slot: i32) -> i32 {
    if (ui_tool == UI_TOOL_STIR) {
        switch (slot) {
            case 0: { return 83; } case 1: { return 84; } case 2: { return 73; } case 3: { return 82; }
            case 4: { return 32; } case 5: { return 80; } case 6: { return 65; } case 7: { return 68; }
            case 8: { return 68; } case 9: { return 76; } case 10: { return 69; } default: { return 0; }
        }
    } else if (ui_tool == UI_TOOL_VORTEX) {
        switch (slot) {
            case 0: { return 86; } case 1: { return 79; } case 2: { return 82; }
            case 3: { return 84; } case 4: { return 69; } case 5: { return 88; } default: { return 0; }
        }
    } else if (ui_tool == UI_TOOL_BLAST) {
        if (menu_mode) {
            switch (slot) {
                case 0: { return 66; } case 1: { return 76; } case 2: { return 65; } case 3: { return 83; }
                case 4: { return 84; } case 5: { return 32; } case 6: { return 47; } case 7: { return 32; }
                case 8: { return 83; } case 9: { return 85; } case 10: { return 67; } case 11: { return 84; }
                case 12: { return 73; } case 13: { return 79; } case 14: { return 78; } default: { return 0; }
            }
        } else if (invert) {
            switch (slot) {
                case 0: { return 83; } case 1: { return 85; } case 2: { return 67; } case 3: { return 84; }
                case 4: { return 73; } case 5: { return 79; } case 6: { return 78; } default: { return 0; }
            }
        } else {
            switch (slot) {
                case 0: { return 66; } case 1: { return 76; } case 2: { return 65; }
                case 3: { return 83; } case 4: { return 84; } default: { return 0; }
            }
        }
    } else {
        if (slot < 4) {
            switch (slot) {
                case 0: { return 72; } case 1: { return 79; } case 2: { return 83; } case 3: { return 69; } default: { return 0; }
            }
        }
        if (menu_mode) { return 0; }
        if (slot == 4) { return 58; } // ':'
        if (slot == 5) { return 32; } // ' '
        if (!hose_air) {
            if (!invert) {
                switch (slot) { case 6: { return 80; } case 7: { return 79; } case 8: { return 85; } case 9: { return 82; } default: { return 0; } }
            } else {
                switch (slot) { case 6: { return 80; } case 7: { return 85; } case 8: { return 77; } case 9: { return 80; } default: { return 0; } }
            }
        } else {
            if (!invert) {
                switch (slot) { case 6: { return 66; } case 7: { return 76; } case 8: { return 79; } case 9: { return 87; } default: { return 0; } }
            } else {
                switch (slot) { case 6: { return 83; } case 7: { return 85; } case 8: { return 67; } case 9: { return 75; } default: { return 0; } }
            }
        }
    }
}

fn evalToolHud(frag_xy: vec2<f32>) -> Premul {
    let flags = ren.hud_state.x;
    var res = Premul(vec3<f32>(0.0), 0.0);
    if ((flags & HUD_FLAG_SHOW) == 0u) { return res; }

    let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
    let p = frag_xy / dpi;

    let dropdown_open = (flags & HUD_FLAG_DROPDOWN) != 0u;
    let invert_on     = (flags & HUD_FLAG_INVERT) != 0u;
    let drag_str      = (flags & HUD_FLAG_DRAG_STRENGTH) != 0u;
    let drag_rad      = (flags & HUD_FLAG_DRAG_RADIUS) != 0u;
    let drag_part     = (flags & HUD_FLAG_DRAG_PARTICLES) != 0u;
    let hose_air      = (flags & HUD_FLAG_HOSE_AIR) != 0u;
    let hover_id      = ren.hud_state.y;
    let ui_tool       = min(ren.hud_state.z, UI_TOOL_COUNT - 1u);
    let has_invert    = (ui_tool != UI_TOOL_STIR);
    let has_medium    = (ui_tool == UI_TOOL_HOSE);
    let y_shift       = select(68.0, select(34.0, 0.0, has_medium), has_invert);
    let panel_h       = HUD_PANEL_H - y_shift;
    let part_sep_y    = 237.5 - y_shift;
    let part_lbl_y    = 242.0 - y_shift;
    let part_y0       = HUD_PARTICLES_Y0 - y_shift;
    let part_y1       = HUD_PARTICLES_Y1 - y_shift;
    let internal_tool = uiToolToInternal(ui_tool, hose_air);
    let accent        = toolAccentColor(internal_tool, invert_on);

    let pmin = vec2<f32>(HUD_PANEL_X, HUD_PANEL_Y);
    let pmax = vec2<f32>(HUD_PANEL_X + HUD_PANEL_W, HUD_PANEL_Y + panel_h);

    // 1. Frosted obsidian-navy glass panel + soft drop shadow
    let d_panel = sdRoundBox(p, pmin, pmax, 10.0);
    let d_shad  = sdRoundBox(p - vec2<f32>(0.0, 3.0), pmin, pmax, 10.0);
    if (d_panel > 0.0 && d_shad < 10.0) {
        let shad = exp(-max(d_shad, 0.0) * 0.42) * 0.45;
        res = overColor(res, vec3<f32>(0.0), shad);
    }
    if (d_panel > 1.0) { return res; }

    let panel_cov = smoothstep(1.0, -0.5, d_panel);
    let panel_bdr = smoothstep(1.25, 0.0, abs(d_panel));
    let top_grad  = clamp((p.y - pmin.y) / panel_h, 0.0, 1.0);
    let panel_bg  = mix(vec3<f32>(0.068, 0.095, 0.148), vec3<f32>(0.042, 0.058, 0.094), top_grad);
    res = overColor(res, panel_bg, panel_cov * 0.84);
    res = overColor(res, vec3<f32>(0.32, 0.50, 0.72), panel_bdr * 0.62);

    // 2. Panel Header ("INTERACTIVE TOOL" at x=30, y=24..34)
    if (p.y >= 24.0 && p.y < 34.0 && p.x >= HUD_INNER_X0) {
        let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
        let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
        if (ox < 6.0 && slot >= 0 && slot < 16) {
            var ch: i32 = 0;
            switch (slot) {
                case 0: { ch = 73; } case 1: { ch = 78; } case 2: { ch = 84; } case 3: { ch = 69; }
                case 4: { ch = 82; } case 5: { ch = 65; } case 6: { ch = 67; } case 7: { ch = 84; }
                case 8: { ch = 73; } case 9: { ch = 86; } case 10: { ch = 69; } case 11: { ch = 32; }
                case 12: { ch = 84; } case 13: { ch = 79; } case 14: { ch = 79; } case 15: { ch = 76; }
                default: {}
            }
            if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 24.0) * 0.5))) {
                res = overColor(res, vec3<f32>(0.62, 0.76, 0.90), 0.88);
            }
        }
    }

    // 3. Tool Dropdown Button (x = 30..250, y = 40..68)
    let d_dd = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_DROPDOWN_Y0), vec2<f32>(HUD_INNER_X1, HUD_DROPDOWN_Y1), 6.0);
    if (d_dd <= 1.0) {
        let dd_hot = (hover_id == HUD_HOVER_DROPDOWN) || dropdown_open;
        let cov = smoothstep(1.0, -0.5, d_dd);
        let bdr = smoothstep(1.2, 0.0, abs(d_dd));
        let dd_bg = select(vec3<f32>(0.082, 0.118, 0.182), vec3<f32>(0.115, 0.165, 0.250), dd_hot);
        let dd_bc = select(vec3<f32>(0.30, 0.46, 0.66), mix(accent, vec3<f32>(0.85, 0.95, 1.0), 0.30), dd_hot);
        res = overColor(res, dd_bg, cov * 0.94);
        res = overColor(res, dd_bc, bdr * select(0.65, 0.90, dd_hot));

        let d_dot = length(p - vec2<f32>(43.0, 54.0)) - 4.2;
        if (d_dot < 3.0) {
            let glow = exp(-max(d_dot, 0.0) * 1.1) * 0.45;
            res = addGlow(res, accent * glow);
            res = overColor(res, mix(accent, vec3<f32>(1.0), 0.15), smoothstep(0.8, -0.4, d_dot));
        }

        if (p.y >= 49.0 && p.y < 59.0 && p.x >= 55.0 && p.x < 220.0) {
            let slot = i32(floor((p.x - 55.0) / 8.0));
            let ox = p.x - 55.0 - f32(slot) * 8.0;
            if (ox < 6.0) {
                let ch = uiToolNameChar(ui_tool, invert_on, hose_air, false, slot);
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 49.0) * 0.5))) {
                    res = overColor(res, vec3<f32>(0.95, 0.98, 1.00), 0.96);
                }
            }
        }

        var cp = p - vec2<f32>(236.0, 54.0);
        if (dropdown_open) { cp.y = -cp.y; }
        let chev = abs(cp.y - (2.2 - abs(cp.x)));
        if (abs(cp.x) <= 4.4 && chev < 1.35) {
            res = overColor(res, vec3<f32>(0.80, 0.90, 1.00), smoothstep(1.35, 0.4, chev));
        }
    }

    // 4. Strength Slider ("STRENGTH" ... "1.0X")
    if (p.y >= 78.0 && p.y < 88.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 110.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 8) {
                var ch: i32 = 0;
                switch (slot) {
                    case 0: { ch = 83; } case 1: { ch = 84; } case 2: { ch = 82; } case 3: { ch = 69; }
                    case 4: { ch = 78; } case 5: { ch = 71; } case 6: { ch = 84; } case 7: { ch = 72; }
                    default: {}
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 78.0) * 0.5))) {
                    res = overColor(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 218.0 && p.x < 250.0) {
            let slot = i32(floor((p.x - 218.0) / 8.0));
            let ox = p.x - 218.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 4) {
                let v10 = clamp(i32(round(ren.hud_values.y * 10.0)), 0, 99);
                var ch: i32 = 88; // "X"
                if (slot == 0) { ch = 48 + v10 / 10; }
                else if (slot == 1) { ch = 46; }
                else if (slot == 2) { ch = 48 + (v10 % 10); }
                if (sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 78.0) * 0.5))) {
                    res = overColor(res, mix(accent, vec3<f32>(1.0), 0.45), 0.96);
                }
            }
        }
    }

    {
        let ty = 0.5 * (HUD_STRENGTH_Y0 + HUD_STRENGTH_Y1);
        let norm = clamp(ren.hud_values.x, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_STRENGTH) || drag_str;

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let fill_c = mix(accent * 0.72, accent * 1.15, clamp((p.x - HUD_TRACK_X0) / max(thumb_x - HUD_TRACK_X0, 1.0), 0.0, 1.0));
            let trk_col = select(vec3<f32>(0.11, 0.155, 0.235), fill_c, p.x <= thumb_x);
            res = overColor(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res = addGlow(res, accent * exp(-max(d_th, 0.0) * 0.65) * 0.42); }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = overColor(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = overColor(res, accent, rim * select(0.75, 0.95, hot));
        }
    }

    // --- Radius Slider ("RADIUS" ... "0.55M") ---
    if (p.y >= 124.0 && p.y < 134.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 96.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 6) {
                var ch: i32 = 0;
                switch (slot) {
                    case 0: { ch = 82; } case 1: { ch = 65; } case 2: { ch = 68; }
                    case 3: { ch = 73; } case 4: { ch = 85; } case 5: { ch = 83; }
                    default: {}
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 124.0) * 0.5))) {
                    res = overColor(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 210.0 && p.x < 250.0) {
            let slot = i32(floor((p.x - 210.0) / 8.0));
            let ox = p.x - 210.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 5) {
                let v100 = clamp(i32(round(ren.hud_values.w * 100.0)), 0, 999);
                var ch: i32 = 77; // "M"
                if (slot == 0) { ch = 48 + v100 / 100; }
                else if (slot == 1) { ch = 46; }
                else if (slot == 2) { ch = 48 + (v100 / 10) % 10; }
                else if (slot == 3) { ch = 48 + (v100 % 10); }
                if (sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 124.0) * 0.5))) {
                    res = overColor(res, mix(accent, vec3<f32>(1.0), 0.45), 0.96);
                }
            }
        }
    }

    {
        let ty = 0.5 * (HUD_RADIUS_Y0 + HUD_RADIUS_Y1);
        let norm = clamp(ren.hud_values.z, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_RADIUS) || drag_rad;

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let fill_c = mix(vec3<f32>(0.18, 0.62, 0.88), vec3<f32>(0.36, 0.92, 1.00), clamp((p.x - HUD_TRACK_X0) / max(thumb_x - HUD_TRACK_X0, 1.0), 0.0, 1.0));
            let trk_col = select(vec3<f32>(0.11, 0.155, 0.235), fill_c, p.x <= thumb_x);
            res = overColor(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res = addGlow(res, vec3<f32>(0.30, 0.88, 1.00) * exp(-max(d_th, 0.0) * 0.65) * 0.42); }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = overColor(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = overColor(res, vec3<f32>(0.32, 0.88, 1.00), rim * select(0.75, 0.95, hot));
        }
    }

    // --- Toggle 1: Direction / Invert Pill (VORTEX, BLAST, HOSE only; y = 172..198) ---
    if (has_invert) {
    let d_inv = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_INVERT_Y0), vec2<f32>(HUD_INNER_X1, HUD_INVERT_Y1), 6.0);
    if (d_inv <= 1.0) {
        let inv_hot = (hover_id == HUD_HOVER_INVERT);
        let cov = smoothstep(1.0, -0.5, d_inv);
        let bdr = smoothstep(1.2, 0.0, abs(d_inv));
        let inv_bg = select(
            select(vec3<f32>(0.075, 0.108, 0.168), vec3<f32>(0.11, 0.155, 0.235), inv_hot),
            select(vec3<f32>(0.08, 0.24, 0.38), vec3<f32>(0.10, 0.30, 0.46), inv_hot),
            invert_on
        );
        let inv_bc = select(
            select(vec3<f32>(0.26, 0.40, 0.58), vec3<f32>(0.46, 0.64, 0.84), inv_hot),
            mix(accent, vec3<f32>(0.45, 0.92, 1.00), 0.40),
            invert_on
        );
        res = overColor(res, inv_bg, cov * 0.94);
        res = overColor(res, inv_bc, bdr * select(0.65, 0.95, invert_on));

        if (p.y >= 180.0 && p.y < 190.0 && p.x >= 42.0 && p.x < 146.0) {
            let slot = i32(floor((p.x - 42.0) / 8.0));
            let ox = p.x - 42.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 12) {
                var ch: i32 = 0;
                if (ui_tool == UI_TOOL_HOSE) {
                    if (slot < 6) {
                        switch (slot) {
                            case 0: { ch = 70; } case 1: { ch = 76; } case 2: { ch = 79; }
                            case 3: { ch = 87; } case 4: { ch = 58; } case 5: { ch = 32; }
                            default: {}
                        }
                    } else if (slot < 10) {
                        ch = uiToolNameChar(UI_TOOL_HOSE, invert_on, hose_air, false, slot);
                    }
                } else if (slot < 6) {
                    switch (slot) {
                        case 0: { ch = 77; } case 1: { ch = 79; } case 2: { ch = 68; }
                        case 3: { ch = 69; } case 4: { ch = 58; } case 5: { ch = 32; }
                        default: {}
                    }
                } else if (invert_on) {
                    switch (slot) {
                        case 6: { ch = 73; } case 7: { ch = 78; } case 8: { ch = 86; }
                        case 9: { ch = 69; } case 10: { ch = 82; } case 11: { ch = 84; }
                        default: {}
                    }
                } else {
                    switch (slot) {
                        case 6: { ch = 78; } case 7: { ch = 79; } case 8: { ch = 82; }
                        case 9: { ch = 77; } case 10: { ch = 65; } case 11: { ch = 76; }
                        default: {}
                    }
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 180.0) * 0.5))) {
                    res = overColor(res, select(vec3<f32>(0.88, 0.94, 1.00), vec3<f32>(0.75, 0.98, 1.00), invert_on), 0.94);
                }
            }
        }

        let d_sw = sdRoundBox(p, vec2<f32>(220.0, 179.0), vec2<f32>(242.0, 191.0), 6.0);
        if (d_sw <= 0.8) {
            res = overColor(res, select(vec3<f32>(0.16, 0.22, 0.32), mix(accent, vec3<f32>(0.28, 0.84, 1.0), 0.35), invert_on), smoothstep(0.8, -0.4, d_sw));
        }
        let knob_x = select(226.0, 236.0, invert_on);
        let d_kn = length(p - vec2<f32>(knob_x, 185.0)) - 4.2;
        if (d_kn <= 0.8) {
            res = overColor(res, vec3<f32>(0.96, 0.99, 1.00), smoothstep(0.8, -0.4, d_kn));
        }
    }
    }

    // --- Toggle 2: Hose Medium Pill (HOSE only; "MEDIUM: WATER" <-> "MEDIUM: AIR", y = 206..232) ---
    if (has_medium) {
    let d_med = sdRoundBox(p, vec2<f32>(HUD_INNER_X0, HUD_MEDIUM_Y0), vec2<f32>(HUD_INNER_X1, HUD_MEDIUM_Y1), 6.0);
    if (d_med <= 1.0) {
        let med_hot = (hover_id == HUD_HOVER_MEDIUM);
        let is_hose_ui = (ui_tool == UI_TOOL_HOSE);
        let cov = smoothstep(1.0, -0.5, d_med);
        let bdr = smoothstep(1.2, 0.0, abs(d_med));

        let med_accent = select(
            vec3<f32>(0.18, 0.76, 1.00),
            select(vec3<f32>(1.00, 0.68, 0.16), vec3<f32>(0.60, 0.45, 1.00), invert_on),
            hose_air
        );
        let med_bg_hi = select(
            vec3<f32>(0.06, 0.18, 0.29),
            select(vec3<f32>(0.24, 0.15, 0.06), vec3<f32>(0.15, 0.11, 0.28), invert_on),
            hose_air
        );
        let med_bg = select(
            select(vec3<f32>(0.068, 0.095, 0.148), vec3<f32>(0.11, 0.155, 0.235), med_hot),
            select(med_bg_hi, mix(med_bg_hi, med_accent, 0.14), med_hot),
            is_hose_ui
        );
        let med_bc = select(
            select(vec3<f32>(0.24, 0.36, 0.52), mix(med_accent, vec3<f32>(0.65, 0.80, 0.95), 0.4), med_hot),
            med_accent,
            is_hose_ui
        );

        res = overColor(res, med_bg, cov * 0.94);
        res = overColor(res, med_bc, bdr * select(select(0.52, 0.78, med_hot), 0.92, is_hose_ui));

        if (p.y >= 214.0 && p.y < 224.0 && p.x >= 42.0 && p.x < 154.0) {
            let slot = i32(floor((p.x - 42.0) / 8.0));
            let ox = p.x - 42.0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 13) {
                var ch: i32 = 0;
                if (slot < 8) {
                    switch (slot) {
                        case 0: { ch = 77; } case 1: { ch = 69; } case 2: { ch = 68; } case 3: { ch = 73; }
                        case 4: { ch = 85; } case 5: { ch = 77; } case 6: { ch = 58; } case 7: { ch = 32; }
                        default: {}
                    }
                } else if (hose_air) {
                    switch (slot) { case 8: { ch = 65; } case 9: { ch = 73; } case 10: { ch = 82; } default: {} }
                } else {
                    switch (slot) { case 8: { ch = 87; } case 9: { ch = 65; } case 10: { ch = 84; } case 11: { ch = 69; } case 12: { ch = 82; } default: {} }
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - 214.0) * 0.5))) {
                    let mtxt = select(vec3<f32>(0.72, 0.82, 0.92), mix(vec3<f32>(0.92, 0.97, 1.00), med_accent, 0.28), is_hose_ui);
                    res = overColor(res, mtxt, select(0.82, 0.96, is_hose_ui));
                }
            }
        }

        let d_sw = sdRoundBox(p, vec2<f32>(220.0, 213.0), vec2<f32>(242.0, 225.0), 6.0);
        if (d_sw <= 0.8) {
            let sw_c = select(vec3<f32>(0.16, 0.22, 0.32), mix(med_accent * 0.85, vec3<f32>(0.18, 0.26, 0.38), 0.15), is_hose_ui);
            res = overColor(res, sw_c, smoothstep(0.8, -0.4, d_sw));
        }
        let knob_x = select(226.0, 236.0, hose_air);
        let d_kn = length(p - vec2<f32>(knob_x, 219.0)) - 4.2;
        if (d_kn <= 0.8) {
            res = overColor(res, vec3<f32>(0.96, 0.99, 1.00), smoothstep(0.8, -0.4, d_kn));
        }
    }
    }

    // --- Separator above Particles Resolution Slider (dynamic Y per tool) ---
    if (abs(p.y - part_sep_y) < 0.6 && p.x >= HUD_INNER_X0 && p.x <= HUD_INNER_X1) {
        res = overColor(res, vec3<f32>(0.24, 0.36, 0.54), 0.55);
    }

    // --- Particles label + dynamic readout ("PARTICLES" ... "250K" / "8.0M" / "64.0M") ---
    if (p.y >= part_lbl_y && p.y < part_lbl_y + 10.0) {
        if (p.x >= HUD_INNER_X0 && p.x < 110.0) {
            let slot = i32(floor((p.x - HUD_INNER_X0) / 8.0));
            let ox = p.x - HUD_INNER_X0 - f32(slot) * 8.0;
            if (ox < 6.0 && slot >= 0 && slot < 9) {
                var ch: i32 = 0;
                switch (slot) {
                    case 0: { ch = 80; } case 1: { ch = 65; } case 2: { ch = 82; } case 3: { ch = 84; }
                    case 4: { ch = 73; } case 5: { ch = 67; } case 6: { ch = 76; } case 7: { ch = 69; }
                    case 8: { ch = 83; } default: {}
                }
                if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - part_lbl_y) * 0.5))) {
                    res = overColor(res, vec3<f32>(0.76, 0.85, 0.94), 0.90);
                }
            }
        } else if (p.x >= 210.0 && p.x < 250.0) {
            let disp_n = select(ren.hud_particles_u.x, ren.hud_particles_u.w, ren.hud_particles_u.w > 0u);
            var ch: i32 = 0;
            var x_start: f32 = 218.0;
            var n_chars: i32 = 4;
            if (disp_n < 995000u) {
                let v_k = clamp(i32(round(f32(disp_n) * 1.0e-3)), 1, 999);
                if (v_k < 10) {
                    x_start = 234.0;
                    n_chars = 2;
                } else if (v_k < 100) {
                    x_start = 226.0;
                    n_chars = 3;
                }
                if (p.x >= x_start) {
                    let slot = i32(floor((p.x - x_start) / 8.0));
                    let ox = p.x - x_start - f32(slot) * 8.0;
                    if (ox < 6.0 && slot >= 0 && slot < n_chars) {
                        if (slot == n_chars - 1) { ch = 75; } // 'K'
                        else if (n_chars == 4) {
                            if (slot == 0) { ch = 48 + v_k / 100; }
                            else if (slot == 1) { ch = 48 + (v_k / 10) % 10; }
                            else { ch = 48 + (v_k % 10); }
                        } else if (n_chars == 3) {
                            if (slot == 0) { ch = 48 + v_k / 10; }
                            else { ch = 48 + (v_k % 10); }
                        } else {
                            ch = 48 + v_k;
                        }
                        if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - part_lbl_y) * 0.5))) {
                            let part_col = mix(vec3<f32>(0.32, 0.96, 0.80), vec3<f32>(1.00, 0.80, 0.34), clamp(ren.hud_particles.x, 0.0, 1.0));
                            res = overColor(res, part_col, 0.96);
                        }
                    }
                }
            } else {
                let n_m = max(f32(disp_n) * 1.0e-6, 1.0);
                if (n_m >= 9.95 && n_m < 99.95) {
                    x_start = 210.0;
                    n_chars = 5;
                }
                if (p.x >= x_start) {
                    let slot = i32(floor((p.x - x_start) / 8.0));
                    let ox = p.x - x_start - f32(slot) * 8.0;
                    if (ox < 6.0 && slot >= 0 && slot < n_chars) {
                        if (n_m < 9.95) {
                            let v10 = clamp(i32(round(n_m * 10.0)), 10, 99);
                            if (slot == 0) { ch = 48 + v10 / 10; }
                            else if (slot == 1) { ch = 46; }
                            else if (slot == 2) { ch = 48 + (v10 % 10); }
                            else { ch = 77; }
                        } else if (n_m < 99.95) {
                            let v10 = clamp(i32(round(n_m * 10.0)), 100, 999);
                            if (slot == 0) { ch = 48 + v10 / 100; }
                            else if (slot == 1) { ch = 48 + (v10 / 10) % 10; }
                            else if (slot == 2) { ch = 46; }
                            else if (slot == 3) { ch = 48 + (v10 % 10); }
                            else { ch = 77; }
                        } else {
                            let v1 = clamp(i32(round(n_m)), 100, 999);
                            if (slot == 0) { ch = 48 + v1 / 100; }
                            else if (slot == 1) { ch = 48 + (v1 / 10) % 10; }
                            else if (slot == 2) { ch = 48 + (v1 % 10); }
                            else { ch = 77; }
                        }
                        if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - part_lbl_y) * 0.5))) {
                            let part_col = mix(vec3<f32>(0.32, 0.96, 0.80), vec3<f32>(1.00, 0.80, 0.34), clamp(ren.hud_particles.x, 0.0, 1.0));
                            res = overColor(res, part_col, 0.96);
                        }
                    }
                }
            }
        }
    }

    // --- Logarithmic Particles Slider Track & Thumb (dynamic Y per tool) ---
    {
        let ty = 0.5 * (part_y0 + part_y1);
        let norm = clamp(ren.hud_particles.x, 0.0, 1.0);
        let thumb_x = mix(HUD_TRACK_X0, HUD_TRACK_X1, norm);
        let hot = (hover_id == HUD_HOVER_PARTICLES) || drag_part;
        let p_acc = mix(vec3<f32>(0.18, 0.88, 0.74), vec3<f32>(1.00, 0.72, 0.18), norm);

        if (p.y >= ty + 4.5 && p.y <= ty + 8.0) {
            let tx1 = mix(HUD_TRACK_X0, HUD_TRACK_X1, 0.333333);
            let tx2 = mix(HUD_TRACK_X0, HUD_TRACK_X1, 0.666667);
            if (abs(p.x - tx1) < 0.7 || abs(p.x - tx2) < 0.7) {
                res = overColor(res, vec3<f32>(0.38, 0.54, 0.72), 0.55);
            }
        }

        let d_trk = sdRoundBox(p, vec2<f32>(HUD_TRACK_X0, ty - 2.6), vec2<f32>(HUD_TRACK_X1, ty + 2.6), 2.6);
        if (d_trk <= 1.0) {
            let cov = smoothstep(1.0, -0.5, d_trk);
            let u_trk = clamp((p.x - HUD_TRACK_X0) / max(HUD_TRACK_X1 - HUD_TRACK_X0, 1.0), 0.0, 1.0);
            let trk_col = select(
                vec3<f32>(0.11, 0.155, 0.235),
                mix(vec3<f32>(0.14, 0.78, 0.68), vec3<f32>(1.00, 0.72, 0.18), u_trk),
                p.x <= thumb_x
            );
            res = overColor(res, trk_col, cov * 0.95);
        }

        let thumb_r = select(6.2, 7.6, hot);
        let d_th = length(p - vec2<f32>(thumb_x, ty)) - thumb_r;
        if (d_th < 6.0) {
            if (hot) { res = addGlow(res, p_acc * exp(-max(d_th, 0.0) * 0.65) * 0.42); }
            let cov = smoothstep(0.9, -0.4, d_th);
            let rim = smoothstep(1.4, 0.0, abs(d_th));
            res = overColor(res, vec3<f32>(0.94, 0.98, 1.00), cov);
            res = overColor(res, p_acc, rim * select(0.78, 0.95, hot));
        }
    }

    // 5. Open Dropdown Menu Popover (4 unified rows, rendered ON TOP of sliders)
    if (dropdown_open) {
        let mmin = vec2<f32>(HUD_INNER_X0, HUD_MENU_Y0);
        let mmax = vec2<f32>(HUD_INNER_X1, HUD_MENU_Y0 + f32(UI_TOOL_COUNT) * HUD_MENU_ROW_H);
        let d_menu = sdRoundBox(p, mmin, mmax, 7.0);
        let d_mshd = sdRoundBox(p - vec2<f32>(0.0, 4.0), mmin, mmax, 7.0);
        if (d_menu > 0.0 && d_mshd < 10.0) {
            let mshad = exp(-max(d_mshd, 0.0) * 0.45) * 0.62;
            res = overColor(res, vec3<f32>(0.0), mshad);
        }
        if (d_menu <= 1.0) {
            let mcov = smoothstep(1.0, -0.5, d_menu);
            let mbdr = smoothstep(1.25, 0.0, abs(d_menu));
            res = overColor(res, vec3<f32>(0.052, 0.078, 0.128), mcov * 0.97);

            let row = clamp(i32(floor((p.y - HUD_MENU_Y0) / HUD_MENU_ROW_H)), 0, i32(UI_TOOL_COUNT) - 1);
            let urow = u32(row);
            let row_y0 = HUD_MENU_Y0 + f32(row) * HUD_MENU_ROW_H;
            let row_cy = row_y0 + 0.5 * HUD_MENU_ROW_H;
            let row_sel = (urow == ui_tool);
            let row_hot = (hover_id == (HUD_HOVER_ITEM_0 + urow));
            let row_int = uiToolToInternal(urow, hose_air);
            let row_acc = toolAccentColor(row_int, select(false, invert_on, urow == UI_TOOL_BLAST || urow == UI_TOOL_HOSE));

            if (row_hot) {
                res = overColor(res, mix(vec3<f32>(0.14, 0.21, 0.32), row_acc, 0.22), mcov * 0.92);
            } else if (row_sel) {
                res = overColor(res, mix(vec3<f32>(0.09, 0.14, 0.22), row_acc, 0.16), mcov * 0.90);
            }

            if (row_sel && p.x >= HUD_INNER_X0 + 2.0 && p.x <= HUD_INNER_X0 + 5.0 &&
                p.y >= row_y0 + 5.0 && p.y <= row_y0 + HUD_MENU_ROW_H - 5.0) {
                res = overColor(res, row_acc, 0.95);
            }

            if (row > 0 && abs(p.y - row_y0) < 0.6 && p.x > HUD_INNER_X0 + 8.0 && p.x < HUD_INNER_X1 - 8.0) {
                res = overColor(res, vec3<f32>(0.22, 0.34, 0.50), 0.55);
            }

            let d_rdot = length(p - vec2<f32>(44.0, row_cy)) - 4.0;
            if (d_rdot < 2.5) {
                res = addGlow(res, row_acc * exp(-max(d_rdot, 0.0) * 1.1) * 0.38);
                res = overColor(res, mix(row_acc, vec3<f32>(1.0), 0.15), smoothstep(0.8, -0.4, d_rdot));
            }

            let ty0 = row_cy - 5.0;
            if (p.y >= ty0 && p.y < ty0 + 10.0 && p.x >= 56.0 && p.x < 242.0) {
                let slot = i32(floor((p.x - 56.0) / 8.0));
                let ox = p.x - 56.0 - f32(slot) * 8.0;
                if (ox < 6.0) {
                    let ch = uiToolNameChar(urow, invert_on, hose_air, true, slot);
                    if (ch != 0 && sampleGlyph(ch, i32(ox * 0.5), i32((p.y - ty0) * 0.5))) {
                        let txt_c = select(vec3<f32>(0.80, 0.88, 0.96), vec3<f32>(0.97, 0.99, 1.00), row_sel || row_hot);
                        res = overColor(res, txt_c, 0.96);
                    }
                }
            }

            res = overColor(res, vec3<f32>(0.42, 0.64, 0.88), mbdr * 0.88);
        }
    }

    return res;
}

fn evalLegend(frag_xy: vec2<f32>, vp: vec2<f32>, viz_mode: u32) -> Premul {
    var res = Premul(vec3<f32>(0.0), 0.0);
    if (viz_mode == VIZ_FLUID_ONLY) { return res; }

    let lr = legendLayout(vp);
    let local = (frag_xy - lr.bmin) / lr.s;
    let half_sz = vec2<f32>(122.0, 28.0);
    let q = abs(local - half_sz) - (half_sz - vec2<f32>(7.0));
    let sdf = length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - 7.0;
    if (sdf > 1.0) { return res; }

    let panel_alpha = smoothstep(1.0, -0.5, sdf);
    let border = smoothstep(1.2, 0.0, abs(sdf));

    res = overColor(res, vec3<f32>(0.045, 0.062, 0.098), panel_alpha * 0.82);
    res = overColor(res, vec3<f32>(0.30, 0.48, 0.68), border * 0.58);

    if (local.x >= 12.0 && local.x <= 232.0 && local.y >= 23.0 && local.y <= 35.0) {
        let t = (local.x - 12.0) / 220.0;
        var bar_col: vec3<f32>;
        if (viz_mode == VIZ_PRESSURE_PARTICLES) {
            bar_col = particleEnergyColor(t);
        } else {
            let p_val = t * 2.0 - 1.0;
            bar_col = mix(vec3<f32>(0.06, 0.09, 0.14), airPressureColor(p_val), smoothstep(0.03, 0.35, abs(p_val)));
        }
        if (viz_mode != VIZ_PRESSURE_PARTICLES && abs(t - 0.5) < 0.004) {
            bar_col = vec3<f32>(0.85, 0.90, 0.95);
        }
        res = overColor(res, bar_col, 1.0);
    }

    if (local.x >= 11.0 && local.x <= 233.0 && local.y >= 22.0 && local.y <= 36.0) {
        let on_edge = (local.x < 12.0 || local.x > 232.0 || local.y < 23.0 || local.y > 35.0);
        if (on_edge) { res = overColor(res, vec3<f32>(0.42, 0.56, 0.72), 0.75); }
    }

    var ch: i32 = 0;
    var cx: i32 = -1;
    var cy: i32 = -1;
    if (local.y >= 8.0 && local.y < 18.0 && local.x >= 12.0) {
        let slot = i32(floor((local.x - 12.0) / 8.0));
        let ox = local.x - 12.0 - f32(slot) * 8.0;
        if (ox < 6.0) {
            cx = i32(ox * 0.5);
            cy = i32((local.y - 8.0) * 0.5);
            if (viz_mode == VIZ_PRESSURE_PARTICLES) {
                switch (slot) {
                    case 0: { ch = 83; } case 1: { ch = 80; } case 2: { ch = 69; } case 3: { ch = 69; }
                    case 4: { ch = 68; } case 5: { ch = 32; } case 6: { ch = 47; } case 7: { ch = 32; }
                    case 8: { ch = 80; } case 9: { ch = 82; } case 10: { ch = 69; } case 11: { ch = 83; }
                    case 12: { ch = 83; } case 13: { ch = 85; } case 14: { ch = 82; } case 15: { ch = 69; }
                    default: {}
                }
            } else {
                switch (slot) {
                    case 0: { ch = 65; } case 1: { ch = 73; } case 2: { ch = 82; } case 3: { ch = 32; }
                    case 4: { ch = 80; } case 5: { ch = 82; } case 6: { ch = 69; } case 7: { ch = 83; }
                    case 8: { ch = 83; } case 9: { ch = 85; } case 10: { ch = 82; } case 11: { ch = 69; }
                    default: {}
                }
            }
        }
    } else if (local.y >= 40.0 && local.y < 50.0 && local.x >= 12.0) {
        let slot = i32(floor((local.x - 12.0) / 8.0));
        let ox = local.x - 12.0 - f32(slot) * 8.0;
        if (ox < 6.0) {
            cx = i32(ox * 0.5);
            cy = i32((local.y - 40.0) * 0.5);
            if (viz_mode == VIZ_PRESSURE_PARTICLES) {
                if (slot == 0) { ch = 48; }
                else if (slot == 25) { ch = 43; }
                else if (slot == 26) { ch = 86; }
            } else {
                if (slot == 0) { ch = 45; }
                else if (slot == 1) { ch = 68; }
                else if (slot == 2) { ch = 80; }
                else if (slot == 13) { ch = 48; }
                else if (slot == 24) { ch = 43; }
                else if (slot == 25) { ch = 68; }
                else if (slot == 26) { ch = 80; }
            }
        }
    }
    if (ch != 0 && sampleGlyph(ch, cx, cy)) {
        res = overColor(res, vec3<f32>(0.92, 0.96, 1.00), 0.92);
    }
    return res;
}

// Discrete upper-right pure-shader controls hint pill (desktop only, mirrors HUD SDF DNA)
fn evalControlsHint(frag_xy: vec2<f32>, vp: vec2<f32>) -> Premul {
    var res = Premul(vec3<f32>(0.0), 0.0);
    if ((ren.hud_state.x & HUD_FLAG_SHOW) == 0u || (ren.hud_state.x & HUD_FLAG_MOBILE) != 0u) { return res; }

    let dpi = max(f32(ren.hud_state.w) * 0.01, 0.5);
    let vp_log = vp / dpi;
    if (vp_log.x < 680.0) { return res; }

    let p = frag_xy / dpi;
    let hmin = vec2<f32>(floor(vp_log.x - HUD_PANEL_X - HINT_PANEL_W), HUD_PANEL_Y);
    let hmax = hmin + vec2<f32>(HINT_PANEL_W, HINT_PANEL_H);

    let d_panel = sdRoundBox(p, hmin, hmax, 7.0);
    let d_shad  = sdRoundBox(p - vec2<f32>(0.0, 2.5), hmin, hmax, 7.0);
    if (d_panel > 0.0 && d_shad < 8.0) {
        let shad = exp(-max(d_shad, 0.0) * 0.48) * 0.34;
        res = overColor(res, vec3<f32>(0.0), shad);
    }
    if (d_panel > 1.0) { return res; }

    let loc = p - hmin;
    let panel_cov = smoothstep(1.0, -0.5, d_panel);
    let panel_bdr = smoothstep(1.2, 0.0, abs(d_panel));
    let top_grad  = clamp(loc.y / HINT_PANEL_H, 0.0, 1.0);
    let panel_bg  = mix(vec3<f32>(0.058, 0.084, 0.132), vec3<f32>(0.038, 0.054, 0.088), top_grad);
    res = overColor(res, panel_bg, panel_cov * 0.72);
    res = overColor(res, vec3<f32>(0.32, 0.50, 0.72), panel_bdr * 0.44);

    // Line 1 (ly = 8..18):  "LEFT:  TOOL"   (11 chars, value aligned to slot 7)
    // Line 2 (ly = 24..34): "RIGHT: ROTATE" (13 chars, value aligned to slot 7)
    var ch: i32 = 0;
    var cx: i32 = -1;
    var cy: i32 = -1;
    var col = vec3<f32>(0.60, 0.74, 0.88);
    var alpha: f32 = 0.80;

    if (loc.x >= 15.0 && loc.x < 119.0) {
        let slot = i32(floor((loc.x - 15.0) / 8.0));
        let ox = loc.x - 15.0 - f32(slot) * 8.0;
        if (ox < 6.0 && slot >= 0) {
            if (loc.y >= 8.0 && loc.y < 18.0 && slot < 11) {
                cx = i32(ox * 0.5);
                cy = i32((loc.y - 8.0) * 0.5);
                switch (slot) {
                    case 0:  { ch = 76; } // L
                    case 1:  { ch = 69; } // E
                    case 2:  { ch = 70; } // F
                    case 3:  { ch = 84; } // T
                    case 4:  { ch = 58; } // :
                    case 7:  { ch = 84; } // T
                    case 8:  { ch = 79; } // O
                    case 9:  { ch = 79; } // O
                    case 10: { ch = 76; } // L
                    default: {}
                }
                if (slot >= 7) {
                    col = vec3<f32>(0.88, 0.94, 1.00);
                    alpha = 0.86;
                }
            } else if (loc.y >= 24.0 && loc.y < 34.0 && slot < 13) {
                cx = i32(ox * 0.5);
                cy = i32((loc.y - 24.0) * 0.5);
                switch (slot) {
                    case 0:  { ch = 82; } // R
                    case 1:  { ch = 73; } // I
                    case 2:  { ch = 71; } // G
                    case 3:  { ch = 72; } // H
                    case 4:  { ch = 84; } // T
                    case 5:  { ch = 58; } // :
                    case 7:  { ch = 82; } // R
                    case 8:  { ch = 79; } // O
                    case 9:  { ch = 84; } // T
                    case 10: { ch = 65; } // A
                    case 11: { ch = 84; } // T
                    case 12: { ch = 69; } // E
                    default: {}
                }
                if (slot >= 7) {
                    col = vec3<f32>(0.46, 0.88, 0.98);
                    alpha = 0.90;
                }
            }
        }
    }

    if (ch != 0 && sampleGlyph(ch, cx, cy)) {
        res = overColor(res, col, alpha);
    }
    return res;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let vp = ren.viewport_viz.xy;
    let viz_mode = u32(ren.viewport_viz.z + 0.5);
    var pm: Premul;
    if (in.kind == 0u) {
        pm = evalToolHud(in.pos.xy);
    } else if (in.kind == 1u) {
        pm = evalLegend(in.pos.xy, vp, viz_mode);
    } else {
        pm = evalControlsHint(in.pos.xy, vp);
    }
    if (pm.a <= 0.001 && all(pm.rgb == vec3<f32>(0.0))) {
        discard;
    }
    var out_rgb = clamp(pm.rgb, vec3<f32>(0.0), vec3<f32>(1.0));
    let out_a   = clamp(pm.a, 0.0, 1.0);
    if (ren.render_params.z > 0.5 && out_a > 1.0e-4) {
        let unpre = out_rgb / out_a;
        out_rgb = pow(max(unpre, vec3<f32>(0.0)), vec3<f32>(2.2)) * out_a;
    }
    return vec4<f32>(out_rgb, out_a);
}
