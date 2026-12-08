// Auto-modularized SPA Lab Module: lab2d.js (Zero-Build Native ES Module)
const TEMPLATE = "<!-- HERO STAGE -->\n    <section class=\"qca-panel overflow-hidden\">\n      <!-- Quiet Top Stage Bar -->\n      <div class=\"flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[var(--card-border)]\">\n        <!-- 3 Exact Reversible 2D Engines -->\n        <div class=\"flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full\" role=\"tablist\" aria-label=\"2D Quantum Engine\">\n          <button data-engine=\"dirac\" class=\"eng-btn qca-pill shrink-0\">Dirac 2D · GPU</button>\n          <button data-engine=\"clifford\" class=\"eng-btn qca-pill shrink-0\">Clifford 2D · Entangled</button>\n          <button data-engine=\"exact\" class=\"eng-btn qca-pill shrink-0\">Exact 2<sup>N</sup> · Bloch Grid</button>\n        </div>\n\n        <!-- Minimal Playback Dock -->\n        <div class=\"flex items-center gap-1.5\">\n          <button data-id=\"btn-play\" class=\"qca-icon-btn !bg-[var(--primary)] !text-[var(--primary-foreground)] !border-transparent px-3.5\" title=\"Play / Pause (Space)\">\n            <span data-id=\"play-icon\">&#9646;&#9646;</span>\n            <span data-id=\"play-label\">Pause</span>\n          </button>\n          <button data-id=\"btn-step-back\" class=\"qca-icon-btn\" title=\"Step Backward U† (Left Arrow)\">&#9666;</button>\n          <button data-id=\"btn-step-fwd\" class=\"qca-icon-btn\" title=\"Step Forward U (Right Arrow)\">&#9656;</button>\n          <button data-id=\"btn-reverse\" class=\"qca-icon-btn\" title=\"Toggle Unitary Time Reversal U† (V)\">\n            <span>&#8634;</span>\n            <span data-id=\"rev-label\">U</span>\n          </button>\n          <button data-id=\"btn-reset\" class=\"qca-icon-btn\" title=\"Reset Lattice (R)\">&#8635;</button>\n          <button data-id=\"btn-undo-collapse\" class=\"qca-icon-btn hidden\" title=\"Undo Projective Measurement Collapse\">&#8630; Undo</button>\n\n          <span class=\"qca-divider mx-1\"></span>\n\n          <button data-id=\"btn-config\" class=\"qca-icon-btn px-2.5\" aria-expanded=\"false\" title=\"Configure lattice, rules, interactive tools & hardware benchmark\">\n            <span>Configure</span>\n            <span data-id=\"config-caret\" class=\"text-[10px] opacity-70\">&#9662;</span>\n          </button>\n        </div>\n      </div>\n\n      <!-- Progressive Disclosure Configuration Drawer -->\n      <div data-id=\"config-drawer\" class=\"hidden px-4 sm:px-5 py-3 border-b border-[var(--card-border)] flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 text-xs\">\n        <div class=\"flex flex-wrap items-center gap-3\">\n          <label class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Lattice</span>\n            <select data-id=\"sel-grid\" class=\"qca-select tabular-nums\"></select>\n          </label>\n          <label class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Rule</span>\n            <select data-id=\"sel-rule\" class=\"qca-select\"></select>\n          </label>\n          <label class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Init</span>\n            <select data-id=\"sel-init\" class=\"qca-select\"></select>\n          </label>\n        </div>\n\n        <div class=\"flex flex-wrap items-center gap-3\">\n          <!-- Dirac-only Interactive Pointer Tool -->\n          <div data-id=\"dirac-tools-wrap\" class=\"flex items-center gap-2\">\n            <div class=\"qca-track\" role=\"radiogroup\" aria-label=\"Canvas Tool\">\n              <button data-tool=\"packet\" class=\"tool-btn qca-pill-sm\">Inject Packet</button>\n              <button data-tool=\"wall\" class=\"tool-btn qca-pill-sm\">Draw Wall</button>\n              <button data-tool=\"erase\" class=\"tool-btn qca-pill-sm\">Erase</button>\n            </div>\n            <button data-id=\"btn-clear-walls\" class=\"qca-icon-btn px-2.5\" title=\"Remove all reflective unitary walls\">Clear Walls</button>\n          </div>\n\n          <label data-id=\"theta-wrap\" class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span data-id=\"theta-name\">Coin &theta;</span>\n            <input data-id=\"rng-theta\" type=\"range\" min=\"0\" max=\"100\" value=\"50\" class=\"qca-range w-20\" />\n          </label>\n\n          <label data-id=\"gain-wrap\" class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Gain</span>\n            <input data-id=\"rng-gain\" type=\"range\" min=\"60\" max=\"420\" value=\"260\" class=\"qca-range w-16\" />\n          </label>\n\n          <label class=\"flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Steps/f</span>\n            <input data-id=\"rng-spf\" type=\"range\" min=\"1\" max=\"8\" value=\"2\" class=\"qca-range w-16\" />\n            <span data-id=\"spf-val\" class=\"font-mono tabular-nums text-[var(--foreground)] w-4\">2</span>\n          </label>\n\n          <button data-id=\"btn-maxout\" class=\"qca-icon-btn !border-[var(--primary)] px-3\" title=\"Auto-benchmark and scale to maximum real-time lattice on your hardware\">\n            <span>&#9889;</span>\n            <span data-id=\"maxout-label\">Max Out Hardware</span>\n          </button>\n        </div>\n      </div>\n\n      <!-- Main 2D Viewport (Dual Stacked WebGL2 + Crisp 2D Canvas) -->\n      <div data-id=\"stage-wrap\" class=\"relative w-full h-[460px] sm:h-[540px] select-none overflow-hidden\">\n        <canvas data-id=\"gl-canvas\" class=\"absolute inset-0 w-full h-full\"></canvas>\n        <canvas data-id=\"overlay-canvas\" class=\"absolute inset-0 w-full h-full\"></canvas>\n\n        <!-- Minimal Top-Left Interactive Hint -->\n        <div data-id=\"stage-hint\" class=\"pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-sm border border-[var(--border)]\">\n          Click or drag to inject spinor wavepackets · Draw unitary mirrors in Configure\n        </div>\n\n        <!-- Hardware Compute Badge -->\n        <div data-id=\"gpu-badge\" class=\"pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-mono tabular-nums border border-[var(--border)] backdrop-blur-sm\">\n          WebGL2 · initializing…\n        </div>\n\n        <!-- Subtle Hover Readout (Bottom Left) -->\n        <div data-id=\"hover-badge\" class=\"pointer-events-none hidden absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-mono tabular-nums border border-[var(--border)] backdrop-blur-sm\">\n        </div>\n      </div>\n\n      <!-- Delicate Stage Footer: Visualization Switcher + Caption -->\n      <div class=\"px-4 sm:px-5 py-2.5 border-t border-[var(--card-border)] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--muted-foreground)]\">\n        <div class=\"flex flex-wrap items-center gap-2.5 min-w-0\">\n          <div data-id=\"view-track\" class=\"qca-track overflow-x-auto no-scrollbar max-w-full\" role=\"radiogroup\" aria-label=\"Visualization Mode\"></div>\n          <span data-id=\"engine-caption\" class=\"leading-relaxed truncate hidden md:inline\">\n            GPU RGBA32F split-step unitary evolution\n          </span>\n        </div>\n        <div data-id=\"shortcut-hint\" class=\"font-mono opacity-80 shrink-0\">\n          Space play · M view · V reverse · R reset · T theme\n        </div>\n      </div>\n    </section>\n\n    <!-- Open Hairline Telemetry Strip (Zero Heavy Cards) -->\n    <section class=\"grid grid-cols-2 sm:grid-cols-4 border-t border-b border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]\">\n      <div class=\"py-3 px-3 sm:px-4\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Active Lattice</div>\n        <div data-id=\"kpi-cells\" class=\"text-base sm:text-lg font-medium font-mono tabular-nums text-[var(--foreground)] mt-0.5\">—</div>\n        <div data-id=\"kpi-cells-sub\" class=\"text-[11px] text-[var(--muted-foreground)] font-mono tabular-nums\">—</div>\n      </div>\n      <div class=\"py-3 px-3 sm:px-4\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Throughput</div>\n        <div data-id=\"kpi-perf\" class=\"text-base sm:text-lg font-medium font-mono tabular-nums text-[var(--foreground)] mt-0.5\">—</div>\n        <div data-id=\"kpi-perf-sub\" class=\"text-[11px] text-[var(--muted-foreground)] font-mono tabular-nums\">—</div>\n      </div>\n      <div class=\"py-3 px-3 sm:px-4\">\n        <div data-id=\"kpi-q-title\" class=\"text-[11px] text-[var(--muted-foreground)]\">Quantum Conservation</div>\n        <div data-id=\"kpi-q-val\" class=\"text-base sm:text-lg font-medium font-mono tabular-nums text-[var(--foreground)] mt-0.5\">—</div>\n        <div data-id=\"kpi-q-sub\" class=\"text-[11px] text-[var(--muted-foreground)] font-mono tabular-nums\">—</div>\n      </div>\n      <div class=\"py-3 px-3 sm:px-4\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Evolution Clock</div>\n        <div data-id=\"kpi-time\" class=\"text-base sm:text-lg font-medium font-mono tabular-nums text-[var(--foreground)] mt-0.5\">t = 0</div>\n        <div data-id=\"kpi-time-sub\" class=\"text-[11px] text-[var(--muted-foreground)] font-mono tabular-nums\">Forward U</div>\n      </div>\n    </section>";

export function mountLab(rootEl, host) {
  rootEl.innerHTML = TEMPLATE;
  const document = host.doc;
  const window = host.win;
  const requestAnimationFrame = host.raf;

  let __applyParams = null;

  (function () {

    'use strict';

    // =========================================================================
    // 1. MULTI-THEME PALETTE SYSTEM (Synchronized across 1D, 2D & 3D Labs)
    // =========================================================================

    const THEME_ORDER = ['system', 'scientific', 'vertigo', 'phosphor', 'kintsugi'];

    function detectHostTheme() {
      const root = document.documentElement;
      if (root.classList.contains('light')) return 'light';
      if (root.classList.contains('dark')) return 'dark';
      const bg = getComputedStyle(document.body).backgroundColor || '';
      const m = bg.match(/\d+/g);
      if (m && m.length >= 3) {
        const lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
        return lum > 0.52 ? 'light' : 'dark';
      }
      return 'dark';
    }

    function getPalette() {
      const tk = app.themeKey;
      if (tk === 'scientific') {
        return {
          key: 'scientific', light: true,
          bg: [0.988, 0.984, 0.969], bgCss: '#fcfbf7',
          wallRgb: [0.16, 0.20, 0.27], wallCss: '#283345',
          gridLine: 'rgba(20, 25, 35, 0.09)', fg: '#141923', muted: '#525d70',
          primary: '#0c4a6e', accent: '#c2410c',
          stops: [[12,74,110],[15,118,110],[180,110,12],[194,65,12],[29,78,216]]
        };
      }
      if (tk === 'vertigo') {
        return {
          key: 'vertigo', light: true,
          bg: [1.0, 1.0, 1.0], bgCss: '#ffffff',
          wallRgb: [0.06, 0.09, 0.17], wallCss: '#0f172a',
          gridLine: 'rgba(0, 85, 255, 0.09)', fg: '#050811', muted: '#4c5d7a',
          primary: '#ff3d00', accent: '#0055ff',
          stops: [[0,85,255],[0,180,216],[255,61,0],[217,0,119],[79,70,229]]
        };
      }
      if (tk === 'phosphor') {
        return {
          key: 'phosphor', light: false,
          bg: [0.014, 0.036, 0.024], bgCss: '#040a06',
          wallRgb: [0.14, 0.34, 0.23], wallCss: '#1f4d35',
          gridLine: 'rgba(34, 229, 139, 0.10)', fg: '#c4ffe0', muted: '#5da682',
          primary: '#22e58b', accent: '#ffb830',
          stops: [[16,185,129],[34,229,139],[140,255,190],[255,184,48],[56,240,175]]
        };
      }
      if (tk === 'kintsugi') {
        return {
          key: 'kintsugi', light: true,
          bg: [0.976, 0.957, 0.918], bgCss: '#f9f4ea',
          wallRgb: [0.22, 0.18, 0.14], wallCss: '#382e24',
          gridLine: 'rgba(60, 42, 20, 0.10)', fg: '#1d1916', muted: '#6b5f53',
          primary: '#b42318', accent: '#b8860b',
          stops: [[30,41,59],[71,85,105],[184,134,11],[180,35,24],[120,80,35]]
        };
      }
      const light = detectHostTheme() === 'light';
      if (light) {
        return {
          key: 'system', light: true,
          bg: [0.985, 0.990, 0.996], bgCss: '#fbfcfe',
          wallRgb: [0.15, 0.21, 0.31], wallCss: '#26354f',
          gridLine: 'rgba(15, 23, 42, 0.08)', fg: '#0f172a', muted: '#64748b',
          primary: '#0284c7', accent: '#7c3aed',
          stops: [[2,132,199],[14,165,233],[99,102,241],[217,70,239],[13,148,136]]
        };
      }
      return {
        key: 'system', light: false,
        bg: [0.036, 0.052, 0.088], bgCss: '#090d16',
        wallRgb: [0.22, 0.29, 0.42], wallCss: '#384a6b',
        gridLine: 'rgba(148, 163, 184, 0.09)', fg: '#f1f5f9', muted: '#94a3b8',
        primary: '#38bdf8', accent: '#a78bfa',
        stops: [[56,189,248],[34,211,238],[167,139,250],[244,114,182],[52,211,153]]
      };
    }

    function sampleStop(stops, t) {
      const u = ((t % 1) + 1) % 1;
      const x = u * 5;
      const i0 = Math.floor(x) % 5;
      const i1 = (i0 + 1) % 5;
      const f = x - Math.floor(x);
      const a = stops[i0], b = stops[i1];
      return [
        Math.round(a[0] + (b[0] - a[0]) * f),
        Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f)
      ];
    }

    // =========================================================================
    // 2. APPLICATION STATE & ENGINE CONFIGURATION
    // =========================================================================

    const ENGINE_CONFIG = {
      dirac: {
        grids: [
          { value: '128', label: '128×128 (16,384 cells)' },
          { value: '256', label: '256×256 (65,536 cells)' },
          { value: '512', label: '512×512 (262,144 cells)' },
          { value: '1024', label: '1024×1024 (1,048,576 cells)' }
        ],
        rules: [
          { value: 'harmonic', label: 'Harmonic Optical Trap (Revivals)' },
          { value: 'hofstadter', label: 'Magnetic Hofstadter (Cyclotron)' },
          { value: 'dirac', label: 'Chiral Dirac-Weyl (2D)' },
          { value: 'grover', label: 'Grover 2D Quantum Walk' },
          { value: 'kerr', label: 'Kerr Nonlinear Dirac' }
        ],
        inits: [
          { value: 'cyclotron', label: 'Oscillating / Cyclotron Orbit' },
          { value: 'gallery', label: 'Whispering Gallery Ring' },
          { value: 'doubleslit', label: 'Double-Slit Interference' },
          { value: 'vortices', label: 'Twin Spinor Collision' },
          { value: 'edge', label: 'Topological Chiral Edge' },
          { value: 'impulse', label: 'Central Impulse Caustic' }
        ],
        lenses: [
          { value: 'wavefield', label: 'Wavefield', caption: 'Phase-colored spinor amplitude · reflective walls conserve norm & U† reversibility' },
          { value: 'contours', label: 'Interferogram', caption: 'Topographic amplitude isolines, phase wavefronts & topological phase-vortex stars' },
          { value: 'relief', label: '2.5D Relief', caption: 'GPU normal-mapped heightfield shaded with directional iridescent studio specular' },
          { value: 'current', label: 'Probability Flow', caption: 'Exact discrete Dirac probability current J = (|R|²−|L|², |U|²−|D|²) vector field' }
        ],
        caption: 'GPU RGBA32F 4-component unitary wavefield'
      },
      clifford: {
        grids: [
          { value: '16', label: '16×16 (256 qubits)' },
          { value: '24', label: '24×24 (576 qubits)' },
          { value: '32', label: '32×32 (1,024 qubits)' },
          { value: '48', label: '48×48 (2,304 qubits)' }
        ],
        rules: [
          { value: 'gliders', label: '2D Margolus Quantum Gliders' },
          { value: 'sierpinski', label: '2D Sierpiński CNOT-S Fractal' },
          { value: 'cluster', label: '2D Cluster CZ-H Sheet' },
          { value: 'iswap', label: '2D Dual-Unitary iSWAP-H' }
        ],
        inits: [
          { value: 'gliders', label: 'Colliding Bell Gliders' },
          { value: 'center', label: 'Central Bell Seed' },
          { value: 'corners', label: 'Four-Corner Gliders' },
          { value: 'cross', label: 'Axis Cross Seed' }
        ],
        lenses: [
          { value: 'web', label: 'Entanglement Web', caption: 'Bit-packed symplectic plaquettes & nearest-neighbor stabilizer correlation bonds' },
          { value: 'halos', label: 'Stabilizer Halos', caption: 'Concentric interference rings scaled by log₂(weight) & curved entanglement filaments' },
          { value: 'horizon', label: 'Isometric Horizon', caption: '2.5D extruded entanglement light-cone topography · pillar height = log₂(stabilizer weight)' },
          { value: 'pauli', label: 'Pauli Glyphs', caption: 'Readable symplectic phase-space matrix: Z (|), X (—), Y (×) & maximally entangled rings' }
        ],
        caption: 'Bit-packed Uint32Array symplectic tableau'
      },
      exact: {
        grids: [
          { value: '2x2', label: '2×2 (4 qubits · 16 amp)' },
          { value: '3x2', label: '3×2 (6 qubits · 64 amp)' },
          { value: '3x3', label: '3×3 (9 qubits · 512 amp)' },
          { value: '4x3', label: '4×3 (12 qubits · 4,096 amp)' },
          { value: '4x4', label: '4×4 (16 qubits · 65,536 amp)' }
        ],
        rules: [
          { value: 'pxp2d', label: '2D PXP Many-Body Scars' },
          { value: 'dtc2d', label: '2D Floquet Time Crystal' },
          { value: 'goldilocks2d', label: '2D Goldilocks Controlled-H' },
          { value: 'ising2d', label: '2D Kicked Ising (ZZ + Rx)' },
          { value: 'scrambler2d', label: '2D Scrambler (√iSWAP + CZ)' }
        ],
        inits: [
          { value: 'neel', label: 'Néel Checkerboard |0101…⟩' },
          { value: 'center', label: 'Center Excitation |1⟩' },
          { value: 'bell', label: 'Bell Plaquette Pairs' },
          { value: 'diagonal', label: 'Diagonal Wave' }
        ],
        lenses: [
          { value: 'plaquettes', label: 'Bloch Plaquettes', caption: '3D-projected Bloch spheres & exact Mutual Information I(i:j) entanglement bonds' },
          { value: 'mandala', label: 'Chord Mandala', caption: 'Circular entanglement chord diagram weighted by I(i:j) & Wootters concurrence Cᵢⱼ' },
          { value: 'carpet', label: 'Hilbert Carpet', caption: 'Split view: 2D bipartition cut curtains + live 2^N Hilbert-space amplitude tapestry' },
          { value: 'heatmap', label: 'Concurrence Map', caption: 'Local von Neumann entropy S(ρᵢ) tiles + pairwise Wootters concurrence Cᵢⱼ filaments' }
        ],
        caption: 'Exact 2^N cache-blocked statevector'
      }
    };

    const app = {
      themeKey: 'system',
      engine: 'dirac',
      playing: true,
      reversed: false,
      stepCount: 0,
      stepsPerFrame: 2,
      // Dirac state
      diracL: 256,
      diracRule: 'harmonic',
      diracInit: 'cyclotron',
      diracLens: 'wavefield',
      diracTool: 'packet',
      diracTheta: 0.5, // slider 0..1
      diracGain: 2.6,
      diracNorm: 1.0,
      diracChiral: 0.0,
      // Clifford state
      cliffL: 32,
      cliffRule: 'gliders',
      cliffInit: 'gliders',
      cliffLens: 'web',
      // Exact 2^N state
      exactShape: '4x4',
      exactRule: 'pxp2d',
      exactInit: 'neel',
      exactLens: 'plaquettes',
      // Telemetry
      fps: 60,
      fpsFrames: 0,
      fpsLast: performance.now(),
      lastStepMs: 0.1,
      benchRunning: false,
      // Pointer
      pointerDown: false,
      lastGridX: -1,
      lastGridY: -1,
      hoverX: -1,
      hoverY: -1
    };

    // =========================================================================
    // 3. ENGINE A: 2D GPU WEBGL2 DIRAC / GROVER / KERR SPINOR QCA (+ CPU FALLBACK)
    // =========================================================================

    const glCanvas = document.getElementById('gl-canvas');
    const ovCanvas = document.getElementById('overlay-canvas');
    const ovCtx = ovCanvas.getContext('2d');

    let gl = null;
    let hasFloatFBO = false;
    let gpuRendererName = 'CPU Float32';

    const VS_QUAD = `#version 300 es
      precision highp float;
      precision highp int;
      out vec2 vUv;
      void main() {
        vec2 p = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID & 2) - 1);
        vUv = p * 0.5 + 0.5;
        gl_Position = vec4(p, 0.0, 1.0);
      }
    `;

    // Strictly unitary 4-component 2D QCA step with exact reflective walls & U† inverse
    const FS_DIRAC_STEP = `#version 300 es
      precision highp float;
      precision highp int;

      uniform sampler2D uTexA;    // (R.re, R.im, L.re, L.im)
      uniform sampler2D uTexB;    // (U.re, U.im, D.re, D.im)
      uniform sampler2D uWallTex; // R > 0.5 => reflective wall, G > 0.5 => mass domain flip
      uniform int uSize;
      uniform int uRule;          // 0=grover, 1=dirac, 2=kerr
      uniform int uDir;           // +1 forward U, -1 backward U†
      uniform float uTheta;       // coin angle param [0..1]
      uniform float uKerr;        // nonlinear coupling strength

      layout(location = 0) out vec4 outA;
      layout(location = 1) out vec4 outB;

      vec2 cmul(vec2 a, vec2 b) { return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }

      ivec2 wrapCoord(ivec2 c) {
        return (c + ivec2(uSize)) % uSize;
      }

      bool isWall(ivec2 c) {
        return texelFetch(uWallTex, wrapCoord(c), 0).r > 0.5;
      }

      void applyCoin(inout vec2 R, inout vec2 L, inout vec2 U, inout vec2 D, int rule, float theta, float domainSign, int dir) {
        if (rule == 0) {
          // 1-parameter strictly unitary Grover coin family: C(alpha) = a*J - I, a = (1 + e^(i*alpha))/4
          float alpha = (theta - 0.5) * 2.2 * float(dir);
          vec2 a = vec2(1.0 + cos(alpha), sin(alpha)) * 0.25;
          vec2 sum = R + L + U + D;
          vec2 m = cmul(a, sum);
          R = m - R;
          L = m - L;
          U = m - U;
          D = m - D;
        } else {
          // Coupled 2D Chiral Dirac-Weyl coin: R_x(t2) * R_y(t1) (exact reverse order for dir = -1)
          float t1 = (0.35 + theta * 0.90) * 1.5707963;
          float t2 = (0.28 + theta * 0.62) * 1.5707963 * domainSign;
          float c1 = cos(t1), s1 = sin(t1);
          float c2 = cos(t2), s2 = sin(t2);
          if (dir > 0) {
            // 1) Mix (R,U) and (L,D) by Ry(t1)
            vec2 nR = c1 * R - s1 * U;
            vec2 nU = s1 * R + c1 * U;
            vec2 nL = c1 * L + s1 * D;
            vec2 nD = -s1 * L + c1 * D;
            // 2) Mix (nR,nL) and (nU,nD) by Rx(t2) = [[c2, -i s2], [-i s2, c2]]
            vec2 iL = vec2(-nL.y, nL.x);
            vec2 iR = vec2(-nR.y, nR.x);
            vec2 iD = vec2(-nD.y, nD.x);
            vec2 iU = vec2(-nU.y, nU.x);
            R = c2 * nR - s2 * iL;
            L = c2 * nL - s2 * iR;
            U = c2 * nU + s2 * iD;
            D = c2 * nD + s2 * iU;
          } else {
            // Exact inverse: Rx(-t2) then Ry(-t1)
            vec2 iL = vec2(-L.y, L.x);
            vec2 iR = vec2(-R.y, R.x);
            vec2 iD = vec2(-D.y, D.x);
            vec2 iU = vec2(-U.y, U.x);
            vec2 nR = c2 * R + s2 * iL;
            vec2 nL = c2 * L + s2 * iR;
            vec2 nU = c2 * U - s2 * iD;
            vec2 nD = c2 * D - s2 * iU;
            R = c1 * nR + s1 * nU;
            U = -s1 * nR + c1 * nU;
            L = c1 * nL - s1 * nD;
            D = s1 * nL + c1 * nD;
          }
        }
      }

      void applyKerr(inout vec2 R, inout vec2 L, inout vec2 U, inout vec2 D, float g, int dir) {
        float norm2 = dot(R,R) + dot(L,L) + dot(U,U) + dot(D,D);
        float phi = -g * norm2 * float(dir);
        vec2 rot = vec2(cos(phi), sin(phi));
        R = cmul(R, rot);
        L = cmul(L, rot);
        U = cmul(U, rot);
        D = cmul(D, rot);
      }

      void applyFieldPhase(inout vec2 R, inout vec2 L, inout vec2 U, inout vec2 D, ivec2 wc, int rule, int dir) {
        if (rule == 3) {
          // Exact Magnetic Hofstadter Peierls flux: vertical hop picks up e^(+-i * 2*pi*Phi*x)
          float fx = float(wc.x) - float(uSize) * 0.5;
          float phi = (6.2831853 * 0.045) * fx * float(dir);
          vec2 rotP = vec2(cos(phi), sin(phi));
          vec2 rotM = vec2(rotP.x, -rotP.y);
          U = cmul(U, rotP);
          D = cmul(D, rotM);
        } else if (rule == 4) {
          // Exact 2D Harmonic Optical Trap: parabolic lens phase e^(-i * omega * r^2) -> perpetual revivals & breathing focus!
          vec2 d = (vec2(wc) + 0.5) / float(uSize) - 0.5;
          float r2 = dot(d, d);
          float phi = -18.5 * r2 * float(dir);
          vec2 rot = vec2(cos(phi), sin(phi));
          R = cmul(R, rot);
          L = cmul(L, rot);
          U = cmul(U, rot);
          D = cmul(D, rot);
        }
      }

      void fetchCoinPre(ivec2 c, out vec2 R, out vec2 L, out vec2 U, out vec2 D) {
        ivec2 wc = wrapCoord(c);
        vec4 a = texelFetch(uTexA, wc, 0);
        vec4 b = texelFetch(uTexB, wc, 0);
        R = a.xy; L = a.zw; U = b.xy; D = b.zw;
        vec4 w = texelFetch(uWallTex, wc, 0);
        if (w.r > 0.5) { R = vec2(0.0); L = vec2(0.0); U = vec2(0.0); D = vec2(0.0); return; }
        float domainSign = w.g > 0.5 ? -1.0 : 1.0;
        if (uRule == 2) applyKerr(R, L, U, D, uKerr, 1);
        applyCoin(R, L, U, D, uRule, uTheta, domainSign, 1);
        if (uRule == 3 || uRule == 4) applyFieldPhase(R, L, U, D, wc, uRule, 1);
      }

      void main() {
        ivec2 xy = ivec2(gl_FragCoord.xy);
        vec4 wHere = texelFetch(uWallTex, xy, 0);
        if (wHere.r > 0.5) {
          outA = vec4(0.0);
          outB = vec4(0.0);
          return;
        }

        if (uDir > 0) {
          // Forward: U = S * P * C * (K)
          vec2 R, L, U, D;
          vec2 tR, tL, tU, tD;
          vec2 sR, sL, sU, sD;
          fetchCoinPre(xy, sR, sL, sU, sD);

          if (!isWall(xy + ivec2(-1, 0))) {
            fetchCoinPre(xy + ivec2(-1, 0), tR, tL, tU, tD);
            R = tR;
          } else {
            R = -sL;
          }

          if (!isWall(xy + ivec2(1, 0))) {
            fetchCoinPre(xy + ivec2(1, 0), tR, tL, tU, tD);
            L = tL;
          } else {
            L = -sR;
          }

          if (!isWall(xy + ivec2(0, -1))) {
            fetchCoinPre(xy + ivec2(0, -1), tR, tL, tU, tD);
            U = tU;
          } else {
            U = -sD;
          }

          if (!isWall(xy + ivec2(0, 1))) {
            fetchCoinPre(xy + ivec2(0, 1), tR, tL, tU, tD);
            D = tD;
          } else {
            D = -sU;
          }

          outA = vec4(R, L);
          outB = vec4(U, D);
        } else {
          // Backward: U† = (K†) * C† * P† * S†
          vec4 aHere = texelFetch(uTexA, xy, 0);
          vec4 bHere = texelFetch(uTexB, xy, 0);
          vec2 R, L, U, D;

          if (!isWall(xy + ivec2(1, 0))) {
            R = texelFetch(uTexA, wrapCoord(xy + ivec2(1, 0)), 0).xy;
          } else {
            R = -aHere.zw;
          }

          if (!isWall(xy + ivec2(-1, 0))) {
            L = texelFetch(uTexA, wrapCoord(xy + ivec2(-1, 0)), 0).zw;
          } else {
            L = -aHere.xy;
          }

          if (!isWall(xy + ivec2(0, 1))) {
            U = texelFetch(uTexB, wrapCoord(xy + ivec2(0, 1)), 0).xy;
          } else {
            U = -bHere.zw;
          }

          if (!isWall(xy + ivec2(0, -1))) {
            D = texelFetch(uTexB, wrapCoord(xy + ivec2(0, -1)), 0).zw;
          } else {
            D = -bHere.xy;
          }

          float domainSign = wHere.g > 0.5 ? -1.0 : 1.0;
          if (uRule == 3 || uRule == 4) applyFieldPhase(R, L, U, D, xy, uRule, -1);
          applyCoin(R, L, U, D, uRule, uTheta, domainSign, -1);
          if (uRule == 2) applyKerr(R, L, U, D, uKerr, -1);

          outA = vec4(R, L);
          outB = vec4(U, D);
        }
      }
    `;

    // High-clarity domain-colored 2D visualization shader (zero dynamic uniform array indexing!)
    const FS_DIRAC_RENDER = `#version 300 es
      precision highp float;
      precision highp int;

      in vec2 vUv;
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform sampler2D uWallTex;
      uniform int uLens;        // 0=phase+amp, 1=prob, 2=chirality
      uniform int uLightTheme;  // 1=light background, 0=dark background
      uniform float uGain;
      uniform vec3 uBg;
      uniform vec3 uWallRgb;
      uniform vec3 uStop0;
      uniform vec3 uStop1;
      uniform vec3 uStop2;
      uniform vec3 uStop3;
      uniform vec3 uStop4;
      uniform vec2 uViewport;
      uniform float uSize;

      out vec4 fragColor;

      vec3 paletteStop(float t) {
        float u = fract(t) * 5.0;
        int idx = int(floor(u));
        float f = fract(u);
        if (idx == 0) return mix(uStop0, uStop1, f);
        if (idx == 1) return mix(uStop1, uStop2, f);
        if (idx == 2) return mix(uStop2, uStop3, f);
        if (idx == 3) return mix(uStop3, uStop4, f);
        return mix(uStop4, uStop0, f);
      }

      float phaseAt(vec2 p) {
        vec4 a = texture(uTexA, p);
        vec4 b = texture(uTexB, p);
        vec2 net = a.xy + a.zw + b.xy + b.zw;
        return atan(net.y, net.x);
      }

      float heightAt(vec2 p) {
        vec4 a = texture(uTexA, p);
        vec4 b = texture(uTexB, p);
        float pr = dot(a, a) + dot(b, b);
        return pow(clamp(1.0 - exp(-sqrt(pr) * uGain * 7.5), 0.0, 1.0), 0.78);
      }

      float wrapPi(float d) {
        return mod(d + 3.14159265, 6.2831853) - 3.14159265;
      }

      vec3 sampleColorV(vec2 p, out float vOut) {
        vec4 a = texture(uTexA, p);
        vec4 b = texture(uTexB, p);
        float pr = dot(a, a) + dot(b, b);
        vOut = pow(clamp(1.0 - exp(-sqrt(pr) * uGain * 7.5), 0.0, 1.0), 0.78);
        vec2 net = a.xy + a.zw + b.xy + b.zw;
        float ph = atan(net.y, net.x) / 6.2831853 + 0.5;
        return paletteStop(ph);
      }

      void main() {
        // Aspect-fit square lattice centered in viewport
        float aspect = uViewport.x / max(1.0, uViewport.y);
        vec2 uv = vUv;
        if (aspect > 1.0) {
          uv.x = (uv.x - 0.5) * aspect + 0.5;
        } else {
          uv.y = (uv.y - 0.5) / aspect + 0.5;
        }

        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
          fragColor = vec4(uBg, 1.0);
          return;
        }

        float texel = 1.0 / max(1.0, uSize);
        vec4 w = texture(uWallTex, uv);
        if (w.r > 0.5) {
          // Edge-lit optical mirror: lights up right where the quantum wave impacts the boundary!
          float hit = max(
            max(heightAt(uv + vec2(texel * 1.5, 0.0)), heightAt(uv - vec2(texel * 1.5, 0.0))),
            max(heightAt(uv + vec2(0.0, texel * 1.5)), heightAt(uv - vec2(0.0, texel * 1.5)))
          );
          float hatch = step(0.5, fract((uv.x + uv.y) * uSize * 0.25));
          vec3 wc = mix(uWallRgb, uWallRgb * (uLightTheme == 1 ? 1.22 : 1.42), hatch * 0.22);
          vec3 rimGlow = mix(uStop0, vec3(1.0), uLightTheme == 1 ? 0.15 : 0.45);
          wc = mix(wc, rimGlow, clamp(hit * 1.15, 0.0, 0.85));
          fragColor = vec4(wc, 1.0);
          return;
        }

        vec4 a = texture(uTexA, uv);
        vec4 b = texture(uTexB, uv);
        vec2 R = a.xy, L = a.zw, U = b.xy, D = b.zw;
        float pR = dot(R, R), pL = dot(L, L), pU = dot(U, U), pD = dot(D, D);
        float prob = pR + pL + pU + pD;
        float amp = sqrt(prob);
        float v = pow(clamp(1.0 - exp(-amp * uGain * 7.5), 0.0, 1.0), 0.78);
        vec2 net = R + L + U + D;
        float phase = atan(net.y, net.x) / 6.2831853 + 0.5;
        vec3 hueCol = paletteStop(phase);

        // Local amplitude gradient for caustic specular sheen & prism dispersion
        float hL = heightAt(uv - vec2(texel, 0.0));
        float hR = heightAt(uv + vec2(texel, 0.0));
        float hD = heightAt(uv - vec2(0.0, texel));
        float hU = heightAt(uv + vec2(0.0, texel));
        vec2 gradV = vec2(hR - hL, hU - hD);
        float gradMag = length(gradV);

        vec3 col;
        if (uLens == 0) {
          // 0) Luminous Optical Wavefield: Multi-radius GPU bloom + caustic crests + prismatic micro-dispersion
          float r1 = texel * 2.2;
          float r2 = texel * 5.0;
          float v1, v2, v3, v4, v5, v6, v7, v8;
          vec3 c1 = sampleColorV(uv + vec2(r1, 0.0), v1);
          vec3 c2 = sampleColorV(uv - vec2(r1, 0.0), v2);
          vec3 c3 = sampleColorV(uv + vec2(0.0, r1), v3);
          vec3 c4 = sampleColorV(uv - vec2(0.0, r1), v4);
          vec3 c5 = sampleColorV(uv + vec2(r2, r2) * 0.707, v5);
          vec3 c6 = sampleColorV(uv + vec2(-r2, r2) * 0.707, v6);
          vec3 c7 = sampleColorV(uv + vec2(r2, -r2) * 0.707, v7);
          vec3 c8 = sampleColorV(uv + vec2(-r2, -r2) * 0.707, v8);

          vec3 bloomCol = (c1*v1 + c2*v2 + c3*v3 + c4*v4) * 0.16 + (c5*v5 + c6*v6 + c7*v7 + c8*v8) * 0.09;
          float bloomAmt = (v1 + v2 + v3 + v4) * 0.16 + (v5 + v6 + v7 + v8) * 0.09;

          // Subtle prismatic chromatic sheen along steep wave interference ridges
          vec3 prismCol = vec3(
            paletteStop(phase + 0.045 * clamp(gradMag * 6.0, 0.0, 1.0)).r,
            hueCol.g,
            paletteStop(phase - 0.045 * clamp(gradMag * 6.0, 0.0, 1.0)).b
          );
          float caustic = pow(clamp(gradMag * 4.6, 0.0, 1.0), 1.45) * smoothstep(0.08, 0.55, v);
          float hotCore = smoothstep(0.58, 1.0, v);

          if (uLightTheme == 1) {
            // Sculpted luminous glass / watercolor depth + bright specular caustic rim
            vec3 base = mix(uBg, prismCol, clamp(v * 1.12, 0.0, 1.0));
            vec3 softHalo = mix(uBg, bloomCol / max(0.001, bloomAmt), clamp(bloomAmt * 0.42, 0.0, 0.45));
            col = mix(softHalo, base, smoothstep(0.02, 0.28, v));
            col = mix(col, prismCol * 0.58, smoothstep(0.76, 1.0, v) * 0.28);
            col += vec3(1.0, 0.99, 0.97) * caustic * 0.42;
          } else {
            // Deep laser-cavity optical bloom + incandescent caustic crests
            col = uBg + bloomCol * 0.72;
            col = mix(col, prismCol * 1.12, clamp(v * 1.08, 0.0, 1.0));
            col += prismCol * bloomAmt * 0.45;
            col += vec3(0.96, 0.99, 1.0) * (hotCore * 0.62 + caustic * 0.52);
          }
        } else if (uLens == 1) {
          // 1) Interferogram: Luminous topographic isolines, phase wavefronts & diffraction starburst vortices
          float ampBand = abs(fract(v * 8.5) - 0.5);
          float ampLine = 1.0 - smoothstep(0.0, 0.075, ampBand);
          float ampHalo = 1.0 - smoothstep(0.0, 0.22, ampBand);
          float phBand = abs(fract(phase * 4.0) - 0.5);
          float phLine = 1.0 - smoothstep(0.0, 0.055, phBand);

          // Exact 2x2 plaquette phase winding detects topological phase singularities (vortices)
          float p00 = phaseAt(uv);
          float p10 = phaseAt(uv + vec2(texel, 0.0));
          float p11 = phaseAt(uv + vec2(texel, texel));
          float p01 = phaseAt(uv + vec2(0.0, texel));
          float wind = wrapPi(p10 - p00) + wrapPi(p11 - p10) + wrapPi(p01 - p11) + wrapPi(p00 - p01);
          float isVortex = smoothstep(3.2, 5.0, abs(wind)) * smoothstep(0.03, 0.14, v);
          // Cross-diffraction sparkle from neighbor vortex detection
          float vN = smoothstep(3.4, 5.0, abs(wrapPi(phaseAt(uv + vec2(texel, -texel)) - phaseAt(uv + vec2(0.0, -texel))) + wrapPi(p10 - phaseAt(uv + vec2(texel, -texel))) + wrapPi(p00 - p10) + wrapPi(phaseAt(uv + vec2(0.0, -texel)) - p00)));
          float vW = smoothstep(3.4, 5.0, abs(wrapPi(p00 - phaseAt(uv - vec2(texel, 0.0))) + wrapPi(p01 - p00) + wrapPi(phaseAt(uv + vec2(-texel, texel)) - p01) + wrapPi(phaseAt(uv - vec2(texel, 0.0)) - phaseAt(uv + vec2(-texel, texel)))));
          float starGlint = clamp(isVortex + (vN + vW) * 0.45 * smoothstep(0.03, 0.14, v), 0.0, 1.0);

          vec3 baseTint = mix(uBg, hueCol, v * (uLightTheme == 1 ? 0.34 : 0.34));
          vec3 contourCol = uLightTheme == 1 ? mix(uWallRgb, hueCol * 0.68, 0.72) : mix(hueCol, vec3(1.0), 0.45);
          vec3 crestCol = uLightTheme == 1 ? uStop0 : uStop2;
          col = baseTint;
          if (uLightTheme == 0) col += hueCol * ampHalo * smoothstep(0.05, 0.25, v) * 0.24;
          col = mix(col, contourCol, ampLine * smoothstep(0.03, 0.14, v) * 0.92);
          col = mix(col, crestCol, phLine * smoothstep(0.12, 0.35, v) * 0.52);
          vec3 vortCol = wind > 0.0 ? uStop3 : uStop0;
          col = mix(col, uLightTheme == 1 ? vortCol : vec3(1.0, 0.97, 0.82), starGlint * 0.98);
        } else if (uLens == 2) {
          // 2) 2.5D Sculpted Iridescent Fresnel Relief (liquid metal / studio porcelain heightfield)
          vec3 N = normalize(vec3((hL - hR) * 4.8, (hD - hU) * 4.8, 0.38));
          vec3 lightKey = normalize(vec3(-0.55, 0.65, 0.75));
          vec3 lightRim = normalize(vec3(0.75, -0.50, 0.45));
          vec3 viewDir = vec3(0.0, 0.0, 1.0);
          float diff = max(dot(N, lightKey), 0.0);
          float rim = max(dot(N, lightRim), 0.0);
          float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 2.4);
          float spec = pow(max(dot(N, normalize(lightKey + viewDir)), 0.0), 54.0);
          float specRim = pow(max(dot(N, normalize(lightRim + viewDir)), 0.0), 28.0);

          // Fine topographic micro-grid warped subtly by wave height
          vec2 gUv = (uv + N.xy * 0.010) * 28.0;
          float gx = 1.0 - smoothstep(0.0, 0.045, abs(fract(gUv.x) - 0.5));
          float gy = 1.0 - smoothstep(0.0, 0.045, abs(fract(gUv.y) - 0.5));
          float mesh = max(gx, gy) * (0.10 + 0.28 * v);

          vec3 irid = paletteStop(phase + fresnel * 0.18);
          vec3 matCol = mix(uBg, irid, 0.22 + 0.78 * v);
          if (uLightTheme == 1) {
            col = matCol * (0.56 + 0.54 * diff) + uStop2 * (rim * 0.18 + fresnel * 0.24) * v + vec3(1.0) * (spec * 0.95 + specRim * 0.25) * (0.25 + 0.75 * v);
            col = mix(col, uWallRgb, mesh * 0.38);
          } else {
            col = matCol * (0.34 + 0.88 * diff) + irid * (rim * 0.42 + fresnel * 0.55) * v + vec3(0.96, 0.99, 1.0) * (spec * 1.25 + specRim * 0.45) * (0.18 + 0.82 * v);
            col = mix(col, irid * 1.15 + vec3(0.18), mesh * 0.36);
          }
          col = mix(uBg, col, smoothstep(0.0, 0.03, v) * 0.97 + 0.03);
        } else {
          // 3) Probability Current Flow: Exact Dirac flux J + luminous streamline energy ribbons & GPU arrows
          vec2 J = vec2(pR - pL, pU - pD);
          float jMag = length(J);
          float jNorm = clamp(jMag / max(prob, 1e-10), 0.0, 1.0);
          float jAng = atan(J.y, J.x) / 6.2831853 + 0.5;
          vec3 flowHue = paletteStop(jAng);
          // Kinetic streamline shimmer orthogonal to local flow vector
          vec2 jDir = jMag > 1e-9 ? J / jMag : vec2(1.0, 0.0);
          float ribbon = 0.5 + 0.5 * sin(dot(uv * 160.0, vec2(-jDir.y, jDir.x)));
          col = mix(uBg, flowHue, v * (uLightTheme == 1 ? 0.48 : 0.48));
          col += flowHue * pow(ribbon, 3.0) * jNorm * v * (uLightTheme == 1 ? 0.18 : 0.34);

          // Procedural 28x28 GPU arrow grid pointing along local probability current J
          float cells = 28.0;
          vec2 cellCenter = (floor(uv * cells) + 0.5) / cells;
          vec2 local = fract(uv * cells) - 0.5;
          vec4 ca = texture(uTexA, cellCenter);
          vec4 cb = texture(uTexB, cellCenter);
          vec4 cw = texture(uWallTex, cellCenter);
          if (cw.r < 0.5) {
            float cR = dot(ca.xy, ca.xy), cL = dot(ca.zw, ca.zw), cU = dot(cb.xy, cb.xy), cD = dot(cb.zw, cb.zw);
            float cProb = cR + cL + cU + cD;
            float cV = pow(clamp(1.0 - exp(-sqrt(cProb) * uGain * 7.5), 0.0, 1.0), 0.78);
            vec2 cJ = vec2(cR - cL, cU - cD);
            float cLen = length(cJ);
            if (cV > 0.05 && cLen > 1e-9) {
              vec2 dir = cJ / cLen;
              vec2 rot = vec2(local.x * dir.x + local.y * dir.y, -local.x * dir.y + local.y * dir.x);
              float scale = 0.14 + 0.28 * clamp(cLen / max(cProb, 1e-10), 0.0, 1.0) * (0.4 + 0.6 * cV);
              float shaft = max(abs(rot.y) - 0.036, max(-rot.x - scale, rot.x - scale * 0.65));
              float tipX = rot.x - scale * 0.45;
              float head = max(tipX - 0.16, abs(rot.y) - max(0.0, (0.16 - tipX) * 0.68));
              head = max(head, -tipX);
              float dArrow = min(shaft, head);
              float arrowGlow = 1.0 - smoothstep(0.0, 0.12, dArrow);
              float arrowMask = 1.0 - smoothstep(-0.018, 0.018, dArrow);
              vec3 arrowCol = uLightTheme == 1 ? mix(uWallRgb, flowHue * 0.55, 0.55) : mix(flowHue, vec3(1.0), 0.68);
              if (uLightTheme == 0) col += flowHue * arrowGlow * cV * 0.35;
              col = mix(col, arrowCol, arrowMask * clamp(cV * 1.4, 0.0, 0.98));
            }
          }
        }

        // Subtle topological domain-wall indicator line (when mass sign flips)
        float domGrad = abs(dFdx(w.g)) + abs(dFdy(w.g));
        if (domGrad > 0.01) {
          vec3 domCol = uLightTheme == 1 ? vec3(0.45, 0.50, 0.60) : vec3(0.55, 0.80, 1.0);
          col = mix(col, domCol, 0.55);
        }

        // Subtle optical-table radial vignette on dark themes for museum depth
        if (uLightTheme == 0) {
          float distC = length(uv - 0.5);
          col *= (1.0 - smoothstep(0.42, 0.78, distC) * 0.22);
        }

        // Delicate border hairline around lattice frame
        float px = 1.2 / max(1.0, min(uViewport.x, uViewport.y));
        if (uv.x < px || uv.x > 1.0 - px || uv.y < px || uv.y > 1.0 - px) {
          col = mix(col, uWallRgb, 0.40);
        }

        fragColor = vec4(col, 1.0);
      }
    `;

    // GPU WebGL2 resources
    let progStep = null, progRender = null, quadVao = null;
    let diracTexA = [null, null], diracTexB = [null, null], diracFbo = [null, null];
    let diracWallTex = null;
    let diracPing = 0;

    // CPU mirror of wall & domain mask (RGBA8: R=wall 0/255, G=domainFlip 0/255)
    let diracWallCpu = null;
    // CPU Float32 fallback state (used only if WebGL2 float FBO unavailable)
    let cpuDiracA = null, cpuDiracB = null, cpuDiracNextA = null, cpuDiracNextB = null;
    let cpuImgData = null;

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error('Shader compile error: ' + log);
      }
      return sh;
    }

    function linkProgram(vsSrc, fsSrc) {
      const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p);
        gl.deleteProgram(p);
        throw new Error('Program link error: ' + log);
      }
      return p;
    }

    function initWebGL2() {
      try {
        gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: false });
        if (!gl) return false;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          gpuRendererName = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'WebGL2 GPU';
          if (gpuRendererName.length > 34) gpuRendererName = gpuRendererName.slice(0, 34) + '…';
        } else {
          gpuRendererName = 'WebGL2 GPU';
        }

        const extFloat = gl.getExtension('EXT_color_buffer_float');
        if (!extFloat) { hasFloatFBO = false; return false; }

        progStep = linkProgram(VS_QUAD, FS_DIRAC_STEP);
        progRender = linkProgram(VS_QUAD, FS_DIRAC_RENDER);
        quadVao = gl.createVertexArray();

        // Test minimal 4x4 RGBA32F MRT FBO completeness
        const t0 = gl.createTexture(), t1 = gl.createTexture(), fb = gl.createFramebuffer();
        for (const t of [t0, t1]) {
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, 4, 0, gl.RGBA, gl.FLOAT, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t0, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, t1, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fb);
        gl.deleteTexture(t0);
        gl.deleteTexture(t1);

        hasFloatFBO = complete;
        return complete;
      } catch (err) {
        console.warn('WebGL2 float FBO unavailable, falling back to CPU Float32:', err);
        hasFloatFBO = false;
        return false;
      }
    }

    function createFloatTex(size, data) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, size, size, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      return t;
    }

    function uploadWallTex() {
      const L = app.diracL;
      if (!hasFloatFBO) return;
      if (!diracWallTex) {
        diracWallTex = gl.createTexture();
      }
      gl.bindTexture(gl.TEXTURE_2D, diracWallTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, L, L, 0, gl.RGBA, gl.UNSIGNED_BYTE, diracWallCpu);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }

    function allocDirac(L) {
      app.diracL = L;
      diracWallCpu = new Uint8Array(L * L * 4);
      const initA = new Float32Array(L * L * 4);
      const initB = new Float32Array(L * L * 4);

      populateDiracInitialState(L, initA, initB, diracWallCpu);

      if (hasFloatFBO) {
        for (let i = 0; i < 2; i++) {
          if (diracTexA[i]) gl.deleteTexture(diracTexA[i]);
          if (diracTexB[i]) gl.deleteTexture(diracTexB[i]);
          if (diracFbo[i]) gl.deleteFramebuffer(diracFbo[i]);
          diracTexA[i] = createFloatTex(L, i === 0 ? initA : null);
          diracTexB[i] = createFloatTex(L, i === 0 ? initB : null);
          const fb = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, diracTexA[i], 0);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, diracTexB[i], 0);
          gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
          diracFbo[i] = fb;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        diracPing = 0;
        uploadWallTex();
      } else {
        cpuDiracA = initA;
        cpuDiracB = initB;
        cpuDiracNextA = new Float32Array(L * L * 4);
        cpuDiracNextB = new Float32Array(L * L * 4);
        cpuImgData = null;
      }

      app.stepCount = 0;
      app.reversed = false;
      app.diracNorm = 1.0;
    }

    function populateDiracInitialState(L, A, B, W) {
      A.fill(0); B.fill(0); W.fill(0);
      const mode = app.diracInit;

      const addGaussian = (cx, cy, sigma, kx, ky, spinor) => {
        const rad = Math.ceil(sigma * 3.8);
        const s2 = 2 * sigma * sigma;
        for (let dy = -rad; dy <= rad; dy++) {
          const y = (Math.round(cy) + dy + L) % L;
          for (let dx = -rad; dx <= rad; dx++) {
            const x = (Math.round(cx) + dx + L) % L;
            const idx = (y * L + x) * 4;
            if (W[idx] > 127) continue;
            const env = Math.exp(-(dx * dx + dy * dy) / s2);
            const ph = kx * dx + ky * dy;
            const c = Math.cos(ph) * env, s = Math.sin(ph) * env;
            // spinor = [Rr, Ri, Lr, Li, Ur, Ui, Dr, Di]
            A[idx]     += c * spinor[0] - s * spinor[1];
            A[idx + 1] += c * spinor[1] + s * spinor[0];
            A[idx + 2] += c * spinor[2] - s * spinor[3];
            A[idx + 3] += c * spinor[3] + s * spinor[2];
            B[idx]     += c * spinor[4] - s * spinor[5];
            B[idx + 1] += c * spinor[5] + s * spinor[4];
            B[idx + 2] += c * spinor[6] - s * spinor[7];
            B[idx + 3] += c * spinor[7] + s * spinor[6];
          }
        }
      };

      if (mode === 'doubleslit') {
        // Vertical mirror barrier slightly right of center with two clean apertures
        const wallX = Math.floor(L * 0.48);
        const thick = Math.max(2, Math.floor(L / 96));
        const slitGap = Math.max(4, Math.floor(L * 0.032));
        const slitSep = Math.floor(L * 0.095);
        const cy = Math.floor(L * 0.5);
        for (let y = 0; y < L; y++) {
          const inSlit1 = Math.abs(y - (cy - slitSep)) <= slitGap;
          const inSlit2 = Math.abs(y - (cy + slitSep)) <= slitGap;
          if (!inSlit1 && !inSlit2) {
            for (let tx = 0; tx < thick; tx++) {
              const wx = (wallX + tx) % L;
              W[(y * L + wx) * 4] = 255;
            }
          }
        }
        // Rightward-directed coherent Gaussian wavepacket aimed straight at the double slit
        const sigma = Math.max(4, L * 0.052);
        addGaussian(L * 0.36, L * 0.5, sigma, 1.35, 0.0, [0.92, 0, -0.15, 0, 0.24, 0.12, 0.24, -0.12]);
      } else if (mode === 'impulse') {
        const sigma = Math.max(1.6, L * 0.011);
        addGaussian(L * 0.5, L * 0.5, sigma, 0, 0, [0.5, 0, -0.5, 0, 0, 0.5, 0, -0.5]);
      } else if (mode === 'vortices') {
        const sigma = Math.max(4, L * 0.042);
        // Two counter-propagating spinor packets with opposite chiral phase winding
        const rad = Math.ceil(sigma * 3.5);
        const s2 = 2 * sigma * sigma;
        const centers = [
          { cx: L * 0.34, cy: L * 0.5, kx: 1.15, wind: 1 },
          { cx: L * 0.66, cy: L * 0.5, kx: -1.15, wind: -1 }
        ];
        for (const p of centers) {
          for (let dy = -rad; dy <= rad; dy++) {
            const y = (Math.round(p.cy) + dy + L) % L;
            for (let dx = -rad; dx <= rad; dx++) {
              const x = (Math.round(p.cx) + dx + L) % L;
              const idx = (y * L + x) * 4;
              const r = Math.hypot(dx, dy);
              const env = (r / sigma) * Math.exp(-(dx * dx + dy * dy) / s2);
              const ang = Math.atan2(dy, dx) * p.wind + p.kx * dx;
              const c = Math.cos(ang) * env, s = Math.sin(ang) * env;
              A[idx]     += c * (p.kx > 0 ? 0.85 : 0.2);
              A[idx + 1] += s * (p.kx > 0 ? 0.85 : 0.2);
              A[idx + 2] += c * (p.kx < 0 ? 0.85 : 0.2);
              A[idx + 3] += s * (p.kx < 0 ? 0.85 : 0.2);
              B[idx]     += -s * 0.35;
              B[idx + 1] +=  c * 0.35;
              B[idx + 2] +=  s * 0.35;
              B[idx + 3] += -c * 0.35;
            }
          }
        }
      } else if (mode === 'cyclotron') {
        // Displaced coherent momentum-kicked packet for perpetual Harmonic Trap revivals or Magnetic Cyclotron orbits!
        const sigma = Math.max(4, L * 0.048);
        addGaussian(L * 0.30, L * 0.50, sigma, 0.0, 1.35, [0.42, 0.28, -0.42, 0.28, 0.72, 0, -0.18, 0.14]);
        addGaussian(L * 0.70, L * 0.50, sigma, 0.0, -1.35, [-0.42, 0.28, 0.42, 0.28, -0.18, 0.14, 0.72, 0]);
      } else if (mode === 'gallery') {
        // Circular Whispering Gallery reflective cavity: traps tangential wavepackets into eternal star caustics!
        const cx = L * 0.5, cy = L * 0.5, R = L * 0.43;
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const dist = Math.hypot(x - cx, y - cy);
            if (dist >= R) W[(y * L + x) * 4] = 255;
          }
        }
        const sigma = Math.max(3.5, L * 0.042);
        addGaussian(L * 0.24, L * 0.50, sigma, 0.35, 1.45, [0.48, 0.2, -0.2, 0.2, 0.78, 0, -0.15, 0.15]);
      } else if (mode === 'edge') {
        const midX = Math.floor(L * 0.5);
        for (let y = 0; y < L; y++) {
          for (let x = midX; x < L; x++) {
            W[(y * L + x) * 4 + 1] = 255;
          }
        }
        const sigma = Math.max(3, L * 0.028);
        addGaussian(midX, L * 0.5, sigma, 0.0, 1.25, [0.5, 0.25, 0.5, -0.25, 0.55, 0, -0.15, 0.15]);
      }

      // Normalize total probability ||psi||^2 = 1.0
      let sum = 0;
      for (let i = 0; i < A.length; i++) sum += A[i] * A[i] + B[i] * B[i];
      if (sum > 1e-12) {
        const inv = 1 / Math.sqrt(sum);
        for (let i = 0; i < A.length; i++) { A[i] *= inv; B[i] *= inv; }
      }
    }

    function getDiracRuleId() {
      if (app.diracRule === 'grover') return 0;
      if (app.diracRule === 'dirac') return 1;
      if (app.diracRule === 'kerr') return 2;
      if (app.diracRule === 'hofstadter') return 3;
      return 4; // harmonic
    }

    function stepDiracGPU(dir) {
      const L = app.diracL;
      const src = diracPing;
      const dst = 1 - diracPing;

      gl.viewport(0, 0, L, L);
      gl.bindFramebuffer(gl.FRAMEBUFFER, diracFbo[dst]);
      gl.useProgram(progStep);
      gl.bindVertexArray(quadVao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, diracTexA[src]);
      gl.uniform1i(gl.getUniformLocation(progStep, 'uTexA'), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, diracTexB[src]);
      gl.uniform1i(gl.getUniformLocation(progStep, 'uTexB'), 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, diracWallTex);
      gl.uniform1i(gl.getUniformLocation(progStep, 'uWallTex'), 2);

      gl.uniform1i(gl.getUniformLocation(progStep, 'uSize'), L);
      gl.uniform1i(gl.getUniformLocation(progStep, 'uRule'), getDiracRuleId());
      gl.uniform1i(gl.getUniformLocation(progStep, 'uDir'), dir);
      gl.uniform1f(gl.getUniformLocation(progStep, 'uTheta'), app.diracTheta);
      gl.uniform1f(gl.getUniformLocation(progStep, 'uKerr'), 0.10 * L * L);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      diracPing = dst;
    }

    // Exact CPU Float32 fallback (for devices without EXT_color_buffer_float)
    function stepDiracCPU(dir) {
      const L = app.diracL;
      const A = cpuDiracA, B = cpuDiracB, nA = cpuDiracNextA, nB = cpuDiracNextB, W = diracWallCpu;
      const ruleId = getDiracRuleId();
      const alpha = (app.diracTheta - 0.5) * 2.2 * dir;
      const aRe = (1 + Math.cos(alpha)) * 0.25, aIm = Math.sin(alpha) * 0.25;
      const t1 = (0.35 + app.diracTheta * 0.90) * Math.PI * 0.5;
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const t2Base = (0.28 + app.diracTheta * 0.62) * Math.PI * 0.5;
      const kerrG = 0.10 * L * L;

      const coinCell = (srcA, srcB, idx, d) => {
        let Rr = srcA[idx], Ri = srcA[idx+1], Lr = srcA[idx+2], Li = srcA[idx+3];
        let Ur = srcB[idx], Ui = srcB[idx+1], Dr = srcB[idx+2], Di = srcB[idx+3];
        if (W[idx] > 127) return [0,0,0,0,0,0,0,0];
        const cell = idx >>> 2, cx = cell % L, cy = (cell / L) | 0;
        const dom = W[idx+1] > 127 ? -1 : 1;

        const applyField = (sgn) => {
          if (ruleId === 3) {
            const phi = (2 * Math.PI * 0.045) * (cx - L * 0.5) * sgn;
            const cr = Math.cos(phi), ci = Math.sin(phi);
            [Ur, Ui] = [Ur*cr - Ui*ci, Ur*ci + Ui*cr];
            [Dr, Di] = [Dr*cr + Di*ci, -Dr*ci + Di*cr];
          } else if (ruleId === 4) {
            const dx = (cx + 0.5) / L - 0.5, dy = (cy + 0.5) / L - 0.5;
            const phi = -18.5 * (dx*dx + dy*dy) * sgn;
            const cr = Math.cos(phi), ci = Math.sin(phi);
            [Rr,Ri] = [Rr*cr-Ri*ci, Rr*ci+Ri*cr];
            [Lr,Li] = [Lr*cr-Li*ci, Lr*ci+Li*cr];
            [Ur,Ui] = [Ur*cr-Ui*ci, Ur*ci+Ui*cr];
            [Dr,Di] = [Dr*cr-Di*ci, Dr*ci+Di*cr];
          }
        };

        if (d < 0 && (ruleId === 3 || ruleId === 4)) applyField(-1);
        if (ruleId === 2 && d > 0) {
          const n2 = Rr*Rr+Ri*Ri+Lr*Lr+Li*Li+Ur*Ur+Ui*Ui+Dr*Dr+Di*Di;
          const cr = Math.cos(-kerrG*n2), ci = Math.sin(-kerrG*n2);
          [Rr,Ri] = [Rr*cr-Ri*ci, Rr*ci+Ri*cr];
          [Lr,Li] = [Lr*cr-Li*ci, Lr*ci+Li*cr];
          [Ur,Ui] = [Ur*cr-Ui*ci, Ur*ci+Ui*cr];
          [Dr,Di] = [Dr*cr-Di*ci, Dr*ci+Di*cr];
        }
        if (ruleId === 0) {
          const sr = Rr+Lr+Ur+Dr, si = Ri+Li+Ui+Di;
          const mr = aRe*sr - aIm*si, mi = aRe*si + aIm*sr;
          Rr = mr - Rr; Ri = mi - Ri; Lr = mr - Lr; Li = mi - Li;
          Ur = mr - Ur; Ui = mi - Ui; Dr = mr - Dr; Di = mi - Di;
        } else {
          const c2 = Math.cos(t2Base * dom), s2 = Math.sin(t2Base * dom);
          if (d > 0) {
            const xRr = c1*Rr - s1*Ur, xRi = c1*Ri - s1*Ui;
            const xUr = s1*Rr + c1*Ur, xUi = s1*Ri + c1*Ui;
            const xLr = c1*Lr + s1*Dr, xLi = c1*Li + s1*Di;
            const xDr = -s1*Lr + c1*Dr, xDi = -s1*Li + c1*Di;
            Rr = c2*xRr + s2*xLi; Ri = c2*xRi - s2*xLr;
            Lr = c2*xLr + s2*xRi; Li = c2*xLi - s2*xRr;
            Ur = c2*xUr - s2*xDi; Ui = c2*xUi + s2*xDr;
            Dr = c2*xDr - s2*xUi; Di = c2*xDi + s2*xUr;
          } else {
            const xRr = c2*Rr - s2*Li, xRi = c2*Ri + s2*Lr;
            const xLr = c2*Lr - s2*Ri, xLi = c2*Li + s2*Rr;
            const xUr = c2*Ur + s2*Di, xUi = c2*Ui - s2*Dr;
            const xDr = c2*Dr + s2*Ui, xDi = c2*Di - s2*Ur;
            Rr = c1*xRr + s1*xUr; Ri = c1*xRi + s1*xUi;
            Ur = -s1*xRr + c1*xUr; Ui = -s1*xRi + c1*xUi;
            Lr = c1*xLr - s1*xDr; Li = c1*xLi - s1*xDi;
            Dr = s1*xLr + c1*xDr; Di = s1*xLi + c1*xDi;
          }
        }
        if (d > 0 && (ruleId === 3 || ruleId === 4)) applyField(1);
        if (ruleId === 2 && d < 0) {
          const n2 = Rr*Rr+Ri*Ri+Lr*Lr+Li*Li+Ur*Ur+Ui*Ui+Dr*Dr+Di*Di;
          const cr = Math.cos(kerrG*n2), ci = Math.sin(kerrG*n2);
          [Rr,Ri] = [Rr*cr-Ri*ci, Rr*ci+Ri*cr];
          [Lr,Li] = [Lr*cr-Li*ci, Lr*ci+Li*cr];
          [Ur,Ui] = [Ur*cr-Ui*ci, Ur*ci+Ui*cr];
          [Dr,Di] = [Dr*cr-Di*ci, Dr*ci+Di*cr];
        }
        return [Rr,Ri,Lr,Li,Ur,Ui,Dr,Di];
      };

      // Two-pass CPU execution for O(1) coin evaluations
      if (dir > 0) {
        for (let i = 0; i < L*L; i++) {
          const idx = i * 4;
          const c = coinCell(A, B, idx, 1);
          nA[idx]=c[0]; nA[idx+1]=c[1]; nA[idx+2]=c[2]; nA[idx+3]=c[3];
          nB[idx]=c[4]; nB[idx+1]=c[5]; nB[idx+2]=c[6]; nB[idx+3]=c[7];
        }
        for (let y = 0; y < L; y++) {
          const ym = ((y - 1 + L) % L) * L, yp = ((y + 1) % L) * L, y0 = y * L;
          for (let x = 0; x < L; x++) {
            const idx = (y0 + x) * 4;
            if (W[idx] > 127) { A[idx]=A[idx+1]=A[idx+2]=A[idx+3]=B[idx]=B[idx+1]=B[idx+2]=B[idx+3]=0; continue; }
            const xm = (y0 + ((x - 1 + L) % L)) * 4;
            const xp = (y0 + ((x + 1) % L)) * 4;
            const yd = (ym + x) * 4;
            const yu = (yp + x) * 4;
            A[idx]   = W[xm] < 128 ? nA[xm]   : -nA[idx+2];
            A[idx+1] = W[xm] < 128 ? nA[xm+1] : -nA[idx+3];
            A[idx+2] = W[xp] < 128 ? nA[xp+2] : -nA[idx];
            A[idx+3] = W[xp] < 128 ? nA[xp+3] : -nA[idx+1];
            B[idx]   = W[yd] < 128 ? nB[yd]   : -nB[idx+2];
            B[idx+1] = W[yd] < 128 ? nB[yd+1] : -nB[idx+3];
            B[idx+2] = W[yu] < 128 ? nB[yu+2] : -nB[idx];
            B[idx+3] = W[yu] < 128 ? nB[yu+3] : -nB[idx+1];
          }
        }
      } else {
        for (let y = 0; y < L; y++) {
          const ym = ((y - 1 + L) % L) * L, yp = ((y + 1) % L) * L, y0 = y * L;
          for (let x = 0; x < L; x++) {
            const idx = (y0 + x) * 4;
            if (W[idx] > 127) { nA[idx]=nA[idx+1]=nA[idx+2]=nA[idx+3]=nB[idx]=nB[idx+1]=nB[idx+2]=nB[idx+3]=0; continue; }
            const xm = (y0 + ((x - 1 + L) % L)) * 4;
            const xp = (y0 + ((x + 1) % L)) * 4;
            const yd = (ym + x) * 4;
            const yu = (yp + x) * 4;
            nA[idx]   = W[xp] < 128 ? A[xp]   : -A[idx+2];
            nA[idx+1] = W[xp] < 128 ? A[xp+1] : -A[idx+3];
            nA[idx+2] = W[xm] < 128 ? A[xm+2] : -A[idx];
            nA[idx+3] = W[xm] < 128 ? A[xm+3] : -A[idx+1];
            nB[idx]   = W[yu] < 128 ? B[yu]   : -B[idx+2];
            nB[idx+1] = W[yu] < 128 ? B[yu+1] : -B[idx+3];
            nB[idx+2] = W[yd] < 128 ? B[yd+2] : -B[idx];
            nB[idx+3] = W[yd] < 128 ? B[yd+3] : -B[idx+1];
          }
        }
        [cpuDiracA, cpuDiracNextA] = [nA, A];
        [cpuDiracB, cpuDiracNextB] = [nB, B];
        const cA = cpuDiracA, cB = cpuDiracB;
        for (let i = 0; i < L*L; i++) {
          const idx = i * 4;
          const c = coinCell(cA, cB, idx, -1);
          cA[idx]=c[0]; cA[idx+1]=c[1]; cA[idx+2]=c[2]; cA[idx+3]=c[3];
          cB[idx]=c[4]; cB[idx+1]=c[5]; cB[idx+2]=c[6]; cB[idx+3]=c[7];
        }
      }
    }

    function injectDiracPacket(gx, gy) {
      const L = app.diracL;
      const rad = Math.max(4, Math.floor(L * 0.032));
      const sigma = rad * 0.42;
      const s2 = 2 * sigma * sigma;
      const w = rad * 2 + 1;
      const x0 = Math.max(0, Math.min(L - w, Math.round(gx) - rad));
      const y0 = Math.max(0, Math.min(L - w, Math.round(gy) - rad));
      const patchA = new Float32Array(w * w * 4);
      const patchB = new Float32Array(w * w * 4);

      if (hasFloatFBO) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, diracFbo[diracPing]);
        gl.readBuffer(gl.COLOR_ATTACHMENT0);
        gl.readPixels(x0, y0, w, w, gl.RGBA, gl.FLOAT, patchA);
        gl.readBuffer(gl.COLOR_ATTACHMENT1);
        gl.readPixels(x0, y0, w, w, gl.RGBA, gl.FLOAT, patchB);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        for (let dy = 0; dy < w; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const si = ((y0 + dy) * L + (x0 + dx)) * 4;
            const di = (dy * w + dx) * 4;
            for (let k = 0; k < 4; k++) { patchA[di+k] = cpuDiracA[si+k]; patchB[di+k] = cpuDiracB[si+k]; }
          }
        }
      }

      const ampScale = 1.0 / (L * 0.14);
      for (let dy = 0; dy < w; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const rx = dx - rad, ry = dy - rad;
          const wi = ((y0 + dy) * L + (x0 + dx)) * 4;
          if (diracWallCpu[wi] > 127) continue;
          const env = Math.exp(-(rx*rx + ry*ry) / s2) * ampScale;
          const di = (dy * w + dx) * 4;
          patchA[di]     += env * 0.55;
          patchA[di + 2] -= env * 0.55;
          patchB[di + 1] += env * 0.55;
          patchB[di + 3] -= env * 0.55;
        }
      }

      if (hasFloatFBO) {
        gl.bindTexture(gl.TEXTURE_2D, diracTexA[diracPing]);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, w, gl.RGBA, gl.FLOAT, patchA);
        gl.bindTexture(gl.TEXTURE_2D, diracTexB[diracPing]);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, w, gl.RGBA, gl.FLOAT, patchB);
      } else {
        for (let dy = 0; dy < w; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const si = ((y0 + dy) * L + (x0 + dx)) * 4;
            const di = (dy * w + dx) * 4;
            for (let k = 0; k < 4; k++) { cpuDiracA[si+k] = patchA[di+k]; cpuDiracB[si+k] = patchB[di+k]; }
          }
        }
      }
    }

    function paintDiracWallLine(x0, y0, x1, y1, val) {
      const L = app.diracL;
      const brush = Math.max(1, Math.floor(L / 90));
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let s = 0; s <= steps; s++) {
        const cx = Math.round(x0 + (x1 - x0) * (s / steps));
        const cy = Math.round(y0 + (y1 - y0) * (s / steps));
        for (let dy = -brush; dy <= brush; dy++) {
          for (let dx = -brush; dx <= brush; dx++) {
            if (dx*dx + dy*dy > brush*brush + 1) continue;
            const px = cx + dx, py = cy + dy;
            if (px < 0 || px >= L || py < 0 || py >= L) continue;
            diracWallCpu[(py * L + px) * 4] = val;
          }
        }
      }
      uploadWallTex();
    }

    function renderDirac() {
      const pal = getPalette();
      if (hasFloatFBO) {
        glCanvas.style.display = 'block';
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(2, Math.floor(glCanvas.clientWidth * dpr));
        const h = Math.max(2, Math.floor(glCanvas.clientHeight * dpr));
        if (glCanvas.width !== w || glCanvas.height !== h) {
          glCanvas.width = w; glCanvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.useProgram(progRender);
        gl.bindVertexArray(quadVao);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, diracTexA[diracPing]);
        gl.uniform1i(gl.getUniformLocation(progRender, 'uTexA'), 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, diracTexB[diracPing]);
        gl.uniform1i(gl.getUniformLocation(progRender, 'uTexB'), 1);

        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, diracWallTex);
        gl.uniform1i(gl.getUniformLocation(progRender, 'uWallTex'), 2);

        const lensId = app.diracLens === 'wavefield' ? 0 : (app.diracLens === 'contours' ? 1 : (app.diracLens === 'relief' ? 2 : 3));
        gl.uniform1i(gl.getUniformLocation(progRender, 'uLens'), lensId);
        gl.uniform1i(gl.getUniformLocation(progRender, 'uLightTheme'), pal.light ? 1 : 0);
        gl.uniform1f(gl.getUniformLocation(progRender, 'uGain'), app.diracGain * (app.diracL / 256));
        gl.uniform3fv(gl.getUniformLocation(progRender, 'uBg'), pal.bg);
        gl.uniform3fv(gl.getUniformLocation(progRender, 'uWallRgb'), pal.wallRgb);
        for (let i = 0; i < 5; i++) {
          const st = pal.stops[i];
          gl.uniform3f(gl.getUniformLocation(progRender, 'uStop' + i), st[0]/255, st[1]/255, st[2]/255);
        }
        gl.uniform2f(gl.getUniformLocation(progRender, 'uViewport'), w, h);
        gl.uniform1f(gl.getUniformLocation(progRender, 'uSize'), app.diracL);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Clear 2D overlay canvas
        resizeOverlay();
        ovCtx.clearRect(0, 0, ovCanvas.width, ovCanvas.height);
      } else {
        glCanvas.style.display = 'none';
        renderDiracCPU(pal);
      }
    }

    function renderDiracCPU(pal) {
      resizeOverlay();
      const cw = ovCanvas.width, ch = ovCanvas.height;
      ovCtx.fillStyle = pal.bgCss;
      ovCtx.fillRect(0, 0, cw, ch);
      const L = app.diracL;
      const side = Math.min(cw, ch);
      const ox = Math.floor((cw - side) * 0.5), oy = Math.floor((ch - side) * 0.5);

      const off = document.createElement('canvas');
      off.width = L; off.height = L;
      const octx = off.getContext('2d');
      const img = octx.createImageData(L, L);
      const d = img.data;
      const bgR = Math.round(pal.bg[0]*255), bgG = Math.round(pal.bg[1]*255), bgB = Math.round(pal.bg[2]*255);
      const gain = app.diracGain * (L / 256) * 7.5;
      for (let y = 0; y < L; y++) {
        const flipY = L - 1 - y;
        for (let x = 0; x < L; x++) {
          const si = (y * L + x) * 4;
          const di = (flipY * L + x) * 4;
          if (diracWallCpu[si] > 127) {
            d[di] = Math.round(pal.wallRgb[0]*255); d[di+1] = Math.round(pal.wallRgb[1]*255); d[di+2] = Math.round(pal.wallRgb[2]*255); d[di+3] = 255;
            continue;
          }
          const p = cpuDiracA[si]*cpuDiracA[si]+cpuDiracA[si+1]*cpuDiracA[si+1]+cpuDiracA[si+2]*cpuDiracA[si+2]+cpuDiracA[si+3]*cpuDiracA[si+3]
                  + cpuDiracB[si]*cpuDiracB[si]+cpuDiracB[si+1]*cpuDiracB[si+1]+cpuDiracB[si+2]*cpuDiracB[si+2]+cpuDiracB[si+3]*cpuDiracB[si+3];
          const v = Math.pow(Math.min(1, 1 - Math.exp(-Math.sqrt(p) * gain)), 0.78);
          const nr = cpuDiracA[si]+cpuDiracA[si+2]+cpuDiracB[si]+cpuDiracB[si+2];
          const ni = cpuDiracA[si+1]+cpuDiracA[si+3]+cpuDiracB[si+1]+cpuDiracB[si+3];
          const ph = Math.atan2(ni, nr) / (2 * Math.PI) + 0.5;
          const c = sampleStop(pal.stops, ph);
          d[di]   = Math.round(bgR + (c[0] - bgR) * v);
          d[di+1] = Math.round(bgG + (c[1] - bgG) * v);
          d[di+2] = Math.round(bgB + (c[2] - bgB) * v);
          d[di+3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ovCtx.imageSmoothingEnabled = false;
      ovCtx.drawImage(off, ox, oy, side, side);
    }

    // =========================================================================
    // 4. ENGINE B: 2D BIT-PACKED SYMPLECTIC CLIFFORD STABILIZER SHEET (up to 48×48)
    // =========================================================================

    const cliff = {
      L: 32,
      N: 1024,
      words: 32,
      X: null, // column-major Uint32Array(N * words)
      Z: null,
      entangled: null, // Uint8Array(N): 0 or 1 exact single-site S(rho_i)
      weight: null,    // Uint16Array(N): stabilizer support weight
      pauliType: null, // Uint8Array(N): 0=entangled, 1=Z, 2=X, 3=Y
      bondH: null,     // Float32Array(N): horizontal neighbor correlation
      bondV: null,     // Float32Array(N): vertical neighbor correlation
      entangledCount: 0,
      maxWeight: 1
    };

    // Fast 32-bit Hamming popcount
    function popcnt32(v) {
      v = v - ((v >>> 1) & 0x55555555);
      v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
      return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
    }

    function allocClifford(L) {
      cliff.L = L;
      cliff.N = L * L;
      cliff.words = Math.ceil(cliff.N / 32);
      cliff.X = new Uint32Array(cliff.N * cliff.words);
      cliff.Z = new Uint32Array(cliff.N * cliff.words);
      cliff.entangled = new Uint8Array(cliff.N);
      cliff.weight = new Uint16Array(cliff.N);
      cliff.pauliType = new Uint8Array(cliff.N);
      cliff.bondH = new Float32Array(cliff.N);
      cliff.bondV = new Float32Array(cliff.N);

      // Start in computational |0...0> product state (stabilizers = Z_i)
      for (let i = 0; i < cliff.N; i++) {
        cliff.Z[i * cliff.words + (i >>> 5)] = 1 << (i & 31);
      }

      // Seed vacuum-preserving Bell-pair gliders & fractal excitations
      const mid = L >> 1;
      const idx = (x, y) => ((y + L) % L) * L + ((x + L) % L);
      const seedBell = (x, y) => {
        const a = idx(x, y), b = idx(x + 1, y);
        cliffH(a); cliffCNOT(a, b);
      };
      if (app.cliffInit === 'gliders') {
        const off = Math.max(3, L >> 2);
        seedBell(mid - off, mid - 2);
        seedBell(mid + off - 1, mid + 1);
      } else if (app.cliffInit === 'center') {
        const a = idx(mid, mid), b = idx(mid + 1, mid), c = idx(mid, mid + 1);
        cliffH(a); cliffCNOT(a, b); cliffCZ(a, c);
      } else if (app.cliffInit === 'corners') {
        const d = Math.max(2, L >> 2);
        seedBell(d, d); seedBell(L - 2 - d, d); seedBell(d, L - 1 - d); seedBell(L - 2 - d, L - 1 - d);
      } else {
        for (let k = -2; k <= 2; k += 2) { seedBell(mid + k, mid); seedBell(mid, mid + k); }
      }

      app.stepCount = 0;
      app.reversed = false;
      analyzeClifford();
    }

    function cliffH(q) {
      const W = cliff.words, off = q * W, X = cliff.X, Z = cliff.Z;
      for (let w = 0; w < W; w++) {
        const tmp = X[off + w];
        X[off + w] = Z[off + w];
        Z[off + w] = tmp;
      }
    }

    function cliffS(q) {
      const W = cliff.words, off = q * W, X = cliff.X, Z = cliff.Z;
      for (let w = 0; w < W; w++) Z[off + w] ^= X[off + w];
    }

    function cliffCNOT(c, t) {
      const W = cliff.words, oc = c * W, ot = t * W, X = cliff.X, Z = cliff.Z;
      for (let w = 0; w < W; w++) {
        X[ot + w] ^= X[oc + w];
        Z[oc + w] ^= Z[ot + w];
      }
    }

    function cliffCZ(a, b) {
      const W = cliff.words, oa = a * W, ob = b * W, X = cliff.X, Z = cliff.Z;
      for (let w = 0; w < W; w++) {
        Z[oa + w] ^= X[ob + w];
        Z[ob + w] ^= X[oa + w];
      }
    }

    function cliffSWAP(a, b) {
      const W = cliff.words, oa = a * W, ob = b * W, X = cliff.X, Z = cliff.Z;
      for (let w = 0; w < W; w++) {
        let t = X[oa+w]; X[oa+w] = X[ob+w]; X[ob+w] = t;
        t = Z[oa+w]; Z[oa+w] = Z[ob+w]; Z[ob+w] = t;
      }
    }

    function cliffISWAP(a, b, inv) {
      if (!inv) {
        cliffS(a); cliffS(b); cliffCZ(a, b); cliffSWAP(a, b);
      } else {
        cliffSWAP(a, b); cliffCZ(a, b); cliffS(a); cliffS(b);
      }
    }

    function stepClifford(dir) {
      const L = cliff.L;
      const idx = (x, y) => ((y + L) % L) * L + ((x + L) % L);

      if (app.cliffRule === 'gliders') {
        // 2D Margolus Quantum Billiard / Glider QCA (vacuum |0...0> is strictly invariant!)
        const blockPass = (ox, oy, inv) => {
          for (let y = oy; y < L; y += 2) {
            for (let x = ox; x < L; x += 2) {
              const a = idx(x, y), b = idx(x + 1, y), d = idx(x, y + 1), e = idx(x + 1, y + 1);
              if (!inv) {
                cliffCZ(a, b); cliffCZ(d, e);
                cliffCNOT(a, d); cliffCNOT(e, b);
                cliffSWAP(a, e); cliffSWAP(b, d);
              } else {
                cliffSWAP(b, d); cliffSWAP(a, e);
                cliffCNOT(e, b); cliffCNOT(a, d);
                cliffCZ(d, e); cliffCZ(a, b);
              }
            }
          }
        };
        if (dir > 0) { blockPass(0, 0, false); blockPass(1, 1, false); }
        else { blockPass(1, 1, true); blockPass(0, 0, true); }
      } else if (app.cliffRule === 'sierpinski') {
        // Vacuum-preserving 2D Sierpinski CNOT-S Fractal QCA (blooms & breathes without flooding!)
        const applySub = (pass) => {
          if (pass === 0) {
            for (let y = 0; y < L; y++) for (let x = 0; x < L; x += 2) cliffCNOT(idx(x, y), idx(x + 1, y));
          } else if (pass === 1) {
            for (let y = 0; y < L; y++) for (let x = 1; x < L; x += 2) cliffCNOT(idx(x, y), idx(x + 1, y));
          } else if (pass === 2) {
            for (let x = 0; x < L; x++) for (let y = 0; y < L; y += 2) cliffCNOT(idx(x, y), idx(x, y + 1));
          } else if (pass === 3) {
            for (let x = 0; x < L; x++) for (let y = 1; y < L; y += 2) cliffCNOT(idx(x, y), idx(x, y + 1));
          } else {
            for (let i = 0; i < cliff.N; i++) cliffS(i);
          }
        };
        if (dir > 0) {
          for (let p = 0; p < 5; p++) applySub(p);
        } else {
          for (let p = 4; p >= 0; p--) applySub(p);
        }
      } else if (app.cliffRule === 'cluster') {
        const applyAllCZ = () => {
          for (let y = 0; y < L; y++) {
            for (let x = 0; x < L; x++) {
              const a = idx(x, y);
              if (x + 1 < L || (L % 2 === 0)) cliffCZ(a, idx(x + 1, y));
              if (y + 1 < L || (L % 2 === 0)) cliffCZ(a, idx(x, y + 1));
            }
          }
        };
        if (dir > 0) {
          applyAllCZ();
          for (let i = 0; i < cliff.N; i++) cliffH(i);
        } else {
          for (let i = 0; i < cliff.N; i++) cliffH(i);
          applyAllCZ();
        }
      } else {
        const applyLayer = (layer, inv) => {
          if (layer === 0) {
            for (let y = 0; y < L; y++) for (let x = 0; x < L; x += 2) cliffISWAP(idx(x, y), idx(x + 1, y), inv);
          } else if (layer === 1) {
            for (let y = 0; y < L; y++) for (let x = 1; x < L; x += 2) cliffISWAP(idx(x, y), idx(x + 1, y), inv);
          } else if (layer === 2) {
            for (let x = 0; x < L; x++) for (let y = 0; y < L; y += 2) cliffISWAP(idx(x, y), idx(x, y + 1), inv);
          } else if (layer === 3) {
            for (let x = 0; x < L; x++) for (let y = 1; y < L; y += 2) cliffISWAP(idx(x, y), idx(x, y + 1), inv);
          } else {
            for (let i = 0; i < cliff.N; i++) cliffH(i);
          }
        };
        if (dir > 0) {
          for (let l = 0; l < 5; l++) applyLayer(l, false);
        } else {
          for (let l = 4; l >= 0; l--) applyLayer(l, true);
        }
      }

      analyzeClifford();
    }

    function analyzeClifford() {
      const N = cliff.N, W = cliff.words, L = cliff.L;
      const X = cliff.X, Z = cliff.Z;
      let entCnt = 0, maxW = 1;

      for (let i = 0; i < N; i++) {
        const off = i * W;
        let hasX = 0, hasZ = 0, hasDiff = 0, wt = 0;
        for (let w = 0; w < W; w++) {
          const xw = X[off + w], zw = Z[off + w];
          hasX |= xw;
          hasZ |= zw;
          hasDiff |= (xw ^ zw);
          wt += popcnt32(xw | zw);
        }
        const isEnt = (hasX !== 0 && hasZ !== 0 && hasDiff !== 0) ? 1 : 0;
        cliff.entangled[i] = isEnt;
        cliff.weight[i] = wt;
        if (wt > maxW) maxW = wt;
        if (isEnt) {
          entCnt++;
          cliff.pauliType[i] = 0;
        } else if (hasX === 0) {
          cliff.pauliType[i] = 1; // pure Z
        } else if (hasZ === 0) {
          cliff.pauliType[i] = 2; // pure X
        } else {
          cliff.pauliType[i] = 3; // pure Y
        }
      }

      // Compute nearest-neighbor stabilizer overlap for bond rendering (fast O(N*W))
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          const i = y * L + x;
          const oi = i * W;
          if (x + 1 < L) {
            const j = i + 1, oj = j * W;
            let sh = 0;
            for (let w = 0; w < W; w++) sh += popcnt32((X[oi+w] | Z[oi+w]) & (X[oj+w] | Z[oj+w]));
            cliff.bondH[i] = sh / Math.max(1, maxW);
          } else cliff.bondH[i] = 0;
          if (y + 1 < L) {
            const j = i + L, oj = j * W;
            let sh = 0;
            for (let w = 0; w < W; w++) sh += popcnt32((X[oi+w] | Z[oi+w]) & (X[oj+w] | Z[oj+w]));
            cliff.bondV[i] = sh / Math.max(1, maxW);
          } else cliff.bondV[i] = 0;
        }
      }

      cliff.entangledCount = entCnt;
      cliff.maxWeight = maxW;
    }

    function renderClifford() {
      glCanvas.style.display = 'none';
      resizeOverlay();
      const pal = getPalette();
      const cw = ovCanvas.width, ch = ovCanvas.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ovCtx.fillStyle = pal.bgCss;
      ovCtx.fillRect(0, 0, cw, ch);

      const L = cliff.L;
      const logMax = Math.log2(Math.max(2, cliff.maxWeight));
      const mode = app.cliffLens;

      // --- VIEW 3: 2.5D Isometric Entanglement Horizon ---
      if (mode === 'horizon') {
        const spanW = Math.min(cw * 0.84, ch * 1.48);
        const halfW = spanW * 0.5;
        const stepX = halfW / L;
        const stepY = stepX * 0.52;
        const maxH = Math.min(ch * 0.28, 120 * dpr);
        const cx0 = cw * 0.5;
        const cy0 = ch * 0.54 - (L * stepY) * 0.62 + maxH * 0.35;

        // Subtle isometric base diamond outline
        ovCtx.strokeStyle = pal.gridLine;
        ovCtx.lineWidth = Math.max(1, dpr);
        ovCtx.beginPath();
        ovCtx.moveTo(cx0, cy0);
        ovCtx.lineTo(cx0 + L * stepX, cy0 + L * stepY);
        ovCtx.lineTo(cx0, cy0 + 2 * L * stepY);
        ovCtx.lineTo(cx0 - L * stepX, cy0 + L * stepY);
        ovCtx.closePath();
        ovCtx.stroke();

        // Painter's algorithm back-to-front (increasing x + y)
        const tw = stepX * 0.88, th = stepY * 0.88;
        for (let s = 0; s <= 2 * (L - 1); s++) {
          const xStart = Math.max(0, s - (L - 1));
          const xEnd = Math.min(L - 1, s);
          for (let x = xStart; x <= xEnd; x++) {
            const y = s - x;
            const i = y * L + x;
            const isEnt = cliff.entangled[i] === 1;
            const wtNorm = Math.min(1, Math.log2(Math.max(1, cliff.weight[i])) / logMax);
            const px = cx0 + (x - y) * stepX;
            const py = cy0 + (x + y + 1) * stepY;

            if (!isEnt && cliff.weight[i] <= 1) {
              // Quiet vacuum tile
              ovCtx.fillStyle = pal.light ? 'rgba(100,116,139,0.06)' : 'rgba(148,163,184,0.06)';
              ovCtx.beginPath();
              ovCtx.moveTo(px, py - th);
              ovCtx.lineTo(px + tw, py);
              ovCtx.lineTo(px, py + th);
              ovCtx.lineTo(px - tw, py);
              ovCtx.closePath();
              ovCtx.fill();
              continue;
            }

            const h = (isEnt ? 0.18 + 0.82 * wtNorm : 0.08) * maxH;
            const col = sampleStop(pal.stops, isEnt ? 0.15 + wtNorm * 0.68 : 0.05);
            const r = col[0], g = col[1], b = col[2];

            // Left shaded face
            ovCtx.fillStyle = `rgba(${Math.round(r*0.62)},${Math.round(g*0.62)},${Math.round(b*0.62)},0.88)`;
            ovCtx.beginPath();
            ovCtx.moveTo(px - tw, py - h);
            ovCtx.lineTo(px, py + th - h);
            ovCtx.lineTo(px, py + th);
            ovCtx.lineTo(px - tw, py);
            ovCtx.closePath();
            ovCtx.fill();

            // Right shaded face
            ovCtx.fillStyle = `rgba(${Math.round(r*0.80)},${Math.round(g*0.80)},${Math.round(b*0.80)},0.90)`;
            ovCtx.beginPath();
            ovCtx.moveTo(px + tw, py - h);
            ovCtx.lineTo(px, py + th - h);
            ovCtx.lineTo(px, py + th);
            ovCtx.lineTo(px + tw, py);
            ovCtx.closePath();
            ovCtx.fill();

            // Luminous top diamond cap + specular rim highlight
            const capBright = pal.light ? 1.08 : 1.32;
            ovCtx.fillStyle = `rgb(${Math.min(255,Math.round(r*capBright))},${Math.min(255,Math.round(g*capBright))},${Math.min(255,Math.round(b*capBright))})`;
            ovCtx.beginPath();
            ovCtx.moveTo(px, py - th - h);
            ovCtx.lineTo(px + tw, py - h);
            ovCtx.lineTo(px, py + th - h);
            ovCtx.lineTo(px - tw, py - h);
            ovCtx.closePath();
            ovCtx.fill();

            ovCtx.strokeStyle = pal.light ? 'rgba(255,255,255,0.55)' : `rgba(${Math.min(255, r+90)},${Math.min(255, g+90)},${Math.min(255, b+90)},0.65)`;
            ovCtx.lineWidth = Math.max(0.7, 0.9 * dpr);
            ovCtx.stroke();

            // Subtle luminous vertical energy beam rising off high-weight entanglement hubs
            if (isEnt && wtNorm > 0.35) {
              const beamH = (12 + 32 * wtNorm) * dpr;
              const bGrad = ovCtx.createLinearGradient(px, py - h, px, py - h - beamH);
              bGrad.addColorStop(0, `rgba(${r},${g},${b},${(pal.light ? 0.22 : 0.42) * wtNorm})`);
              bGrad.addColorStop(1, `rgba(${r},${g},${b},0)`);
              ovCtx.fillStyle = bGrad;
              ovCtx.fillRect(px - tw * 0.32, py - h - beamH, tw * 0.64, beamH);
            }
          }
        }
        return;
      }

      // Planar square layout for Web, Halos & Pauli Glyphs
      const pad = Math.round(22 * dpr);
      const side = Math.min(cw, ch) - pad * 2;
      const ox = Math.floor((cw - side) * 0.5);
      const oy = Math.floor((ch - side) * 0.5);
      const cell = side / L;
      const nowSec = performance.now() * 0.001;

      ovCtx.strokeStyle = pal.gridLine;
      ovCtx.lineWidth = Math.max(1, dpr);
      ovCtx.strokeRect(ox - 1, oy - 1, side + 2, side + 2);

      // --- VIEW 2: Stabilizer Halos (Additive Interference Ripples + Luminous Curved Filaments) ---
      if (mode === 'halos') {
        const c0 = pal.stops[0], c3 = pal.stops[3];
        ovCtx.save();
        if (!pal.light) ovCtx.globalCompositeOperation = 'lighter';
        ovCtx.lineCap = 'round';
        // Luminous curved quadratic arcs + traveling phase sparks between entangled neighbors
        for (let y = 0; y < L; y++) {
          const cy = oy + (y + 0.5) * cell;
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const cx = ox + (x + 0.5) * cell;
            if (x + 1 < L && cliff.entangled[i] && cliff.entangled[i + 1]) {
              const b = Math.min(1, cliff.bondH[i] * 2.2);
              if (b > 0.05) {
                const ctrlY = cy - cell * 0.24 * ((x + y) % 2 ? 1 : -1);
                ovCtx.strokeStyle = `rgba(${c0[0]},${c0[1]},${c0[2]},${(0.14 + 0.48 * b).toFixed(3)})`;
                ovCtx.lineWidth = Math.max(1.0, cell * 0.09 * b);
                ovCtx.beginPath();
                ovCtx.moveTo(cx, cy);
                ovCtx.quadraticCurveTo(cx + cell * 0.5, ctrlY, cx + cell, cy);
                ovCtx.stroke();
              }
            }
            if (y + 1 < L && cliff.entangled[i] && cliff.entangled[i + L]) {
              const b = Math.min(1, cliff.bondV[i] * 2.2);
              if (b > 0.05) {
                const ctrlX = cx + cell * 0.24 * ((x + y) % 2 ? 1 : -1);
                ovCtx.strokeStyle = `rgba(${c3[0]},${c3[1]},${c3[2]},${(0.14 + 0.48 * b).toFixed(3)})`;
                ovCtx.lineWidth = Math.max(1.0, cell * 0.09 * b);
                ovCtx.beginPath();
                ovCtx.moveTo(cx, cy);
                ovCtx.quadraticCurveTo(ctrlX, cy + cell * 0.5, cx, cy + cell);
                ovCtx.stroke();
              }
            }
          }
        }
        // Concentric stabilizer weight rings with subtle breathing wave shimmer
        for (let y = 0; y < L; y++) {
          const cy = oy + (y + 0.5) * cell;
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const cx = ox + (x + 0.5) * cell;
            const isEnt = cliff.entangled[i] === 1;
            const wtNorm = Math.min(1, Math.log2(Math.max(1, cliff.weight[i])) / logMax);
            if (!isEnt && cliff.weight[i] <= 1) {
              ovCtx.fillStyle = pal.gridLine;
              ovCtx.beginPath();
              ovCtx.arc(cx, cy, Math.max(0.9, cell * 0.06), 0, Math.PI * 2);
              ovCtx.fill();
              continue;
            }
            const col = sampleStop(pal.stops, 0.14 + wtNorm * 0.70);
            const pulse = 1 + 0.06 * Math.sin(nowSec * 3.2 + (x + y) * 0.65);
            const rings = isEnt ? (cell >= 14 ? 3 : 2) : 1;
            const maxR = cell * (0.26 + 0.28 * wtNorm) * pulse;
            if (isEnt && !pal.light) {
              const g = ovCtx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 1.45);
              g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${(0.32 * wtNorm).toFixed(3)})`);
              g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
              ovCtx.fillStyle = g;
              ovCtx.beginPath(); ovCtx.arc(cx, cy, maxR * 1.45, 0, Math.PI * 2); ovCtx.fill();
            }
            for (let k = 1; k <= rings; k++) {
              const rr = maxR * (k / rings);
              ovCtx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.28 + 0.62 * (1 - (k - 1) / rings) * (0.4 + 0.6 * wtNorm)).toFixed(3)})`;
              ovCtx.lineWidth = Math.max(0.9, (1.5 - 0.25 * k) * dpr);
              ovCtx.beginPath();
              ovCtx.arc(cx, cy, rr, 0, Math.PI * 2);
              ovCtx.stroke();
            }
            if (isEnt) {
              ovCtx.fillStyle = pal.light ? `rgb(${col[0]},${col[1]},${col[2]})` : '#ffffff';
              ovCtx.beginPath();
              ovCtx.arc(cx, cy, Math.max(1.4, cell * 0.11), 0, Math.PI * 2);
              ovCtx.fill();
            }
          }
        }
        ovCtx.restore();
      } else if (mode === 'pauli') {
        // --- VIEW 4: Symplectic Pauli Glyphs (Luminous Z=|, X=—, Y=×, Entangled=Orbital Ring) ---
        const cZ = pal.stops[0], cX = pal.stops[1], cY = pal.stops[2], cE = pal.stops[3];
        ovCtx.save();
        if (!pal.light) ovCtx.globalCompositeOperation = 'lighter';
        ovCtx.lineCap = 'round';
        for (let y = 0; y < L; y++) {
          const cy = oy + (y + 0.5) * cell;
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const cx = ox + (x + 0.5) * cell;
            const pt = cliff.pauliType[i];
            const wtNorm = Math.min(1, Math.log2(Math.max(1, cliff.weight[i])) / logMax);
            const r = cell * 0.31;
            if (pt === 0) {
              const col = sampleStop(pal.stops, 0.45 + wtNorm * 0.42);
              if (!pal.light) {
                const g = ovCtx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.8);
                g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${(0.32 + 0.3 * wtNorm).toFixed(3)})`);
                g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
                ovCtx.fillStyle = g;
                ovCtx.beginPath(); ovCtx.arc(cx, cy, r * 1.8, 0, Math.PI * 2); ovCtx.fill();
              }
              ovCtx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.58 + 0.42 * wtNorm).toFixed(3)})`;
              ovCtx.lineWidth = Math.max(1.2, cell * 0.12);
              ovCtx.beginPath(); ovCtx.arc(cx, cy, r, 0, Math.PI * 2); ovCtx.stroke();
              ovCtx.fillStyle = pal.light ? `rgba(${cE[0]},${cE[1]},${cE[2]},0.92)` : '#ffffff';
              ovCtx.beginPath(); ovCtx.arc(cx, cy, Math.max(1.3, r * 0.38), 0, Math.PI * 2); ovCtx.fill();
            } else if (pt === 1) {
              ovCtx.strokeStyle = `rgba(${cZ[0]},${cZ[1]},${cZ[2]},0.26)`;
              ovCtx.lineWidth = Math.max(1, cell * 0.09);
              ovCtx.beginPath(); ovCtx.moveTo(cx, cy - r * 0.72); ovCtx.lineTo(cx, cy + r * 0.72); ovCtx.stroke();
            } else if (pt === 2) {
              ovCtx.strokeStyle = `rgba(${cX[0]},${cX[1]},${cX[2]},0.90)`;
              ovCtx.lineWidth = Math.max(1.2, cell * 0.12);
              ovCtx.beginPath(); ovCtx.moveTo(cx - r, cy); ovCtx.lineTo(cx + r, cy); ovCtx.stroke();
            } else {
              ovCtx.strokeStyle = `rgba(${cY[0]},${cY[1]},${cY[2]},0.94)`;
              ovCtx.lineWidth = Math.max(1.2, cell * 0.11);
              ovCtx.beginPath();
              ovCtx.moveTo(cx - r * 0.75, cy - r * 0.75); ovCtx.lineTo(cx + r * 0.75, cy + r * 0.75);
              ovCtx.moveTo(cx + r * 0.75, cy - r * 0.75); ovCtx.lineTo(cx - r * 0.75, cy + r * 0.75);
              ovCtx.stroke();
            }
          }
        }
        ovCtx.restore();
      } else {
        // --- VIEW 1: Luminous Entanglement Web (Additive Energy Conduits + Traveling Sparks + Hub Halos) ---
        const c0 = pal.stops[0], c3 = pal.stops[3];
        ovCtx.save();
        if (!pal.light) ovCtx.globalCompositeOperation = 'lighter';
        ovCtx.lineCap = 'round';
        for (let y = 0; y < L; y++) {
          const cy = oy + (y + 0.5) * cell;
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const cx = ox + (x + 0.5) * cell;
            if (x + 1 < L && cliff.entangled[i] && cliff.entangled[i + 1]) {
              const b = Math.min(1, cliff.bondH[i] * 2.2);
              if (b > 0.04) {
                if (!pal.light) {
                  ovCtx.strokeStyle = `rgba(${c0[0]},${c0[1]},${c0[2]},${(0.18 * b).toFixed(3)})`;
                  ovCtx.lineWidth = Math.max(2, cell * 0.34 * b);
                  ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(cx + cell, cy); ovCtx.stroke();
                }
                ovCtx.strokeStyle = `rgba(${c0[0]},${c0[1]},${c0[2]},${(0.18 + 0.68 * b).toFixed(3)})`;
                ovCtx.lineWidth = Math.max(1.1, cell * 0.14 * b);
                ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(cx + cell, cy); ovCtx.stroke();
                if (cell >= 12 && b > 0.35) {
                  const u = (nowSec * 1.15 + (x * 0.31 + y * 0.17)) % 1;
                  ovCtx.fillStyle = pal.light ? `rgba(${c0[0]},${c0[1]},${c0[2]},0.9)` : '#ffffff';
                  ovCtx.beginPath(); ovCtx.arc(cx + cell * u, cy, Math.max(1.1, cell * 0.075), 0, Math.PI * 2); ovCtx.fill();
                }
              }
            }
            if (y + 1 < L && cliff.entangled[i] && cliff.entangled[i + L]) {
              const b = Math.min(1, cliff.bondV[i] * 2.2);
              if (b > 0.04) {
                if (!pal.light) {
                  ovCtx.strokeStyle = `rgba(${c3[0]},${c3[1]},${c3[2]},${(0.18 * b).toFixed(3)})`;
                  ovCtx.lineWidth = Math.max(2, cell * 0.34 * b);
                  ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(cx, cy + cell); ovCtx.stroke();
                }
                ovCtx.strokeStyle = `rgba(${c3[0]},${c3[1]},${c3[2]},${(0.18 + 0.68 * b).toFixed(3)})`;
                ovCtx.lineWidth = Math.max(1.1, cell * 0.14 * b);
                ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(cx, cy + cell); ovCtx.stroke();
                if (cell >= 12 && b > 0.35) {
                  const u = (nowSec * 1.15 + (x * 0.19 + y * 0.37)) % 1;
                  ovCtx.fillStyle = pal.light ? `rgba(${c3[0]},${c3[1]},${c3[2]},0.9)` : '#ffffff';
                  ovCtx.beginPath(); ovCtx.arc(cx, cy + cell * u, Math.max(1.1, cell * 0.075), 0, Math.PI * 2); ovCtx.fill();
                }
              }
            }
          }
        }
        ovCtx.restore();

        const gap = Math.max(1, cell * 0.12);
        const rad = Math.max(1.5, cell * 0.24);
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const isEnt = cliff.entangled[i] === 1;
            const wtNorm = Math.min(1, Math.log2(Math.max(1, cliff.weight[i])) / logMax);
            const rx = ox + x * cell + gap * 0.5;
            const ry = oy + y * cell + gap * 0.5;
            const rw = Math.max(1.5, cell - gap);
            const cx = ox + (x + 0.5) * cell;
            const cy = oy + (y + 0.5) * cell;
            let fill;
            if (isEnt) {
              const col = sampleStop(pal.stops, 0.18 + wtNorm * 0.65);
              if (!pal.light && wtNorm > 0.28) {
                ovCtx.save();
                ovCtx.globalCompositeOperation = 'lighter';
                const g = ovCtx.createRadialGradient(cx, cy, 0, cx, cy, cell * 0.95);
                g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${(0.30 * wtNorm).toFixed(3)})`);
                g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
                ovCtx.fillStyle = g;
                ovCtx.beginPath(); ovCtx.arc(cx, cy, cell * 0.95, 0, Math.PI * 2); ovCtx.fill();
                ovCtx.restore();
              }
              fill = `rgba(${col[0]},${col[1]},${col[2]},${(0.62 + 0.38 * wtNorm).toFixed(3)})`;
            } else {
              const pt = cliff.pauliType[i];
              if (pt === 1) fill = pal.light ? 'rgba(100,116,139,0.11)' : 'rgba(148,163,184,0.10)';
              else { const col = pt === 2 ? pal.stops[0] : pal.stops[2]; fill = `rgba(${col[0]},${col[1]},${col[2]},0.32)`; }
            }
            ovCtx.fillStyle = fill;
            if (cell >= 10) {
              ovCtx.beginPath(); ovCtx.roundRect(rx, ry, rw, rw, rad); ovCtx.fill();
              if (isEnt && cell >= 12) {
                ovCtx.fillStyle = pal.light ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.90)';
                ovCtx.beginPath(); ovCtx.arc(cx, cy, Math.max(1.3, cell * 0.12), 0, Math.PI * 2); ovCtx.fill();
              }
            } else {
              ovCtx.fillRect(rx, ry, rw, rw);
            }
          }
        }
      }

      if (app.hoverX >= 0 && app.hoverX < L && app.hoverY >= 0 && app.hoverY < L) {
        ovCtx.strokeStyle = pal.fg;
        ovCtx.lineWidth = Math.max(1.5, 1.5 * dpr);
        ovCtx.strokeRect(ox + app.hoverX * cell, oy + app.hoverY * cell, cell, cell);
      }
    }

    // =========================================================================
    // 5. ENGINE C: EXACT 2^N 2D BLOCH PLAQUETTE LATTICE (up to 4×4 = 16 qubits)
    // =========================================================================

    const exact = {
      W: 4, H: 4, N: 16, dim: 65536,
      re: null, im: null,
      initRe: null, initIm: null,
      undoStack: [],
      bloch: [],     // [{x,y,z,r,S}]
      edges: [],     // [{a,b,mi,conc}]
      meanS: 0,
      maxMI: 0,
      fidelity: 1.0,
      wasMeasured: false
    };

    function parseExactShape(str) {
      const [w, h] = str.split('x').map(Number);
      return { W: w, H: h, N: w * h };
    }

    function h2(p) {
      if (p <= 1e-12 || p >= 1 - 1e-12) return 0;
      return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
    }

    function allocExact(shapeStr) {
      const { W, H, N } = parseExactShape(shapeStr);
      exact.W = W; exact.H = H; exact.N = N; exact.dim = 1 << N;
      exact.re = new Float32Array(exact.dim);
      exact.im = new Float32Array(exact.dim);
      exact.initRe = new Float32Array(exact.dim);
      exact.initIm = new Float32Array(exact.dim);
      exact.undoStack = [];
      exact.wasMeasured = false;

      // Build neighbor + diagonal edge list (open boundaries for exact 2D bipartition)
      exact.edges = [];
      const qid = (x, y) => y * W + x;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (x + 1 < W) exact.edges.push({ a: qid(x, y), b: qid(x + 1, y), diag: false, mi: 0, conc: 0 });
          if (y + 1 < H) exact.edges.push({ a: qid(x, y), b: qid(x, y + 1), diag: false, mi: 0, conc: 0 });
          if (x + 1 < W && y + 1 < H) {
            exact.edges.push({ a: qid(x, y), b: qid(x + 1, y + 1), diag: true, mi: 0, conc: 0 });
            exact.edges.push({ a: qid(x + 1, y), b: qid(x, y + 1), diag: true, mi: 0, conc: 0 });
          }
        }
      }

      // Initialize statevector
      exact.re.fill(0); exact.im.fill(0);
      const mode = app.exactInit;
      if (mode === 'neel') {
        // Neel checkerboard |0101...> — sits directly on the Rydberg PXP Quantum Many-Body Scar & DTC trajectory!
        let mask = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2 === 0) mask |= (1 << qid(x, y));
        exact.re[mask] = 1.0;
      } else if (mode === 'center') {
        const cx = W >> 1, cy = H >> 1;
        let mask = 1 << qid(cx, cy);
        if (W >= 4 && H >= 4) mask |= (1 << qid(cx - 1, cy - 1));
        exact.re[mask] = 1.0;
      } else if (mode === 'bell') {
        exact.re[0] = 1.0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x + 1 < W; x += 2) {
            applyExactH(qid(x, y));
            applyExactCNOT(qid(x, y), qid(x + 1, y));
          }
        }
      } else {
        let mask = 0;
        for (let k = 0; k < Math.min(W, H); k++) mask |= (1 << qid(k, k));
        exact.re[mask] = 1.0;
      }

      // Precompute 4-neighbor bitmasks for Rydberg PXP blockade
      exact.nbrMask = new Int32Array(N);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let m = 0;
        if (x > 0) m |= 1 << qid(x - 1, y);
        if (x + 1 < W) m |= 1 << qid(x + 1, y);
        if (y > 0) m |= 1 << qid(x, y - 1);
        if (y + 1 < H) m |= 1 << qid(x, y + 1);
        exact.nbrMask[qid(x, y)] = m;
      }

      exact.initRe.set(exact.re);
      exact.initIm.set(exact.im);
      app.stepCount = 0;
      app.reversed = false;
      analyzeExact();
      syncUndoVisibility();
    }

    function applyExactH(q) {
      const bit = 1 << q, step = bit << 1, dim = exact.dim, re = exact.re, im = exact.im;
      const inv = Math.SQRT1_2;
      for (let i = 0; i < dim; i += step) {
        for (let j = i; j < i + bit; j++) {
          const k = j + bit;
          const ar = re[j], ai = im[j], br = re[k], bi = im[k];
          re[j] = (ar + br) * inv; im[j] = (ai + bi) * inv;
          re[k] = (ar - br) * inv; im[k] = (ai - bi) * inv;
        }
      }
    }

    function applyExactRx(q, theta) {
      const bit = 1 << q, step = bit << 1, dim = exact.dim, re = exact.re, im = exact.im;
      const c = Math.cos(theta * 0.5), s = Math.sin(theta * 0.5);
      for (let i = 0; i < dim; i += step) {
        for (let j = i; j < i + bit; j++) {
          const k = j + bit;
          const ar = re[j], ai = im[j], br = re[k], bi = im[k];
          re[j] = c * ar + s * bi; im[j] = c * ai - s * br;
          re[k] = c * br + s * ai; im[k] = c * bi - s * ar;
        }
      }
    }

    function applyExactRz(q, phi) {
      const bit = 1 << q, dim = exact.dim, re = exact.re, im = exact.im;
      const cp = Math.cos(phi * 0.5), sp = Math.sin(phi * 0.5);
      for (let i = 0; i < dim; i++) {
        const r = re[i], m = im[i];
        if (i & bit) { re[i] = r * cp - m * sp; im[i] = m * cp + r * sp; }
        else { re[i] = r * cp + m * sp; im[i] = m * cp - r * sp; }
      }
    }

    function applyExactPXP(q, theta) {
      // Rydberg blockade: rotate qubit q by Rx(theta) iff ALL lattice neighbors are in |0>
      const bit = 1 << q, step = bit << 1, nm = exact.nbrMask[q], dim = exact.dim, re = exact.re, im = exact.im;
      const c = Math.cos(theta * 0.5), s = Math.sin(theta * 0.5);
      for (let i = 0; i < dim; i += step) {
        for (let j = i; j < i + bit; j++) {
          if ((j & nm) !== 0) continue;
          const k = j + bit;
          const ar = re[j], ai = im[j], br = re[k], bi = im[k];
          re[j] = c * ar + s * bi; im[j] = c * ai - s * br;
          re[k] = c * br + s * ai; im[k] = c * bi - s * ar;
        }
      }
    }

    function applyExactCNOT(c, t) {
      const cb = 1 << c, tb = 1 << t, dim = exact.dim, re = exact.re, im = exact.im;
      for (let i = 0; i < dim; i++) {
        if ((i & cb) && !(i & tb)) {
          const j = i | tb;
          let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
          tmp = im[i]; im[i] = im[j]; im[j] = tmp;
        }
      }
    }

    function applyExactCtrlH(c, t) {
      const cb = 1 << c, tb = 1 << t, dim = exact.dim, re = exact.re, im = exact.im;
      const inv = Math.SQRT1_2;
      for (let i = 0; i < dim; i++) {
        if ((i & cb) && !(i & tb)) {
          const j = i | tb;
          const ar = re[i], ai = im[i], br = re[j], bi = im[j];
          re[i] = (ar + br) * inv; im[i] = (ai + bi) * inv;
          re[j] = (ar - br) * inv; im[j] = (ai - bi) * inv;
        }
      }
    }

    function applyExactZZ(a, b, phi) {
      const ab = 1 << a, bb = 1 << b, dim = exact.dim, re = exact.re, im = exact.im;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      for (let i = 0; i < dim; i++) {
        const same = (((i & ab) !== 0) === ((i & bb) !== 0));
        const r = re[i], m = im[i];
        if (same) {
          re[i] = r * cp + m * sp; im[i] = m * cp - r * sp;
        } else {
          re[i] = r * cp - m * sp; im[i] = m * cp + r * sp;
        }
      }
    }

    function applyExactSqrtISWAP_CZ(a, b, dir) {
      const ab = 1 << a, bb = 1 << b, dim = exact.dim, re = exact.re, im = exact.im;
      const c = Math.SQRT1_2, s = Math.SQRT1_2 * dir;
      if (dir > 0) {
        for (let i = 0; i < dim; i++) {
          if ((i & ab) && (i & bb)) { re[i] = -re[i]; im[i] = -im[i]; }
        }
      }
      for (let i = 0; i < dim; i++) {
        if ((i & ab) && !(i & bb)) {
          const j = (i ^ ab) | bb;
          const ar = re[i], ai = im[i], br = re[j], bi = im[j];
          re[i] = c * ar - s * bi; im[i] = c * ai + s * br;
          re[j] = c * br - s * ai; im[j] = c * bi + s * ar;
        }
      }
      if (dir < 0) {
        for (let i = 0; i < dim; i++) {
          if ((i & ab) && (i & bb)) { re[i] = -re[i]; im[i] = -im[i]; }
        }
      }
    }

    function stepExact(dir) {
      const W = exact.W, H = exact.H;
      const qid = (x, y) => y * W + x;
      const theta = 0.35 + app.diracTheta * 1.25;

      const layers = [
        () => { for (let y = 0; y < H; y++) for (let x = 0; x + 1 < W; x += 2) edgeGate(qid(x,y), qid(x+1,y)); },
        () => { for (let y = 0; y < H; y++) for (let x = 1; x + 1 < W; x += 2) edgeGate(qid(x,y), qid(x+1,y)); },
        () => { for (let x = 0; x < W; x++) for (let y = 0; y + 1 < H; y += 2) edgeGate(qid(x,y), qid(x,y+1)); },
        () => { for (let x = 0; x < W; x++) for (let y = 1; y + 1 < H; y += 2) edgeGate(qid(x,y), qid(x,y+1)); }
      ];

      let edgeGate;
      if (app.exactRule === 'pxp2d') {
        // Exact 2D Rydberg-Blockade PXP Quantum Many-Body Scars (even/odd bipartite sublattices -> strictly unitary!)
        const ang = (0.45 + app.diracTheta * 0.55) * dir;
        const order = dir > 0 ? [0, 1] : [1, 0];
        for (const p of order) {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if ((x + y) % 2 === p) applyExactPXP(qid(x, y), ang);
          }
        }
      } else if (app.exactRule === 'dtc2d') {
        // Exact 2D Floquet Discrete Time Crystal: MBL-stabilized subharmonic period-2 phase locking!
        const J = 0.78 * dir;
        const flip = Math.PI * (0.88 + app.diracTheta * 0.10) * dir;
        const applyZZField = () => {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (x + 1 < W) applyExactZZ(qid(x, y), qid(x + 1, y), J);
            if (y + 1 < H) applyExactZZ(qid(x, y), qid(x, y + 1), J);
          }
          for (let q = 0; q < exact.N; q++) {
            const hz = 0.4 + 1.3 * (((Math.sin(q * 12.9898) * 43758.5453) % 1 + 1) * 0.5);
            applyExactRz(q, hz * dir);
          }
        };
        const applyFlip = () => { for (let q = 0; q < exact.N; q++) applyExactRx(q, flip); };
        if (dir > 0) { applyZZField(); applyFlip(); }
        else { applyFlip(); applyZZField(); }
      } else if (app.exactRule === 'goldilocks2d') {
        edgeGate = (a, b) => {
          if (dir > 0) { applyExactCtrlH(a, b); applyExactCtrlH(b, a); }
          else { applyExactCtrlH(b, a); applyExactCtrlH(a, b); }
        };
        if (dir > 0) {
          for (let l = 0; l < 4; l++) layers[l]();
        } else {
          for (let l = 3; l >= 0; l--) layers[l]();
        }
      } else if (app.exactRule === 'ising2d') {
        const J = theta * 0.65 * dir;
        const hx = (0.45 + app.diracTheta * 0.9) * dir;
        const applyAllZZ = () => {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (x + 1 < W) applyExactZZ(qid(x,y), qid(x+1,y), J);
            if (y + 1 < H) applyExactZZ(qid(x,y), qid(x,y+1), J);
          }
        };
        if (dir > 0) {
          applyAllZZ();
          for (let q = 0; q < exact.N; q++) applyExactRx(q, hx);
        } else {
          for (let q = 0; q < exact.N; q++) applyExactRx(q, hx);
          applyAllZZ();
        }
      } else {
        edgeGate = (a, b) => applyExactSqrtISWAP_CZ(a, b, dir);
        if (dir > 0) {
          for (let l = 0; l < 4; l++) layers[l]();
          for (let q = 0; q < exact.N; q++) applyExactRx(q, 0.35);
        } else {
          for (let q = 0; q < exact.N; q++) applyExactRx(q, -0.35);
          for (let l = 3; l >= 0; l--) layers[l]();
        }
      }

      analyzeExact();
    }

    // Fast 4x4 Hermitian eigenvalue solver (Jacobi on 4x4 complex Hermitian matrix -> <2 microseconds!)
    function hermitian4x4Eigenvalues(mRe, mIm) {
      const A = new Float64Array(16), B = new Float64Array(16);
      for (let i = 0; i < 16; i++) { A[i] = mRe[i]; B[i] = mIm[i]; }
      for (let iter = 0; iter < 24; iter++) {
        let p = 0, q = 1, maxOff = 0;
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            const v = Math.hypot(A[i*4+j], B[i*4+j]);
            if (v > maxOff) { maxOff = v; p = i; q = j; }
          }
        }
        if (maxOff < 1e-10) break;
        const appV = A[p*4+p], aqqV = A[q*4+q];
        const apr = A[p*4+q], api = B[p*4+q];
        const mag = Math.hypot(apr, api);
        const phR = apr / mag, phI = api / mag; // a_pq = mag * (phR + i phI)
        const tau = (aqqV - appV) / (2 * mag);
        const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t), s = t * c;
        // Apply unitary Givens rotation eliminating (p,q)
        for (let k = 0; k < 4; k++) {
          if (k === p || k === q) continue;
          const rkp = A[k*4+p], ikp = B[k*4+p];
          const rkq = A[k*4+q], ikq = B[k*4+q];
          // (rkq + i ikq) * conj(ph)
          const qcr = rkq * phR + ikq * phI, qci = ikq * phR - rkq * phI;
          // (rkp + i ikp) * ph
          const ppr = rkp * phR - ikp * phI, ppi = ikp * phR + rkp * phI;
          const nrp = c * rkp - s * qcr, nip = c * ikp - s * qci;
          const nrq = s * ppr + c * rkq, niq = s * ppi + c * ikq;
          A[k*4+p] = nrp; B[k*4+p] = nip; A[p*4+k] = nrp; B[p*4+k] = -nip;
          A[k*4+q] = nrq; B[k*4+q] = niq; A[q*4+k] = nrq; B[q*4+k] = -niq;
        }
        A[p*4+p] = appV - t * mag;
        A[q*4+q] = aqqV + t * mag;
        A[p*4+q] = 0; B[p*4+q] = 0; A[q*4+p] = 0; B[q*4+p] = 0;
      }
      return [A[0], A[5], A[10], A[15]];
    }

    // Exact Wootters Concurrence C(rho_ab) for 2-qubit density matrix
    function woottersConcurrence(mRe, mIm) {
      // rho_tilde = (Y x Y) rho* (Y x Y), YxY has anti-diagonal [ -1, +1, +1, -1 ]
      const sg = [-1, 1, 1, -1];
      const tRe = new Float64Array(16), tIm = new Float64Array(16);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const s = sg[r] * sg[c];
          const idx = (3 - r) * 4 + (3 - c);
          tRe[r*4+c] = s * mRe[idx];
          tIm[r*4+c] = -s * mIm[idx]; // conjugate!
        }
      }
      // Compute M = rho * rho_tilde (4x4 complex) and its characteristic / power eigenvalues via R = sqrt(rho) rho_tilde sqrt(rho)
      // Simpler exact Hermitian shortcut: trace invariants of M = rho * rho_tilde -> real non-negative eigenvalues lambda_k^2!
      // Use QR/Francis or direct companion? Even simpler: compute eigs of symmetric 4x4 using Cholesky/sqrt(rho)
      // Actually, let's compute eigenvalues of M = rho * rho_tilde via 4-step Faddeev-LeVerrier + depressed quartic? No,
      // computing sqrt(rho) via Jacobi is 100% stable and exact!
      // Let's compute M = rho * rho_tilde, and extract its 4 real >=0 eigenvalues via QR iteration with shifts (4x4 takes <1 us):
      const MR = new Float64Array(16), MI = new Float64Array(16);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          let sr = 0, si = 0;
          for (let k = 0; k < 4; k++) {
            const ar = mRe[i*4+k], ai = mIm[i*4+k], br = tRe[k*4+j], bi = tIm[k*4+j];
            sr += ar*br - ai*bi; si += ar*bi + ai*br;
          }
          MR[i*4+j] = sr; MI[i*4+j] = si;
        }
      }
      // Exact trace invariants of M = rho * rho_tilde (all eigenvalues of M are real >= 0!)
      const tr = (A, B) => A[0] + A[5] + A[10] + A[15];
      const mul = (Ar, Ai, Br, Bi) => {
        const Cr = new Float64Array(16), Ci = new Float64Array(16);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          let sr = 0, si = 0;
          for (let k = 0; k < 4; k++) {
            sr += Ar[i*4+k]*Br[k*4+j] - Ai[i*4+k]*Bi[k*4+j];
            si += Ar[i*4+k]*Bi[k*4+j] + Ai[i*4+k]*Br[k*4+j];
          }
          Cr[i*4+j] = sr; Ci[i*4+j] = si;
        }
        return [Cr, Ci];
      };
      const t1 = Math.max(0, tr(MR, MI));
      if (t1 < 1e-10) return 0;
      const [M2R, M2I] = mul(MR, MI, MR, MI);
      const t2 = Math.max(0, tr(M2R, M2I));
      const [M3R, M3I] = mul(M2R, M2I, MR, MI);
      const t3 = Math.max(0, tr(M3R, M3I));
      const [M4R, M4I] = mul(M2R, M2I, M2R, M2I);
      const t4 = Math.max(0, tr(M4R, M4I));

      // Newton's identities for characteristic polynomial x^4 - e1 x^3 + e2 x^2 - e3 x + e4 = 0
      const e1 = t1;
      const e2 = Math.max(0, 0.5 * (e1 * t1 - t2));
      const e3 = Math.max(0, (e2 * t1 - e1 * t2 + t3) / 3);
      const e4 = Math.max(0, (e3 * t1 - e2 * t2 + e1 * t3 - t4) / 4);

      // Find the 4 real roots in [0, 1] using Durand-Kerner (guaranteed convergence for real non-negative roots)
      let roots = [e1 * 0.7 + 0.01, e1 * 0.2 + 0.005, e1 * 0.08 + 0.002, 0.0005];
      const poly = (x) => (((x - e1) * x + e2) * x - e3) * x + e4;
      for (let it = 0; it < 28; it++) {
        for (let i = 0; i < 4; i++) {
          let denom = 1;
          for (let j = 0; j < 4; j++) if (i !== j) denom *= (roots[i] - roots[j]);
          if (Math.abs(denom) > 1e-15) roots[i] -= poly(roots[i]) / denom;
        }
      }
      const sq = roots.map(r => Math.sqrt(Math.max(0, r))).sort((a, b) => b - a);
      return Math.max(0, Math.min(1, sq[0] - sq[1] - sq[2] - sq[3]));
    }

    function analyzeExact() {
      const N = exact.N, dim = exact.dim, re = exact.re, im = exact.im;
      exact.bloch = new Array(N);
      let sumS = 0;

      // 1) Exact single-qubit Bloch vectors & local von Neumann entropies
      for (let q = 0; q < N; q++) {
        const bit = 1 << q, step = bit << 1;
        let p0 = 0, p1 = 0, cr = 0, ci = 0;
        for (let i = 0; i < dim; i += step) {
          for (let j = i; j < i + bit; j++) {
            const k = j + bit;
            const ar = re[j], ai = im[j], br = re[k], bi = im[k];
            p0 += ar*ar + ai*ai;
            p1 += br*br + bi*bi;
            // rho_01 = sum psi_0 * conj(psi_1)
            cr += ar*br + ai*bi;
            ci += ai*br - ar*bi;
          }
        }
        const bx = 2 * cr, by = -2 * ci, bz = p0 - p1;
        const r = Math.min(1, Math.hypot(bx, by, bz));
        const S = h2(0.5 * (1 + r));
        sumS += S;
        exact.bloch[q] = { x: bx, y: by, z: bz, r, S, p1 };
      }
      exact.meanS = sumS / N;

      // 2) Exact 2-qubit Mutual Information I(a:b) & Wootters Concurrence on 2D plaquette edges
      const mRe = new Float64Array(16), mIm = new Float64Array(16);
      let maxMI = 0;
      const needConc = app.exactLens === 'heatmap' || app.exactLens === 'mandala';

      for (const e of exact.edges) {
        const a = Math.min(e.a, e.b), b = Math.max(e.a, e.b);
        const ab = 1 << a, bb = 1 << b;
        mRe.fill(0); mIm.fill(0);
        // Loop over basis states with bits a=0, b=0
        for (let i = 0; i < dim; i++) {
          if ((i & ab) || (i & bb)) continue;
          const i00 = i, i01 = i | bb, i10 = i | ab, i11 = i | ab | bb;
          const r0 = re[i00], m0 = im[i00];
          const r1 = re[i01], m1 = im[i01];
          const r2 = re[i10], m2 = im[i10];
          const r3 = re[i11], m3 = im[i11];
          const rr = [r0, r1, r2, r3], ii = [m0, m1, m2, m3];
          for (let u = 0; u < 4; u++) {
            mRe[u*4+u] += rr[u]*rr[u] + ii[u]*ii[u];
            for (let v = u + 1; v < 4; v++) {
              const dr = rr[u]*rr[v] + ii[u]*ii[v];
              const di = ii[u]*rr[v] - rr[u]*ii[v];
              mRe[u*4+v] += dr; mIm[u*4+v] += di;
              mRe[v*4+u] += dr; mIm[v*4+u] -= di;
            }
          }
        }
        const ev = hermitian4x4Eigenvalues(mRe, mIm);
        let S2 = 0;
        for (let k = 0; k < 4; k++) if (ev[k] > 1e-12) S2 -= ev[k] * Math.log2(ev[k]);
        e.mi = Math.max(0, exact.bloch[a].S + exact.bloch[b].S - S2);
        if (e.mi > maxMI) maxMI = e.mi;
        e.conc = needConc ? woottersConcurrence(mRe, mIm) : 0;
      }
      exact.maxMI = maxMI;

      // Fidelity with initial state |<psi_0 | psi(t)>|^2
      let fr = 0, fi = 0;
      for (let i = 0; i < dim; i++) {
        fr += exact.initRe[i] * re[i] + exact.initIm[i] * im[i];
        fi += exact.initRe[i] * im[i] - exact.initIm[i] * re[i];
      }
      exact.fidelity = Math.min(1, fr * fr + fi * fi);
    }

    function measureExactQubit(q) {
      if (q < 0 || q >= exact.N) return;
      // Save snapshot for Undo
      exact.undoStack.push({
        re: new Float32Array(exact.re),
        im: new Float32Array(exact.im),
        stepCount: app.stepCount,
        wasMeasured: exact.wasMeasured
      });
      if (exact.undoStack.length > 12) exact.undoStack.shift();

      const bit = 1 << q, dim = exact.dim, re = exact.re, im = exact.im;
      let p1 = 0;
      for (let i = 0; i < dim; i++) if (i & bit) p1 += re[i]*re[i] + im[i]*im[i];
      const outcome = Math.random() < p1 ? 1 : 0;
      const keepProb = outcome === 1 ? p1 : (1 - p1);
      const inv = 1 / Math.sqrt(Math.max(1e-12, keepProb));
      for (let i = 0; i < dim; i++) {
        if (((i & bit) ? 1 : 0) === outcome) {
          re[i] *= inv; im[i] *= inv;
        } else {
          re[i] = 0; im[i] = 0;
        }
      }
      exact.wasMeasured = true;
      if (!exact.ripples) exact.ripples = [];
      exact.ripples.push({ q, outcome, t0: performance.now() });
      analyzeExact();
      syncUndoVisibility();
      updateMetrics();
    }

    function undoExactCollapse() {
      if (!exact.undoStack.length) return;
      const snap = exact.undoStack.pop();
      exact.re.set(snap.re);
      exact.im.set(snap.im);
      app.stepCount = snap.stepCount;
      exact.wasMeasured = snap.wasMeasured;
      analyzeExact();
      syncUndoVisibility();
      updateMetrics();
    }

    function syncUndoVisibility() {
      const btn = document.getElementById('btn-undo-collapse');
      btn.classList.toggle('hidden', !(app.engine === 'exact' && exact.undoStack.length > 0));
    }

    // Geometry helpers for Exact 2D views
    function getExactLayout() {
      const cw = ovCanvas.width, ch = ovCanvas.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pad = Math.round(38 * dpr);
      if (app.exactLens === 'carpet') {
        const halfW = cw * 0.48;
        const cell = Math.min((halfW - pad * 1.5) / exact.W, (ch - pad * 2) / exact.H);
        const gridW = cell * exact.W, gridH = cell * exact.H;
        const ox = (halfW - gridW) * 0.5 + pad * 0.3, oy = (ch - gridH) * 0.5;
        return { cw, ch, dpr, cell, ox, oy, gridW, gridH };
      }
      const cell = Math.min((cw - pad * 2) / exact.W, (ch - pad * 2) / exact.H);
      const gridW = cell * exact.W, gridH = cell * exact.H;
      const ox = (cw - gridW) * 0.5, oy = (ch - gridH) * 0.5;
      return { cw, ch, dpr, cell, ox, oy, gridW, gridH };
    }

    function getMandalaCenter(q, cw, ch, dpr) {
      const R = Math.min(cw, ch) * 0.35;
      const ang = (q / exact.N) * Math.PI * 2 - Math.PI * 0.5;
      return [cw * 0.5 + Math.cos(ang) * R, ch * 0.5 + Math.sin(ang) * R, ang, R];
    }

    function drawBlochOrb(cx, cy, orbR, b, q, pal, dpr, hovered, showLabel) {
      const nowSec = performance.now() * 0.001;
      const glowCol = pal.stops[3];
      const phase = Math.atan2(b.y, b.x);
      const phaseCol = sampleStop(pal.stops, phase / (2 * Math.PI) + 0.5);
      const vecCol = `rgb(${phaseCol[0]},${phaseCol[1]},${phaseCol[2]})`;
      const coh = Math.hypot(b.x, b.y);

      // 1) Outer breathing entanglement plasma aura
      if (b.S > 0.04 || coh > 0.15) {
        const auraAmt = Math.max(b.S, coh * 0.55);
        const pulse = 1 + 0.05 * Math.sin(nowSec * 3.0 + q * 0.9);
        const auraR = orbR * (1.28 + 0.65 * auraAmt) * pulse;
        const aCol = b.S > 0.2 ? glowCol : phaseCol;
        const grad = ovCtx.createRadialGradient(cx, cy, orbR * 0.15, cx, cy, auraR);
        grad.addColorStop(0, `rgba(${aCol[0]},${aCol[1]},${aCol[2]},${((pal.light ? 0.24 : 0.44) * auraAmt).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${aCol[0]},${aCol[1]},${aCol[2]},${((pal.light ? 0.09 : 0.16) * auraAmt).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${aCol[0]},${aCol[1]},${aCol[2]},0)`);
        ovCtx.fillStyle = grad;
        ovCtx.beginPath(); ovCtx.arc(cx, cy, auraR, 0, Math.PI * 2); ovCtx.fill();
      }

      // 2) Razor-Thin Transparent Soap-Bubble Film (grazing Fresnel only at r > 0.84 + delicate Marangoni thin-film interference)
      const bubT = nowSec * 0.55 + q * 1.23;
      const fresGrad = ovCtx.createRadialGradient(cx, cy, orbR * 0.1, cx, cy, orbR);
      if (pal.light) {
        fresGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        fresGrad.addColorStop(0.84, 'rgba(255, 255, 255, 0.02)');
        fresGrad.addColorStop(0.95, 'rgba(185, 215, 245, 0.11)');
        fresGrad.addColorStop(1, 'rgba(120, 155, 205, 0.22)');
      } else {
        fresGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        fresGrad.addColorStop(0.84, 'rgba(210, 240, 255, 0.015)');
        fresGrad.addColorStop(0.95, 'rgba(220, 245, 255, 0.09)');
        fresGrad.addColorStop(1, 'rgba(255, 255, 255, 0.20)');
      }
      ovCtx.fillStyle = fresGrad;
      ovCtx.beginPath(); ovCtx.arc(cx, cy, orbR, 0, Math.PI * 2); ovCtx.fill();

      // Subtle shifting soap-film Newton interference shimmer (clipped inside membrane)
      if (app.themeKey !== 'scientific') {
        ovCtx.save();
        ovCtx.beginPath(); ovCtx.arc(cx, cy, orbR - 0.3 * dpr, 0, Math.PI * 2); ovCtx.clip();

        const fx1 = cx + Math.cos(bubT * 1.05 + phase * 0.3) * orbR * 0.56;
        const fy1 = cy + Math.sin(bubT * 0.78) * orbR * 0.54;
        const fg1 = ovCtx.createRadialGradient(fx1, fy1, orbR * 0.08, fx1, fy1, orbR * 0.85);
        const fAlpha1 = pal.light ? 0.11 : 0.14;
        fg1.addColorStop(0, `rgba(105, 240, 255, ${fAlpha1})`);
        fg1.addColorStop(0.38, `rgba(248, 138, 230, ${(fAlpha1 * 0.72).toFixed(3)})`);
        fg1.addColorStop(0.68, `rgba(255, 226, 132, ${(fAlpha1 * 0.42).toFixed(3)})`);
        fg1.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ovCtx.fillStyle = fg1;
        ovCtx.fillRect(cx - orbR, cy - orbR, orbR * 2, orbR * 2);

        const fx2 = cx - Math.cos(bubT * 0.67 + 1.4) * orbR * 0.58;
        const fy2 = cy + Math.sin(bubT * 0.93 + 2.1) * orbR * 0.55;
        const fg2 = ovCtx.createRadialGradient(fx2, fy2, orbR * 0.08, fx2, fy2, orbR * 0.78);
        const fAlpha2 = pal.light ? 0.09 : 0.12;
        fg2.addColorStop(0, `rgba(255, 220, 130, ${fAlpha2})`);
        fg2.addColorStop(0.45, `rgba(145, 175, 255, ${(fAlpha2 * 0.70).toFixed(3)})`);
        fg2.addColorStop(1, 'rgba(115, 255, 215, 0)');
        ovCtx.fillStyle = fg2;
        ovCtx.fillRect(cx - orbR, cy - orbR, orbR * 2, orbR * 2);

        // Hairline rotating iridescent meniscus right on the thin outer edge (1.25px)
        if (typeof ovCtx.createConicGradient === 'function') {
          const cg = ovCtx.createConicGradient(bubT * 0.55, cx, cy);
          const ra = pal.light ? 0.34 : 0.38;
          cg.addColorStop(0.00, `rgba(110, 242, 255, ${ra})`);
          cg.addColorStop(0.24, `rgba(250, 145, 232, ${ra})`);
          cg.addColorStop(0.48, `rgba(255, 226, 138, ${ra})`);
          cg.addColorStop(0.74, `rgba(130, 252, 212, ${ra})`);
          cg.addColorStop(1.00, `rgba(110, 242, 255, ${ra})`);
          ovCtx.strokeStyle = cg;
          ovCtx.lineWidth = 1.25 * dpr;
          ovCtx.beginPath(); ovCtx.arc(cx, cy, orbR - 0.8 * dpr, 0, Math.PI * 2); ovCtx.stroke();
        }
        ovCtx.restore();
      }

      // 3) Inner entanglement mist softly visible inside hollow soap bubble as S -> 1 bit
      if (b.S > 0.03) {
        const mist = ovCtx.createRadialGradient(cx, cy, 0, cx, cy, orbR);
        mist.addColorStop(0, `rgba(${glowCol[0]},${glowCol[1]},${glowCol[2]},${((pal.light ? 0.28 : 0.48) * b.S).toFixed(3)})`);
        mist.addColorStop(0.75, `rgba(${glowCol[0]},${glowCol[1]},${glowCol[2]},${((pal.light ? 0.09 : 0.16) * b.S).toFixed(3)})`);
        mist.addColorStop(1, `rgba(${glowCol[0]},${glowCol[1]},${glowCol[2]},0)`);
        ovCtx.fillStyle = mist;
        ovCtx.beginPath(); ovCtx.arc(cx, cy, orbR - dpr, 0, Math.PI * 2); ovCtx.fill();
      }

      // 4) Equator + meridian perspective guides
      ovCtx.strokeStyle = pal.gridLine;
      ovCtx.lineWidth = 0.85 * dpr;
      ovCtx.beginPath();
      ovCtx.ellipse(cx, cy, orbR * 0.97, orbR * 0.32, 0, 0, Math.PI * 2);
      ovCtx.stroke();

      // Luminous equatorial coherence phase arc
      if (coh > 0.12) {
        ovCtx.strokeStyle = `rgba(${phaseCol[0]},${phaseCol[1]},${phaseCol[2]},${(0.35 + 0.55 * coh).toFixed(3)})`;
        ovCtx.lineWidth = 1.4 * dpr;
        ovCtx.beginPath();
        ovCtx.ellipse(cx, cy, orbR * 0.97, orbR * 0.32, 0, phase - 0.65, phase + 0.65);
        ovCtx.stroke();
      }

      // 5) Delicate razor-thin soap-film window catchlights
      if (app.themeKey !== 'scientific') {
        const wx = cx - orbR * 0.44, wy = cy - orbR * 0.44;
        const wg = ovCtx.createRadialGradient(wx, wy, 0, wx, wy, orbR * 0.20);
        wg.addColorStop(0, pal.light ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 255, 0.32)');
        wg.addColorStop(0.6, pal.light ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)');
        wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ovCtx.fillStyle = wg;
        ovCtx.beginPath(); ovCtx.arc(wx, wy, orbR * 0.20, 0, Math.PI * 2); ovCtx.fill();

        ovCtx.strokeStyle = pal.light ? 'rgba(255, 255, 255, 0.50)' : 'rgba(255, 255, 255, 0.24)';
        ovCtx.lineWidth = 0.85 * dpr;
        ovCtx.lineCap = 'round';
        ovCtx.beginPath();
        ovCtx.arc(cx, cy, orbR * 0.90, Math.PI * 1.16, Math.PI * 1.34);
        ovCtx.stroke();

        ovCtx.strokeStyle = pal.light ? 'rgba(255, 255, 255, 0.24)' : 'rgba(210, 240, 255, 0.12)';
        ovCtx.lineWidth = 0.75 * dpr;
        ovCtx.beginPath();
        ovCtx.arc(cx, cy, orbR * 0.91, Math.PI * 0.20, Math.PI * 0.32);
        ovCtx.stroke();
      }

      // 6) Outer population P(|1>) rim gauge + gossamer hairline bubble rim
      if (b.p1 > 0.02) {
        const gCol = pal.stops[2];
        ovCtx.strokeStyle = `rgba(${gCol[0]},${gCol[1]},${gCol[2]},${(0.42 + 0.48 * b.p1).toFixed(3)})`;
        ovCtx.lineWidth = 1.6 * dpr;
        ovCtx.beginPath();
        ovCtx.arc(cx, cy, orbR + 2.2 * dpr, Math.PI * 0.5 - b.p1 * Math.PI, Math.PI * 0.5 + b.p1 * Math.PI);
        ovCtx.stroke();
      }
      ovCtx.strokeStyle = hovered ? pal.primary : (pal.light ? 'rgba(20,25,35,0.22)' : 'rgba(226,232,240,0.22)');
      ovCtx.lineWidth = (hovered ? 2.0 : (app.themeKey === 'scientific' ? 1.15 : 0.75)) * dpr;
      ovCtx.beginPath(); ovCtx.arc(cx, cy, orbR, 0, Math.PI * 2); ovCtx.stroke();

      // 7) Bloomed 3D-projected Bloch vector arrow
      const px = cx + (b.x + b.y * 0.35) * orbR * 0.86;
      const py = cy + (-b.z + b.y * 0.25) * orbR * 0.86;
      if (b.r > 0.03) {
        if (!pal.light) {
          ovCtx.strokeStyle = `rgba(${phaseCol[0]},${phaseCol[1]},${phaseCol[2]},0.34)`;
          ovCtx.lineWidth = 5.2 * dpr;
          ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(px, py); ovCtx.stroke();
        }
        ovCtx.strokeStyle = vecCol;
        ovCtx.lineWidth = 2.1 * dpr;
        ovCtx.beginPath(); ovCtx.moveTo(cx, cy); ovCtx.lineTo(px, py); ovCtx.stroke();

        ovCtx.fillStyle = pal.light ? vecCol : '#ffffff';
        ovCtx.beginPath(); ovCtx.arc(px, py, (2.6 + 1.6 * b.r) * dpr, 0, Math.PI * 2); ovCtx.fill();
        if (!pal.light) {
          ovCtx.strokeStyle = vecCol;
          ovCtx.lineWidth = 1.4 * dpr;
          ovCtx.stroke();
        }
      } else {
        ovCtx.fillStyle = `rgb(${glowCol[0]},${glowCol[1]},${glowCol[2]})`;
        ovCtx.beginPath(); ovCtx.arc(cx, cy, 4.2 * dpr, 0, Math.PI * 2); ovCtx.fill();
      }

      if (showLabel) {
        ovCtx.fillStyle = pal.muted;
        ovCtx.font = `${Math.round(9.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ovCtx.textAlign = 'center';
        ovCtx.fillText(`q${q} · S=${b.S.toFixed(2)}`, cx, cy + orbR + 12 * dpr);
      }
    }

    function drawExactRipples(posFn, orbR, pal, dpr) {
      if (!exact.ripples || !exact.ripples.length) return;
      const now = performance.now();
      exact.ripples = exact.ripples.filter(rp => now - rp.t0 < 950);
      const col = pal.stops[3];
      for (const rp of exact.ripples) {
        const age = (now - rp.t0) / 950;
        const [rx, ry] = posFn(rp.q);
        const rad = orbR * (1.05 + age * 2.8);
        ovCtx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${((1 - age) * 0.88).toFixed(3)})`;
        ovCtx.lineWidth = (3.2 * (1 - age) + 0.6) * dpr;
        ovCtx.beginPath(); ovCtx.arc(rx, ry, rad, 0, Math.PI * 2); ovCtx.stroke();

        ovCtx.strokeStyle = pal.light ? `rgba(${pal.stops[0][0]},${pal.stops[0][1]},${pal.stops[0][2]},${((1 - age) * 0.55).toFixed(3)})` : `rgba(255,255,255,${((1 - age) * 0.65).toFixed(3)})`;
        ovCtx.lineWidth = 1.4 * dpr;
        ovCtx.beginPath(); ovCtx.arc(rx, ry, rad * 0.72, 0, Math.PI * 2); ovCtx.stroke();
      }
    }

    let carpetOff = null, carpetCtx = null, carpetImg = null;

    function renderExact() {
      glCanvas.style.display = 'none';
      resizeOverlay();
      const pal = getPalette();
      const { cw, ch, dpr, cell, ox, oy } = getExactLayout();
      const mode = app.exactLens;
      const nowSec = performance.now() * 0.001;

      ovCtx.fillStyle = pal.bgCss;
      ovCtx.fillRect(0, 0, cw, ch);

      // Helper: clip cleanly OUTSIDE all soap bubbles so no grid line or entanglement filament ever passes inside a transparent bubble
      const clipOutsideExactBubbles = (posFn, orbR, padPx) => {
        ovCtx.beginPath();
        ovCtx.rect(0, 0, cw, ch);
        for (let q = 0; q < exact.N; q++) {
          const [bx, by] = posFn(q);
          ovCtx.moveTo(bx + orbR + padPx, by);
          ovCtx.arc(bx, by, orbR + padPx, 0, Math.PI * 2);
        }
        ovCtx.clip('evenodd');
      };

      const edgeFadeGrad = (x1, y1, x2, y2, col, alpha) => {
        const g = ovCtx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0.00, `rgba(${col[0]},${col[1]},${col[2]},0)`);
        g.addColorStop(0.14, `rgba(${col[0]},${col[1]},${col[2]},${alpha.toFixed(3)})`);
        g.addColorStop(0.86, `rgba(${col[0]},${col[1]},${col[2]},${alpha.toFixed(3)})`);
        g.addColorStop(1.00, `rgba(${col[0]},${col[1]},${col[2]},0)`);
        return g;
      };

      // --- VIEW 2: Celestial Entanglement Chord Mandala ---
      if (mode === 'mandala') {
        const cx0 = cw * 0.5, cy0 = ch * 0.5;
        const R = Math.min(cw, ch) * 0.35;
        const orbR = Math.min(22 * dpr, (2 * Math.PI * R / exact.N) * 0.33);
        const mandalaPos = (q) => getMandalaCenter(q, cw, ch, dpr);

        // Delicate celestial reference rings clipped outside bubbles
        ovCtx.save();
        clipOutsideExactBubbles(mandalaPos, orbR, 4 * dpr);
        ovCtx.strokeStyle = pal.gridLine;
        ovCtx.lineWidth = 1 * dpr;
        ovCtx.beginPath(); ovCtx.arc(cx0, cy0, R, 0, Math.PI * 2); ovCtx.stroke();
        ovCtx.beginPath(); ovCtx.arc(cx0, cy0, R + orbR + 12 * dpr, 0, Math.PI * 2); ovCtx.stroke();

        // Sweeping feathered Bézier entanglement chords cleanly stopping at bubble perimeters!
        const cMI = pal.stops[0], cConc = pal.stops[3];
        if (!pal.light) ovCtx.globalCompositeOperation = 'lighter';
        ovCtx.lineCap = 'round';
        for (let ei = 0; ei < exact.edges.length; ei++) {
          const e = exact.edges[ei];
          const val = Math.max(e.conc, Math.min(1, e.mi / 1.4));
          if (val < 0.02) continue;
          const [x1, y1] = mandalaPos(e.a);
          const [x2, y2] = mandalaPos(e.b);
          const col = e.conc > 0.05 ? cConc : cMI;
          const pull = 0.20 + 0.26 * (1 - val);
          const ctrlX = cx0 + ((x1 + x2) * 0.5 - cx0) * pull;
          const ctrlY = cy0 + ((y1 + y2) * 0.5 - cy0) * pull;

          // Trim chord endpoints smoothly at bubble exterior radius along tangent toward control point
          const trimR = orbR + 4.5 * dpr;
          const d1 = Math.hypot(ctrlX - x1, ctrlY - y1) || 1;
          const d2 = Math.hypot(ctrlX - x2, ctrlY - y2) || 1;
          const sx1 = x1 + ((ctrlX - x1) / d1) * trimR, sy1 = y1 + ((ctrlY - y1) / d1) * trimR;
          const sx2 = x2 + ((ctrlX - x2) / d2) * trimR, sy2 = y2 + ((ctrlY - y2) / d2) * trimR;

          ovCtx.strokeStyle = edgeFadeGrad(sx1, sy1, sx2, sy2, col, (pal.light ? 0.08 : 0.16) * val);
          ovCtx.lineWidth = (3.2 + 9 * val) * dpr;
          ovCtx.beginPath(); ovCtx.moveTo(sx1, sy1); ovCtx.quadraticCurveTo(ctrlX, ctrlY, sx2, sy2); ovCtx.stroke();

          ovCtx.strokeStyle = edgeFadeGrad(sx1, sy1, sx2, sy2, col, 0.28 + 0.68 * val);
          ovCtx.lineWidth = (1.0 + 2.4 * val) * dpr;
          ovCtx.beginPath(); ovCtx.moveTo(sx1, sy1); ovCtx.quadraticCurveTo(ctrlX, ctrlY, sx2, sy2); ovCtx.stroke();

          // Traveling photon bead along trimmed chord with smooth endpoint fade
          if (val > 0.12) {
            const uNorm = (nowSec * (0.42 + 0.35 * val) + ei * 0.23) % 1;
            const u = 0.06 + uNorm * 0.88;
            const env = Math.sin(uNorm * Math.PI);
            const inv = 1 - u;
            const bx = inv * inv * sx1 + 2 * inv * u * ctrlX + u * u * sx2;
            const by = inv * inv * sy1 + 2 * inv * u * ctrlY + u * u * sy2;
            ovCtx.fillStyle = pal.light ? `rgba(${col[0]},${col[1]},${col[2]},${(0.92 * env).toFixed(3)})` : `rgba(255,255,255,${(0.95 * env).toFixed(3)})`;
            ovCtx.beginPath(); ovCtx.arc(bx, by, (1.9 + 1.5 * val) * dpr, 0, Math.PI * 2); ovCtx.fill();
          }
        }
        ovCtx.restore();

        // Outer radial local-entropy petal arcs & clickable Bloch bubbles around the circle
        const span = (Math.PI * 2 / exact.N) * 0.38;
        for (let q = 0; q < exact.N; q++) {
          const [qx, qy, ang] = mandalaPos(q);
          const b = exact.bloch[q];
          const hovered = (q % exact.W === app.hoverX && Math.floor(q / exact.W) === app.hoverY);

          if (b.S > 0.02) {
            const sc = sampleStop(pal.stops, 0.25 + b.S * 0.6);
            ovCtx.strokeStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},${(0.35 + 0.65 * b.S).toFixed(3)})`;
            ovCtx.lineWidth = (2.5 + 4.5 * b.S) * dpr;
            ovCtx.beginPath();
            ovCtx.arc(cx0, cy0, R + orbR + 12 * dpr, ang - span * b.S, ang + span * b.S);
            ovCtx.stroke();
          }
          drawBlochOrb(qx, qy, orbR, b, q, pal, dpr, hovered, false);
          const lx = cx0 + Math.cos(ang) * (R + orbR + 28 * dpr);
          const ly = cy0 + Math.sin(ang) * (R + orbR + 28 * dpr) + 3 * dpr;
          ovCtx.fillStyle = hovered ? pal.fg : pal.muted;
          ovCtx.font = `${Math.round(9.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ovCtx.textAlign = 'center';
          ovCtx.fillText(`q${q}`, lx, ly);
        }
        drawExactRipples(mandalaPos, orbR, pal, dpr);
        return;
      }

      const centerOf = (q) => {
        const x = q % exact.W, y = Math.floor(q / exact.W);
        return [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell];
      };

      // --- VIEW 3: Split Hilbert Carpet (2D Bipartition Cuts + Live 2^N Amplitude Tapestry) ---
      if (mode === 'carpet') {
        const orbR = Math.min(cell * 0.30, 34 * dpr);
        ovCtx.save();
        clipOutsideExactBubbles(centerOf, orbR, 4 * dpr);
        ovCtx.strokeStyle = pal.gridLine;
        ovCtx.lineWidth = Math.max(1, dpr);
        for (const e of exact.edges) {
          if (e.diag) continue;
          const [x1, y1] = centerOf(e.a), [x2, y2] = centerOf(e.b);
          ovCtx.beginPath(); ovCtx.moveTo(x1, y1); ovCtx.lineTo(x2, y2); ovCtx.stroke();
        }
        ovCtx.restore();
        const cCut = pal.stops[3];
        for (let cx = 0; cx + 1 < exact.W; cx++) {
          let sumMI = 0;
          for (const e of exact.edges) {
            if (e.diag) continue;
            const ax = e.a % exact.W, bx = e.b % exact.W;
            if (Math.min(ax, bx) === cx && Math.max(ax, bx) === cx + 1) sumMI += e.mi;
          }
          const v = Math.min(1, sumMI / (exact.H * 0.9));
          if (v > 0.02) {
            const lx = ox + (cx + 1) * cell;
            ovCtx.strokeStyle = `rgba(${cCut[0]},${cCut[1]},${cCut[2]},${(0.20 + 0.75 * v).toFixed(3)})`;
            ovCtx.lineWidth = (1.5 + 4.5 * v) * dpr;
            ovCtx.setLineDash([5 * dpr, 4 * dpr]);
            ovCtx.beginPath(); ovCtx.moveTo(lx, oy + 6 * dpr); ovCtx.lineTo(lx, oy + exact.H * cell - 6 * dpr); ovCtx.stroke();
            ovCtx.setLineDash([]);
          }
        }
        for (let cy = 0; cy + 1 < exact.H; cy++) {
          let sumMI = 0;
          for (const e of exact.edges) {
            if (e.diag) continue;
            const ay = Math.floor(e.a / exact.W), by = Math.floor(e.b / exact.W);
            if (Math.min(ay, by) === cy && Math.max(ay, by) === cy + 1) sumMI += e.mi;
          }
          const v = Math.min(1, sumMI / (exact.W * 0.9));
          if (v > 0.02) {
            const ly = oy + (cy + 1) * cell;
            ovCtx.strokeStyle = `rgba(${cCut[0]},${cCut[1]},${cCut[2]},${(0.20 + 0.75 * v).toFixed(3)})`;
            ovCtx.lineWidth = (1.5 + 4.5 * v) * dpr;
            ovCtx.setLineDash([5 * dpr, 4 * dpr]);
            ovCtx.beginPath(); ovCtx.moveTo(ox + 6 * dpr, ly); ovCtx.lineTo(ox + exact.W * cell - 6 * dpr, ly); ovCtx.stroke();
            ovCtx.setLineDash([]);
          }
        }
        for (let q = 0; q < exact.N; q++) {
          const [cx, cy] = centerOf(q);
          const hovered = (q % exact.W === app.hoverX && Math.floor(q / exact.W) === app.hoverY);
          drawBlochOrb(cx, cy, orbR, exact.bloch[q], q, pal, dpr, hovered, cell >= 58 * dpr);
        }
        drawExactRipples(centerOf, orbR, pal, dpr);

        const pad = Math.round(36 * dpr);
        const side = Math.min(cw * 0.45 - pad, ch - pad * 2.2);
        const tx = cw * 0.52 + (cw * 0.45 - side) * 0.5;
        const ty = (ch - side) * 0.5;

        const cols = 1 << Math.ceil(exact.N / 2);
        const rows = 1 << Math.floor(exact.N / 2);
        if (!carpetOff || carpetOff.width !== cols || carpetOff.height !== rows) {
          carpetOff = document.createElement('canvas');
          carpetOff.width = cols; carpetOff.height = rows;
          carpetCtx = carpetOff.getContext('2d');
          carpetImg = carpetCtx.createImageData(cols, rows);
        }
        const d = carpetImg.data;
        const bgR = Math.round(pal.bg[0] * 255), bgG = Math.round(pal.bg[1] * 255), bgB = Math.round(pal.bg[2] * 255);
        const re = exact.re, im = exact.im;
        const scale = Math.sqrt(exact.dim) * 0.85;
        for (let idx = 0; idx < exact.dim; idx++) {
          const ar = re[idx], ai = im[idx];
          const mag = Math.hypot(ar, ai);
          const o = idx * 4;
          if (mag < 1e-5) {
            d[o] = bgR; d[o+1] = bgG; d[o+2] = bgB; d[o+3] = 255;
            continue;
          }
          const v = Math.min(1, Math.pow(1 - Math.exp(-mag * scale), 0.72));
          const ph = Math.atan2(ai, ar) / (2 * Math.PI) + 0.5;
          const col = sampleStop(pal.stops, ph);
          d[o]   = Math.round(bgR + (col[0] - bgR) * v);
          d[o+1] = Math.round(bgG + (col[1] - bgG) * v);
          d[o+2] = Math.round(bgB + (col[2] - bgB) * v);
          d[o+3] = 255;
        }
        carpetCtx.putImageData(carpetImg, 0, 0);

        ovCtx.save();
        ovCtx.imageSmoothingEnabled = false;
        ovCtx.drawImage(carpetOff, tx, ty, side, side);
        ovCtx.restore();

        ovCtx.strokeStyle = pal.gridLine;
        ovCtx.lineWidth = Math.max(1, dpr);
        ovCtx.strokeRect(tx - 1, ty - 1, side + 2, side + 2);

        ovCtx.fillStyle = pal.muted;
        ovCtx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ovCtx.textAlign = 'center';
        ovCtx.fillText(`2^${exact.N} Hilbert Carpet (${cols}×${rows} basis amplitudes · hue = phase)`, tx + side * 0.5, ty + side + 16 * dpr);
        return;
      }

      // --- VIEW 1 (Bloch Plaquettes) & VIEW 4 (Concurrence Heatmap) ---
      const orbR = Math.min(cell * 0.34, 46 * dpr);

      ovCtx.save();
      clipOutsideExactBubbles(centerOf, orbR, 4.2 * dpr);
      ovCtx.strokeStyle = pal.gridLine;
      ovCtx.lineWidth = Math.max(0.85, 0.9 * dpr);
      for (const e of exact.edges) {
        if (e.diag) continue;
        const [x1, y1] = centerOf(e.a), [x2, y2] = centerOf(e.b);
        ovCtx.beginPath(); ovCtx.moveTo(x1, y1); ovCtx.lineTo(x2, y2); ovCtx.stroke();
      }

      const useConc = mode === 'heatmap';
      const cPos = pal.stops[0], cAcc = pal.stops[3];
      if (!pal.light) ovCtx.globalCompositeOperation = 'lighter';
      ovCtx.lineCap = 'round';
      for (let ei = 0; ei < exact.edges.length; ei++) {
        const e = exact.edges[ei];
        const val = useConc ? e.conc : Math.min(1, e.mi / 1.5);
        if (val < 0.025) continue;
        const [x1, y1] = centerOf(e.a), [x2, y2] = centerOf(e.b);
        const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
        const trimR = orbR + 4.5 * dpr;
        if (dist <= trimR * 2.05) continue;
        const ux = (x2 - x1) / dist, uy = (y2 - y1) / dist;
        const sx1 = x1 + ux * trimR, sy1 = y1 + uy * trimR;
        const sx2 = x2 - ux * trimR, sy2 = y2 - uy * trimR;
        const col = (useConc || e.diag) ? cAcc : cPos;

        ovCtx.strokeStyle = edgeFadeGrad(sx1, sy1, sx2, sy2, col, (pal.light ? 0.10 : 0.20) * val);
        ovCtx.lineWidth = (3.6 + 11 * val) * dpr;
        ovCtx.beginPath(); ovCtx.moveTo(sx1, sy1); ovCtx.lineTo(sx2, sy2); ovCtx.stroke();

        ovCtx.strokeStyle = edgeFadeGrad(sx1, sy1, sx2, sy2, col, 0.30 + 0.68 * val);
        ovCtx.lineWidth = (1.1 + 2.8 * val) * dpr;
        ovCtx.beginPath(); ovCtx.moveTo(sx1, sy1); ovCtx.lineTo(sx2, sy2); ovCtx.stroke();

        // Traveling quantum correlation spark cleanly confined to gap between bubbles
        if (val > 0.14) {
          const uNorm = (nowSec * (0.55 + 0.45 * val) + ei * 0.19) % 1;
          const u = 0.08 + uNorm * 0.84;
          const env = Math.sin(uNorm * Math.PI);
          const bx = sx1 + (sx2 - sx1) * u;
          const by = sy1 + (sy2 - sy1) * u;
          ovCtx.fillStyle = pal.light ? `rgba(${col[0]},${col[1]},${col[2]},${(0.92 * env).toFixed(3)})` : `rgba(255,255,255,${(0.96 * env).toFixed(3)})`;
          ovCtx.beginPath(); ovCtx.arc(bx, by, (1.8 + 1.4 * val) * dpr, 0, Math.PI * 2); ovCtx.fill();
        }
      }
      ovCtx.restore();

      for (let q = 0; q < exact.N; q++) {
        const [cx, cy] = centerOf(q);
        const b = exact.bloch[q];
        const hovered = (q % exact.W === app.hoverX && Math.floor(q / exact.W) === app.hoverY);

        if (mode === 'heatmap') {
          const padTile = cell * 0.08;
          const col = sampleStop(pal.stops, 0.1 + b.S * 0.7);
          ovCtx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.14 + 0.76 * b.S).toFixed(3)})`;
          ovCtx.beginPath();
          ovCtx.roundRect(cx - cell * 0.5 + padTile, cy - cell * 0.5 + padTile, cell - padTile * 2, cell - padTile * 2, 10 * dpr);
          ovCtx.fill();
        }
        drawBlochOrb(cx, cy, orbR, b, q, pal, dpr, hovered, cell >= 62 * dpr);
      }
      drawExactRipples(centerOf, orbR, pal, dpr);
    }

    // =========================================================================
    // 6. UNIFIED ENGINE DISPATCH, AUTO-BENCHMARKER & INTERACTION
    // =========================================================================

    function resizeOverlay() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.floor(ovCanvas.clientWidth * dpr));
      const h = Math.max(2, Math.floor(ovCanvas.clientHeight * dpr));
      if (ovCanvas.width !== w || ovCanvas.height !== h) {
        ovCanvas.width = w; ovCanvas.height = h;
      }
    }

    function advanceOnce(dir) {
      const t0 = performance.now();
      if (app.engine === 'dirac') {
        if (hasFloatFBO) stepDiracGPU(dir);
        else stepDiracCPU(dir);
      } else if (app.engine === 'clifford') {
        stepClifford(dir);
      } else {
        stepExact(dir);
      }
      app.stepCount += dir;
      app.lastStepMs = performance.now() - t0;
    }

    function resetActive() {
      if (app.engine === 'dirac') allocDirac(app.diracL);
      else if (app.engine === 'clifford') allocClifford(app.cliffL);
      else allocExact(app.exactShape);
      syncUI();
      updateMetrics();
    }

    function switchEngine(eng) {
      app.engine = eng;
      populateSelectors();
      if (eng === 'dirac') {
        app.stepsPerFrame = hasFloatFBO ? 2 : 1;
        allocDirac(app.diracL);
      } else if (eng === 'clifford') {
        app.stepsPerFrame = 1;
        allocClifford(app.cliffL);
      } else {
        app.stepsPerFrame = 1;
        allocExact(app.exactShape);
      }
      document.getElementById('rng-spf').value = String(app.stepsPerFrame);
      document.getElementById('spf-val').textContent = String(app.stepsPerFrame);
      syncUI();
      syncUndoVisibility();
      updateMetrics();
    }

    // Live Hardware Auto-Benchmarker: climbs lattice sizes until frame time exceeds target budget!
    async function runMaxOutBenchmark() {
      if (app.benchRunning) return;
      app.benchRunning = true;
      const lbl = document.getElementById('maxout-label');
      lbl.textContent = 'Benchmarking…';
      const wasPlaying = app.playing;
      app.playing = false;

      const waitFrame = () => new Promise(r => requestAnimationFrame(r));

      if (app.engine === 'dirac') {
        const candidates = hasFloatFBO ? [256, 512, 1024] : [128, 256];
        let best = candidates[0];
        for (const sz of candidates) {
          allocDirac(sz);
          await waitFrame();
          const t0 = performance.now();
          for (let k = 0; k < 4; k++) {
            if (hasFloatFBO) stepDiracGPU(1);
            else stepDiracCPU(1);
          }
          if (hasFloatFBO) gl.finish();
          const perStep = (performance.now() - t0) / 4;
          if (perStep < 14) best = sz;
          else break;
        }
        allocDirac(best);
        app.stepsPerFrame = best >= 1024 ? 2 : 4;
      } else if (app.engine === 'clifford') {
        const candidates = [16, 24, 32, 48];
        let best = 16;
        for (const sz of candidates) {
          allocClifford(sz);
          await waitFrame();
          const t0 = performance.now();
          stepClifford(1);
          const ms = performance.now() - t0;
          if (ms < 55) best = sz;
          else break;
        }
        allocClifford(best);
      } else {
        const candidates = ['3x3', '4x3', '4x4'];
        let best = '3x3';
        for (const sh of candidates) {
          allocExact(sh);
          await waitFrame();
          const t0 = performance.now();
          stepExact(1);
          const ms = performance.now() - t0;
          if (ms < 65) best = sh;
          else break;
        }
        allocExact(best);
      }

      document.getElementById('rng-spf').value = String(app.stepsPerFrame);
      document.getElementById('spf-val').textContent = String(app.stepsPerFrame);
      populateSelectors();
      app.playing = wasPlaying;
      app.benchRunning = false;
      lbl.textContent = 'Max Out Hardware';
      syncUI();
      updateMetrics();
    }

    // Pointer mapping into active lattice coordinates
    function pointerToLattice(e) {
      const rect = ovCanvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const px = (e.clientX - rect.left) * dpr;
      const py = (e.clientY - rect.top) * dpr;
      const cw = ovCanvas.width, ch = ovCanvas.height;

      if (app.engine === 'dirac') {
        const side = Math.min(cw, ch);
        const ox = (cw - side) * 0.5, oy = (ch - side) * 0.5;
        const u = (px - ox) / side;
        const v = 1.0 - (py - oy) / side; // WebGL bottom-up UV!
        if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
        return { x: Math.floor(u * app.diracL), y: Math.floor(v * app.diracL) };
      } else if (app.engine === 'clifford') {
        if (app.cliffLens === 'horizon') {
          const L = cliff.L;
          const spanW = Math.min(cw * 0.84, ch * 1.48);
          const stepX = (spanW * 0.5) / L, stepY = stepX * 0.52;
          const maxH = Math.min(ch * 0.28, 120 * dpr);
          const cx0 = cw * 0.5, cy0 = ch * 0.54 - (L * stepY) * 0.62 + maxH * 0.35;
          const dx = (px - cx0) / stepX, dy = (py - cy0) / stepY;
          const gx = Math.floor((dx + dy) * 0.5), gy = Math.floor((dy - dx) * 0.5);
          if (gx < 0 || gx >= L || gy < 0 || gy >= L) return null;
          return { x: gx, y: gy };
        }
        const pad = Math.round(22 * dpr);
        const side = Math.min(cw, ch) - pad * 2;
        const ox = (cw - side) * 0.5, oy = (ch - side) * 0.5;
        const gx = Math.floor((px - ox) / (side / cliff.L));
        const gy = Math.floor((py - oy) / (side / cliff.L));
        if (gx < 0 || gx >= cliff.L || gy < 0 || gy >= cliff.L) return null;
        return { x: gx, y: gy };
      } else {
        if (app.exactLens === 'mandala') {
          const R = Math.min(cw, ch) * 0.35;
          const hitR = Math.max(24 * dpr, (2 * Math.PI * R / exact.N) * 0.45);
          for (let q = 0; q < exact.N; q++) {
            const [qx, qy] = getMandalaCenter(q, cw, ch, dpr);
            if (Math.hypot(px - qx, py - qy) <= hitR) {
              return { x: q % exact.W, y: Math.floor(q / exact.W) };
            }
          }
          return null;
        }
        const { cell, ox, oy } = getExactLayout();
        const gx = Math.floor((px - ox) / cell);
        const gy = Math.floor((py - oy) / cell);
        if (gx < 0 || gx >= exact.W || gy < 0 || gy >= exact.H) return null;
        return { x: gx, y: gy };
      }
    }

    function handlePointerAction(pos, isDrag) {
      if (!pos) return;
      if (app.engine === 'dirac') {
        if (app.diracTool === 'packet') {
          if (!isDrag || Math.hypot(pos.x - app.lastGridX, pos.y - app.lastGridY) > app.diracL * 0.04) {
            injectDiracPacket(pos.x, pos.y);
            app.lastGridX = pos.x; app.lastGridY = pos.y;
          }
        } else {
          const val = app.diracTool === 'wall' ? 255 : 0;
          const x0 = isDrag && app.lastGridX >= 0 ? app.lastGridX : pos.x;
          const y0 = isDrag && app.lastGridY >= 0 ? app.lastGridY : pos.y;
          paintDiracWallLine(x0, y0, pos.x, pos.y, val);
          app.lastGridX = pos.x; app.lastGridY = pos.y;
        }
      } else if (app.engine === 'clifford' && !isDrag) {
        const q = pos.y * cliff.L + pos.x;
        cliffH(q);
        analyzeClifford();
        updateMetrics();
      } else if (app.engine === 'exact' && !isDrag) {
        const q = pos.y * exact.W + pos.x;
        measureExactQubit(q);
      }
    }

    ovCanvas.addEventListener('pointerdown', e => {
      ovCanvas.setPointerCapture(e.pointerId);
      app.pointerDown = true;
      app.lastGridX = -1; app.lastGridY = -1;
      handlePointerAction(pointerToLattice(e), false);
    });

    ovCanvas.addEventListener('pointermove', e => {
      const pos = pointerToLattice(e);
      if (pos) {
        app.hoverX = pos.x; app.hoverY = pos.y;
        updateHoverBadge(pos);
      } else {
        app.hoverX = -1; app.hoverY = -1;
        document.getElementById('hover-badge').classList.add('hidden');
      }
      if (app.pointerDown && pos) handlePointerAction(pos, true);
    });

    ovCanvas.addEventListener('pointerup', () => { app.pointerDown = false; app.lastGridX = -1; });
    ovCanvas.addEventListener('pointerleave', () => {
      app.pointerDown = false; app.hoverX = -1; app.hoverY = -1;
      document.getElementById('hover-badge').classList.add('hidden');
    });

    function updateHoverBadge(pos) {
      const badge = document.getElementById('hover-badge');
      if (app.engine === 'dirac') {
        const isW = diracWallCpu[(pos.y * app.diracL + pos.x) * 4] > 127;
        badge.textContent = `(${pos.x}, ${pos.y}) · ${isW ? 'Mirror Wall' : 'Open Lattice'}`;
        badge.classList.remove('hidden');
      } else if (app.engine === 'clifford') {
        const q = pos.y * cliff.L + pos.x;
        const st = cliff.entangled[q] ? 'Entangled S=1' : (cliff.pauliType[q] === 1 ? 'Product Z' : (cliff.pauliType[q] === 2 ? 'Product X' : 'Product Y'));
        badge.textContent = `q(${pos.x},${pos.y}) · ${st} · weight ${cliff.weight[q]}`;
        badge.classList.remove('hidden');
      } else {
        const q = pos.y * exact.W + pos.x;
        const b = exact.bloch[q];
        badge.textContent = `q${q} (${pos.x},${pos.y}) · S=${b.S.toFixed(3)} · |r|=${b.r.toFixed(2)} · P(1)=${(b.p1*100).toFixed(0)}% · Click to measure`;
        badge.classList.remove('hidden');
      }
    }

    // =========================================================================
    // 7. UI SYNCHRONIZATION & TELEMETRY
    // =========================================================================

    function getActiveLens() {
      return app.engine === 'dirac' ? app.diracLens : (app.engine === 'clifford' ? app.cliffLens : app.exactLens);
    }

    function setActiveLens(val) {
      if (app.engine === 'dirac') app.diracLens = val;
      else if (app.engine === 'clifford') app.cliffLens = val;
      else { app.exactLens = val; analyzeExact(); }
      syncUI();
    }

    function populateSelectors() {
      const cfg = ENGINE_CONFIG[app.engine];
      const fill = (id, list, current) => {
        const sel = document.getElementById(id);
        sel.innerHTML = '';
        for (const item of list) {
          const opt = document.createElement('option');
          opt.value = item.value; opt.textContent = item.label;
          if (item.value === current) opt.selected = true;
          sel.appendChild(opt);
        }
      };
      if (app.engine === 'dirac') {
        fill('sel-grid', cfg.grids, String(app.diracL));
        fill('sel-rule', cfg.rules, app.diracRule);
        fill('sel-init', cfg.inits, app.diracInit);
      } else if (app.engine === 'clifford') {
        fill('sel-grid', cfg.grids, String(app.cliffL));
        fill('sel-rule', cfg.rules, app.cliffRule);
        fill('sel-init', cfg.inits, app.cliffInit);
      } else {
        fill('sel-grid', cfg.grids, app.exactShape);
        fill('sel-rule', cfg.rules, app.exactRule);
        fill('sel-init', cfg.inits, app.exactInit);
      }

      // Build immediate recessed View pill buttons for active engine
      const track = document.getElementById('view-track');
      track.innerHTML = '';
      for (const item of cfg.lenses) {
        const btn = document.createElement('button');
        btn.dataset.lensChoice = item.value;
        btn.title = item.caption + ' (M to cycle)';
        btn.textContent = item.label;
        btn.addEventListener('click', () => setActiveLens(item.value));
        track.appendChild(btn);
      }
    }

    function syncUI() {
      const pal = getPalette();

      // Theme buttons
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === app.themeKey;
        btn.className = 'theme-btn qca-pill-sm shrink-0 ' + (
          active ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                 : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });

      // Engine tabs
      document.querySelectorAll('.eng-btn').forEach(btn => {
        const active = btn.dataset.engine === app.engine;
        btn.className = 'eng-btn qca-pill shrink-0 ' + (
          active ? 'bg-[var(--secondary)] text-[var(--foreground)]'
                 : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });

      // View pill bar
      const curLens = getActiveLens();
      document.querySelectorAll('#view-track button').forEach(btn => {
        const active = btn.dataset.lensChoice === curLens;
        btn.className = 'qca-pill-sm shrink-0 ' + (
          active ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                 : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });

      // Tool buttons
      document.querySelectorAll('.tool-btn').forEach(btn => {
        const active = btn.dataset.tool === app.diracTool;
        btn.className = 'tool-btn qca-pill-sm ' + (
          active ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                 : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });

      // Visibility of Dirac-specific controls
      const isDirac = app.engine === 'dirac';
      document.getElementById('dirac-tools-wrap').classList.toggle('hidden', !isDirac);
      document.getElementById('gain-wrap').classList.toggle('hidden', !isDirac);
      document.getElementById('theta-wrap').classList.toggle('hidden', app.engine === 'clifford');
      document.getElementById('theta-name').textContent = isDirac ? 'Coin θ' : 'Coupling θ';

      // Play / Reverse controls
      document.getElementById('play-icon').innerHTML = app.playing ? '&#9646;&#9646;' : '&#9654;';
      document.getElementById('play-label').textContent = app.playing ? 'Pause' : 'Play';
      const revBtn = document.getElementById('btn-reverse');
      document.getElementById('rev-label').textContent = app.reversed ? 'U†' : 'U';
      revBtn.className = 'qca-icon-btn ' + (app.reversed ? '!bg-[var(--secondary)] !text-[var(--secondary-foreground)]' : '');

      // View-specific Caption & Hint
      const lensMeta = ENGINE_CONFIG[app.engine].lenses.find(x => x.value === curLens);
      document.getElementById('engine-caption').textContent = lensMeta ? lensMeta.caption : ENGINE_CONFIG[app.engine].caption;
      const hint = document.getElementById('stage-hint');
      if (isDirac) {
        hint.textContent = app.diracTool === 'packet'
          ? 'Click or drag to inject spinor wavepackets · Draw unitary mirrors in Configure'
          : (app.diracTool === 'wall' ? 'Click & drag to paint reflective unitary mirrors' : 'Click & drag to erase mirrors');
      } else if (app.engine === 'clifford') {
        hint.textContent = 'Click any qubit to inject a Hadamard seed into the 2D stabilizer sheet';
      } else {
        hint.textContent = 'Click any qubit node for exact Born-rule projective collapse';
      }

      // Badge styling contrast across all 5 themes
      const badgeBg = pal.light ? 'rgba(255,255,255,0.82)' : 'rgba(9,13,22,0.78)';
      for (const id of ['gpu-badge', 'stage-hint', 'hover-badge']) {
        const el = document.getElementById(id);
        el.style.backgroundColor = badgeBg;
        el.style.color = pal.muted;
      }

      const gpuBadge = document.getElementById('gpu-badge');
      if (isDirac) {
        gpuBadge.textContent = hasFloatFBO ? `GPU · ${gpuRendererName}` : 'CPU Float32 Fallback';
      } else if (app.engine === 'clifford') {
        gpuBadge.textContent = `Symplectic Uint32 · ${cliff.words} words/col`;
      } else {
        gpuBadge.textContent = `Exact Statevector · 2^${exact.N} = ${exact.dim.toLocaleString()}`;
      }
    }

    function updateMetrics() {
      const kCells = document.getElementById('kpi-cells');
      const kCellsSub = document.getElementById('kpi-cells-sub');
      const kPerf = document.getElementById('kpi-perf');
      const kPerfSub = document.getElementById('kpi-perf-sub');
      const kQTitle = document.getElementById('kpi-q-title');
      const kQVal = document.getElementById('kpi-q-val');
      const kQSub = document.getElementById('kpi-q-sub');
      const kTime = document.getElementById('kpi-time');
      const kTimeSub = document.getElementById('kpi-time-sub');

      kTime.textContent = `t = ${app.stepCount}`;
      kTimeSub.textContent = app.reversed ? 'Time-Reversed U†' : 'Forward Unitary U';

      if (app.engine === 'dirac') {
        const total = app.diracL * app.diracL;
        kCells.textContent = `${app.diracL} × ${app.diracL}`;
        kCellsSub.textContent = `${total.toLocaleString()} spinor cells (${(total * 4).toLocaleString()} amp)`;
        const cps = (total * app.stepsPerFrame * app.fps) / 1e6;
        kPerf.textContent = `${Math.round(app.fps)} fps`;
        kPerfSub.textContent = app.playing ? `${cps.toFixed(1)} M cells/sec` : 'Paused';
        kQTitle.textContent = 'Unitary Conservation';
        kQVal.textContent = hasFloatFBO ? 'RGBA32F MRT' : 'Float32 Exact';
        kQSub.textContent = `4-component ${app.diracRule} coin`;
      } else if (app.engine === 'clifford') {
        kCells.textContent = `${cliff.L} × ${cliff.L}`;
        kCellsSub.textContent = `${cliff.N.toLocaleString()} qubits · 2^${cliff.N} Hilbert`;
        kPerf.textContent = `${app.lastStepMs.toFixed(1)} ms/step`;
        kPerfSub.textContent = `${Math.round(app.fps)} fps · bit-packed`;
        kQTitle.textContent = 'Entangled Sites';
        const pct = ((cliff.entangledCount / cliff.N) * 100).toFixed(1);
        kQVal.textContent = `${cliff.entangledCount} / ${cliff.N}`;
        kQSub.textContent = `${pct}% maximally entangled (max wt ${cliff.maxWeight})`;
      } else {
        kCells.textContent = `${exact.W} × ${exact.H}`;
        kCellsSub.textContent = `${exact.N} qubits · ${exact.dim.toLocaleString()} amplitudes`;
        kPerf.textContent = `${app.lastStepMs.toFixed(1)} ms/step`;
        kPerfSub.textContent = `${Math.round(app.fps)} fps · exact 2^N`;
        kQTitle.textContent = 'Local Entropy & Fidelity';
        kQVal.textContent = `S̄ = ${exact.meanS.toFixed(3)} bits`;
        kQSub.textContent = `F(t,0) = ${exact.fidelity.toFixed(4)} · max I = ${exact.maxMI.toFixed(2)}`;
      }
    }

    // =========================================================================
    // 8. EVENT BINDINGS
    // =========================================================================

    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        app.themeKey = btn.dataset.themeChoice;
        try { /* theme managed by SPA core/theme.js */ } catch (_) {}
        document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme");
        syncUI();
      });
    });

    document.querySelectorAll('.eng-btn').forEach(btn => {
      btn.addEventListener('click', () => switchEngine(btn.dataset.engine));
    });

    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        app.diracTool = btn.dataset.tool;
        syncUI();
      });
    });

    document.getElementById('btn-clear-walls').addEventListener('click', () => {
      if (diracWallCpu) {
        for (let i = 0; i < diracWallCpu.length; i += 4) diracWallCpu[i] = 0;
        uploadWallTex();
      }
    });

    document.getElementById('btn-play').addEventListener('click', () => { app.playing = !app.playing; syncUI(); });
    document.getElementById('btn-step-fwd').addEventListener('click', () => { app.playing = false; app.reversed = false; advanceOnce(1); syncUI(); updateMetrics(); });
    document.getElementById('btn-step-back').addEventListener('click', () => { app.playing = false; advanceOnce(-1); syncUI(); updateMetrics(); });
    document.getElementById('btn-reverse').addEventListener('click', () => { app.reversed = !app.reversed; syncUI(); updateMetrics(); });
    document.getElementById('btn-reset').addEventListener('click', resetActive);
    document.getElementById('btn-undo-collapse').addEventListener('click', undoExactCollapse);
    document.getElementById('btn-maxout').addEventListener('click', runMaxOutBenchmark);

    document.getElementById('btn-config').addEventListener('click', () => {
      const dr = document.getElementById('config-drawer');
      const open = dr.classList.toggle('hidden');
      document.getElementById('btn-config').setAttribute('aria-expanded', String(!open));
      document.getElementById('config-caret').innerHTML = open ? '&#9662;' : '&#9652;';
    });

    document.getElementById('sel-grid').addEventListener('change', e => {
      if (app.engine === 'dirac') allocDirac(Number(e.target.value));
      else if (app.engine === 'clifford') allocClifford(Number(e.target.value));
      else allocExact(e.target.value);
      syncUI(); updateMetrics();
    });

    document.getElementById('sel-rule').addEventListener('change', e => {
      if (app.engine === 'dirac') app.diracRule = e.target.value;
      else if (app.engine === 'clifford') app.cliffRule = e.target.value;
      else app.exactRule = e.target.value;
      resetActive();
    });

    document.getElementById('sel-init').addEventListener('change', e => {
      if (app.engine === 'dirac') {
        app.diracInit = e.target.value;
        if (app.diracInit === 'edge' && app.diracRule === 'grover') {
          app.diracRule = 'dirac';
          document.getElementById('sel-rule').value = 'dirac';
        }
      } else if (app.engine === 'clifford') app.cliffInit = e.target.value;
      else app.exactInit = e.target.value;
      resetActive();
    });

    document.getElementById('rng-theta').addEventListener('input', e => {
      app.diracTheta = Number(e.target.value) / 100;
    });

    document.getElementById('rng-gain').addEventListener('input', e => {
      app.diracGain = Number(e.target.value) / 100;
    });

    document.getElementById('rng-spf').addEventListener('input', e => {
      app.stepsPerFrame = Number(e.target.value);
      document.getElementById('spf-val').textContent = String(app.stepsPerFrame);
    });

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); app.playing = !app.playing; syncUI(); }
      else if (e.code === 'ArrowRight') { app.playing = false; app.reversed = false; advanceOnce(1); syncUI(); updateMetrics(); }
      else if (e.code === 'ArrowLeft') { app.playing = false; advanceOnce(-1); syncUI(); updateMetrics(); }
      else if (e.key === 'r' || e.key === 'R') resetActive();
      else if (e.key === 'v' || e.key === 'V') { app.reversed = !app.reversed; syncUI(); updateMetrics(); }
      else if (e.key === 'm' || e.key === 'M') {
        const list = ENGINE_CONFIG[app.engine].lenses;
        const idx = list.findIndex(x => x.value === getActiveLens());
        setActiveLens(list[(idx + 1) % list.length].value);
      }
      else if (e.key === 't' || e.key === 'T') {
        const next = THEME_ORDER[(THEME_ORDER.indexOf(app.themeKey) + 1) % THEME_ORDER.length];
        app.themeKey = next;
        try { /* theme managed by SPA core/theme.js */ } catch (_) {}
        document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme");
        syncUI();
      }
    });

    // =========================================================================
    // 9. MAIN 60 FPS ANIMATION LOOP
    // =========================================================================

    let stepAccum = 0;
    let lastNow = performance.now();

    function loop(now) {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      if (app.playing && !app.benchRunning) {
        const dir = app.reversed ? -1 : 1;
        if (app.engine === 'dirac') {
          const t0 = performance.now();
          for (let s = 0; s < app.stepsPerFrame; s++) {
            if (hasFloatFBO) stepDiracGPU(dir);
            else stepDiracCPU(dir);
            app.stepCount += dir;
          }
          app.lastStepMs = (performance.now() - t0) / app.stepsPerFrame;
        } else {
          const rate = app.engine === 'clifford' ? 2.4 * app.stepsPerFrame : 2.0 * app.stepsPerFrame;
          stepAccum += dt * rate;
          if (stepAccum >= 1) {
            stepAccum = 0;
            advanceOnce(dir);
            updateMetrics();
          }
        }
      }

      if (app.engine === 'dirac') renderDirac();
      else if (app.engine === 'clifford') renderClifford();
      else renderExact();

      app.fpsFrames++;
      if (now - app.fpsLast >= 400) {
        app.fps = (app.fpsFrames * 1000) / (now - app.fpsLast);
        app.fpsFrames = 0;
        app.fpsLast = now;
        updateMetrics();
      }

      requestAnimationFrame(loop);
    }

    // Boot
    try { const s = localStorage.getItem('qca-theme'); if (s && THEME_ORDER.includes(s)) { app.themeKey = s; document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme"); } } catch (_) {}
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (app.themeKey === 'system') syncUI(); });
    initWebGL2();
    app.diracL = hasFloatFBO ? 256 : 128;
    populateSelectors();
    allocDirac(app.diracL);
    syncUI();
    updateMetrics();
    requestAnimationFrame(loop);
  

    // Wire SPA global theme sync into this lab instance
    window.addEventListener('themechange', (ev) => { const t = ev?.detail?.theme || document.getElementById('app-shell')?.getAttribute('data-theme') || 'system'; app.themeKey = t; app.theme = t; if (typeof syncUI === 'function') syncUI(); });

    // Sync initial theme from SPA shell immediately on mount
    const __initT = document.getElementById('app-shell')?.getAttribute('data-theme') || 'system';
    window.addEventListener('themechange', () => {});
    host.notifyTheme(__initT);

    // Expose deep-link / ⌘K preset parameter handler
    __applyParams = function (params) {
      if (!params) return;
      
      if (params.engine) {
        const b = document.querySelector('.eng-btn[data-engine="' + params.engine + '"]');
        if (b) b.click();
      }
      if (params.rule) {
        const sel = document.getElementById('sel-rule');
        if (sel) { sel.value = params.rule; sel.dispatchEvent(new Event('change')); }
      }
      if (params.view !== undefined) {
        const btns = [...document.querySelectorAll('#view-track button')];
        const byVal = btns.find(b => b.dataset.view === String(params.view) || b.dataset.lens === String(params.view));
        const byIdx = btns[Number(params.view)];
        const target = byVal || byIdx;
        if (target) target.click();
      }
    
    };
  })();

  return {
    applyParams(params) {
      if (__applyParams) __applyParams(params);
    },
  };
}
