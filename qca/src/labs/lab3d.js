// Auto-modularized SPA Lab Module: lab3d.js (Zero-Build Native ES Module)
const TEMPLATE = "<!-- HERO 3D VIEWPORT -->\n    <section class=\"qca-panel overflow-hidden\">\n      <!-- Quiet Stage Top Bar: 3D Engine Regimes + Playback Dock -->\n      <div class=\"flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n        <div class=\"qca-track overflow-x-auto no-scrollbar max-w-full\" role=\"tablist\" aria-label=\"3D Quantum Engine\">\n          <button data-engine=\"dirac\" class=\"eng-btn qca-pill-sm shrink-0\">Dirac 3D &middot; GPU</button>\n          <button data-engine=\"clifford\" class=\"eng-btn qca-pill-sm shrink-0\">Clifford 3D &middot; Entangled</button>\n          <button data-engine=\"exact\" class=\"eng-btn qca-pill-sm shrink-0\"><span>Exact 2<sup>N</sup> &middot; Bloch Cube</span></button>\n        </div>\n\n        <div class=\"flex items-center gap-1.5\">\n          <button data-id=\"btn-undo-collapse\" class=\"hidden qca-icon-btn !bg-[var(--secondary)] !text-[var(--secondary-foreground)]\">\n            ↶ Undo\n          </button>\n          <button data-id=\"btn-play\" title=\"Play / Pause (Space)\" class=\"qca-icon-btn min-w-[70px] !bg-[var(--primary)] !text-[var(--primary-foreground)] !border-transparent hover:opacity-90\">\n            <span data-id=\"play-icon\">❚❚</span>\n            <span data-id=\"play-label\">Pause</span>\n          </button>\n          <button data-id=\"btn-step-back\" title=\"Step Backward U† (←)\" class=\"qca-icon-btn\">‹</button>\n          <button data-id=\"btn-step-fwd\" title=\"Step Forward U (→)\" class=\"qca-icon-btn\">›</button>\n          <button data-id=\"btn-reverse\" title=\"Reverse Time U† (V)\" class=\"qca-icon-btn min-w-[82px]\">\n            <span data-id=\"rev-label\">Forward</span>\n          </button>\n          <button data-id=\"btn-reset\" title=\"Reset Lattice (R)\" class=\"qca-icon-btn\">↺</button>\n          <span class=\"text-[11.5px] font-mono tabular-nums text-[var(--muted-foreground)] pl-1.5 min-w-[48px] text-right\">\n            t <span data-id=\"time-readout\" class=\"text-[var(--foreground)]\">0</span>\n          </span>\n        </div>\n      </div>\n\n      <!-- Full-Bleed WebGL2 3D Canvas -->\n      <div class=\"relative w-full\">\n        <canvas data-id=\"canvas-3d\" class=\"w-full h-[420px] sm:h-[490px] cursor-grab active:cursor-grabbing\"></canvas>\n        <!-- Minimal floating viewport corner badge -->\n        <div data-id=\"gpu-badge\" class=\"overlay-chip pointer-events-none absolute top-3 right-3 px-2.5 py-1 text-[11px] font-mono tabular-nums\">\n          WebGL2 &middot; 48&sup3;\n        </div>\n        <div data-id=\"fallback-banner\" class=\"hidden absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-[var(--muted-foreground)]\">\n          WebGL2 is unavailable in this browser context.\n        </div>\n      </div>\n\n      <!-- Quiet Viewport Footer: Visualization Switcher + Legend -->\n      <div class=\"flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-2 border-t border-[var(--card-border)] text-[11.5px] text-[var(--muted-foreground)]\">\n        <div class=\"flex flex-wrap items-center gap-3 min-w-0\">\n          <div data-id=\"view-track\" class=\"qca-track overflow-x-auto no-scrollbar max-w-full\" role=\"radiogroup\" aria-label=\"3D Visualization Mode\"></div>\n          <span class=\"hidden lg:inline-flex items-center gap-1.5\">\n            <span data-id=\"swatch-primary\" class=\"inline-block w-2 h-2 rounded-full\"></span>\n            <span data-id=\"legend-a\">Quantum phase / chirality</span>\n          </span>\n          <span class=\"hidden xl:inline-flex items-center gap-1.5\">\n            <span data-id=\"swatch-secondary\" class=\"inline-block w-2 h-0.5 rounded-full\"></span>\n            <span data-id=\"legend-b\">Volumetric probability density |Ψ|²</span>\n          </span>\n        </div>\n        <span data-id=\"viewport-hint\" class=\"font-mono tabular-nums text-[11px] opacity-75 shrink-0\">\n          Drag orbit &middot; Scroll zoom &middot; M view\n        </span>\n      </div>\n\n      <!-- Docked Parameter Ribbon -->\n      <div class=\"qca-dock-bar flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-2.5 text-[11.5px]\">\n        <div class=\"flex flex-wrap items-center gap-x-3.5 gap-y-2\">\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Grid</span>\n            <select data-id=\"select-grid\" class=\"qca-select font-mono\"></select>\n          </label>\n\n          <span class=\"hidden sm:inline-block qca-divider\"></span>\n\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Seed</span>\n            <select data-id=\"select-seed\" class=\"qca-select\">\n              <option value=\"center\">Central Pulse</option>\n              <option value=\"collide\">Two Colliding</option>\n              <option value=\"ring\">Vortex Ring</option>\n              <option value=\"octa\">Cubic Lattice</option>\n            </select>\n          </label>\n\n          <span class=\"hidden sm:inline-block qca-divider\"></span>\n\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Slice</span>\n            <input data-id=\"slider-slice\" type=\"range\" min=\"0.08\" max=\"1.0\" step=\"0.01\" value=\"1.0\" class=\"qca-range w-20\" />\n          </label>\n\n          <label class=\"inline-flex items-center gap-1.5 text-[var(--muted-foreground)] cursor-pointer\">\n            <input data-id=\"chk-orbit\" type=\"checkbox\" checked class=\"accent-[var(--primary)]\" />\n            <span>Orbit</span>\n          </label>\n        </div>\n\n        <div class=\"flex items-center gap-2\">\n          <button data-id=\"btn-tune-toggle\" class=\"qca-icon-btn\">\n            <span data-id=\"tune-label\">Configure ▾</span>\n          </button>\n        </div>\n      </div>\n\n      <!-- Progressive Disclosure Tuning Drawer -->\n      <div data-id=\"tune-drawer\" class=\"hidden border-t border-[var(--card-border)] bg-[var(--content)] px-4 sm:px-5 py-3 space-y-3 text-xs\">\n        <div class=\"flex flex-wrap items-center justify-between gap-4\">\n          <p data-id=\"engine-description\" class=\"text-[var(--muted-foreground)] leading-relaxed max-w-2xl\">\n            3D Tetrahedral Weyl-Dirac Split-Step QCA computed directly in WebGL2 RGBA32F ping-pong textures with zero CPU-GPU readback. Exact unitary evolution and time reversal.\n          </p>\n          <div class=\"flex flex-wrap items-center gap-3\">\n            <button data-id=\"btn-automax\" title=\"Benchmark GPU/CPU and maximize 3D cell count for smooth real-time updates\" class=\"qca-icon-btn !border-[var(--primary)] px-2.5\">\n              <span data-id=\"automax-label\">Auto-Scale GPU</span>\n            </button>\n            <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n              <span>Steps / frame</span>\n              <select data-id=\"select-steps\" class=\"qca-select font-mono\">\n                <option value=\"1\" selected>1×</option>\n                <option value=\"2\">2×</option>\n                <option value=\"4\">4×</option>\n              </select>\n            </label>\n            <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n              <span>Color by</span>\n              <select data-id=\"select-color\" class=\"qca-select\">\n                <option value=\"phase\">Quantum Phase</option>\n                <option value=\"chirality\">Spin Chirality</option>\n              </select>\n            </label>\n          </div>\n        </div>\n\n        <!-- Dirac-specific physics sliders -->\n        <div data-id=\"dirac-params\" class=\"flex flex-wrap items-center gap-5 pt-2.5 border-t border-[var(--card-border)]\">\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Dirac mass θ</span>\n            <input data-id=\"slider-mass\" type=\"range\" min=\"0.15\" max=\"1.45\" step=\"0.05\" value=\"0.65\" class=\"qca-range w-24\" />\n            <span data-id=\"val-mass\" class=\"font-mono tabular-nums text-[var(--foreground)]\">0.65</span>\n          </label>\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Kerr nonlinearity g</span>\n            <input data-id=\"slider-kerr\" type=\"range\" min=\"0\" max=\"8\" step=\"0.25\" value=\"1.5\" class=\"qca-range w-24\" />\n            <span data-id=\"val-kerr\" class=\"font-mono tabular-nums text-[var(--foreground)]\">1.50</span>\n          </label>\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Harmonic trap</span>\n            <input data-id=\"slider-trap\" type=\"range\" min=\"0\" max=\"3\" step=\"0.1\" value=\"1.2\" class=\"qca-range w-20\" />\n            <span data-id=\"val-trap\" class=\"font-mono tabular-nums text-[var(--foreground)]\">1.2</span>\n          </label>\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Exposure</span>\n            <input data-id=\"slider-gain\" type=\"range\" min=\"0.4\" max=\"3.5\" step=\"0.1\" value=\"1.4\" class=\"qca-range w-20\" />\n            <span data-id=\"val-gain\" class=\"font-mono tabular-nums text-[var(--foreground)]\">1.4×</span>\n          </label>\n          <label class=\"inline-flex items-center gap-1.5 text-[var(--muted-foreground)] cursor-pointer\">\n            <input data-id=\"chk-octant\" type=\"checkbox\" class=\"accent-[var(--primary)]\" />\n            <span>Octant cutaway</span>\n          </label>\n        </div>\n\n        <!-- Clifford-specific rule selector -->\n        <div data-id=\"clifford-params\" class=\"hidden flex flex-wrap items-center gap-4 pt-2.5 border-t border-[var(--card-border)]\">\n          <span class=\"text-[var(--muted-foreground)]\">3D Stabilizer Rule</span>\n          <select data-id=\"select-clifford-rule\" class=\"qca-select\">\n            <option value=\"gliders3d\" selected>3D Margolus Quantum Gliders (Vacuum-Preserving)</option>\n            <option value=\"fractal\">3D Fractal CNOT-S (Sierpinski Octahedron)</option>\n            <option value=\"cluster\">3D Cluster CZ-H (Cubic Graph Wave)</option>\n          </select>\n          <label class=\"inline-flex items-center gap-1.5 text-[var(--muted-foreground)] cursor-pointer\">\n            <input data-id=\"chk-bonds\" type=\"checkbox\" checked class=\"accent-[var(--primary)]\" />\n            <span>Show 3D entanglement bonds</span>\n          </label>\n        </div>\n\n        <!-- Exact 2^N specific rule selector -->\n        <div data-id=\"exact-params\" class=\"hidden flex flex-wrap items-center gap-4 pt-2.5 border-t border-[var(--card-border)]\">\n          <span class=\"text-[var(--muted-foreground)]\">3D Many-Body Rule</span>\n          <select data-id=\"select-exact-rule\" class=\"qca-select\">\n            <option value=\"pxp3d\" selected>3D PXP Many-Body Scars (Rydberg Blockade)</option>\n            <option value=\"dtc3d\">3D Floquet Time Crystal (Subharmonic Period-2)</option>\n            <option value=\"goldilocks3d\">3D Goldilocks Controlled-H (6-neighbor)</option>\n            <option value=\"ising3d\">3D Kicked Ising (CZ + Rx·Rz)</option>\n          </select>\n          <span class=\"text-[var(--muted-foreground)]\">Click any 3D Bloch sphere to collapse via Born rule</span>\n        </div>\n      </div>\n    </section>\n\n    <!-- Open Editorial Hardware & Physics Strip -->\n    <section class=\"py-3.5 border-y border-[var(--card-border)] grid grid-cols-2 sm:grid-cols-4 gap-y-3 sm:divide-x sm:divide-[var(--card-border)]\">\n      <div class=\"px-2 sm:px-5 first:sm:pl-1\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">3D Lattice Cells</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-cells\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">32,768</span>\n          <span data-id=\"metric-dims\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">32³</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Quantum State Space</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-hilbert\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">131K</span>\n          <span data-id=\"metric-hilbert-sub\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">spinor amps</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Compute Speed</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-ms\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">0.4</span>\n          <span data-id=\"metric-backend\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">ms · GPU</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div data-id=\"metric-fourth-label\" class=\"text-[11px] text-[var(--muted-foreground)]\">Throughput</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-fourth\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">1.9M</span>\n          <span data-id=\"metric-fourth-sub\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">cells/sec</span>\n        </div>\n      </div>\n    </section>\n\n    <!-- Quiet Footer: Guided 3D Experiments + Field Guide -->\n    <footer class=\"space-y-3 pb-2\">\n      <div class=\"flex flex-wrap items-center justify-between gap-3 text-xs\">\n        <div class=\"flex flex-wrap items-center gap-1.5\">\n          <span class=\"text-[11px] font-mono text-[var(--muted-foreground)] mr-1\">Try</span>\n          <button data-id=\"exp-shell\" class=\"qca-icon-btn\">Slice 3D Dirac Shell</button>\n          <button data-id=\"exp-fractal\" class=\"qca-icon-btn\">1,728-Qubit Entanglement Fractal</button>\n          <button data-id=\"exp-bloch3d\" class=\"qca-icon-btn\">18-Qubit 3D Bloch Crystal</button>\n        </div>\n        <button data-id=\"btn-guide-toggle\" class=\"text-[11.5px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition cursor-pointer inline-flex items-center gap-1.5\">\n          <span>Why 3D QCA needs three engines</span>\n          <span data-id=\"guide-chevron\" class=\"font-mono\">▾</span>\n        </button>\n      </div>\n\n      <div data-id=\"guide-body\" class=\"hidden qca-panel px-5 py-4 text-xs text-[var(--muted-foreground)] leading-relaxed\">\n        <div class=\"grid grid-cols-1 md:grid-cols-3 gap-5\">\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">1. Dirac 3D (WebGL2 GPU · up to 2,097,152 cells)</div>\n            Runs the exact 4-component tetrahedral Weyl-Dirac split-step QCA directly in GPU <code class=\"font-mono\">RGBA32F</code> MRT ping-pong textures with zero CPU-GPU readback and zero-VBO vertex-texture-fetch splatting. Open <strong class=\"text-[var(--foreground)]\">Configure &rarr; Auto-Scale GPU</strong> to benchmark your hardware ceiling.\n          </div>\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">2. Clifford 3D (Bit-Packed Symplectic · up to 1,728 qubits)</div>\n            Uses the Gottesman-Knill theorem with a column-major <code class=\"font-mono\">Uint32Array</code> bitboard to simulate exact many-body entanglement in a 2<sup>1,728</sup>-dimensional Hilbert space in ~2 ms/step, extracting exact per-qubit entanglement entropy S(ρ<sub>i</sub>) and 3D stabilizer bonds.\n          </div>\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">3. Exact 2<sup>N</sup> Bloch Cube (Full Non-Clifford · up to 18 qubits)</div>\n            Simulates the unapproximated 262,144-amplitude complex statevector on a 3D cubic lattice with cache-blocked Float32 butterflies, rendering live 3D Bloch spheres, entropy mist, 3D entanglement bonds, and raycast click-to-measure collapse.\n          </div>\n        </div>\n      </div>\n    </footer>";

export function mountLab(rootEl, host) {
  rootEl.innerHTML = TEMPLATE;
  const document = host.doc;
  const window = host.win;
  const requestAnimationFrame = host.raf;

  let __applyParams = null;

  (function () {

    'use strict';

    // =========================================================================
    // 1. MULTI-THEME PALETTE SYSTEM (Synchronized with 1D Lab)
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
          key: 'scientific', light: true, additive: false,
          bg: [0.988, 0.984, 0.969], wire: [0.08, 0.10, 0.14, 0.18],
          primary: [0.047, 0.290, 0.431], accent: [0.761, 0.255, 0.047],
          stops: [[12,74,110],[15,118,110],[180,110,12],[194,65,12],[29,78,216]]
        };
      }
      if (tk === 'vertigo') {
        return {
          key: 'vertigo', light: true, additive: false,
          bg: [1.0, 1.0, 1.0], wire: [0.0, 0.33, 1.0, 0.14],
          primary: [0.0, 0.333, 1.0], accent: [1.0, 0.239, 0.0],
          stops: [[0,184,217],[0,85,255],[255,61,0],[255,159,0],[0,184,148]]
        };
      }
      if (tk === 'phosphor') {
        return {
          key: 'phosphor', light: false, additive: true,
          bg: [0.008, 0.027, 0.020], wire: [0.18, 1.0, 0.61, 0.18],
          primary: [0.176, 1.0, 0.608], accent: [1.0, 0.722, 0.188],
          stops: [[45,255,155],[160,255,96],[255,184,48],[255,112,67],[48,224,208]]
        };
      }
      if (tk === 'kintsugi') {
        return {
          key: 'kintsugi', light: true, additive: false,
          bg: [0.965, 0.937, 0.886], wire: [0.15, 0.12, 0.09, 0.16],
          primary: [0.118, 0.227, 0.373], accent: [0.737, 0.525, 0.055],
          stops: [[30,58,95],[47,111,88],[188,134,14],[180,35,24],[82,96,122]]
        };
      }
      const light = detectHostTheme() === 'light';
      return {
        key: 'system', light, additive: !light,
        bg: light ? [0.973, 0.980, 0.988] : [0.043, 0.059, 0.090],
        wire: light ? [0.06, 0.09, 0.16, 0.14] : [0.88, 0.91, 0.96, 0.14],
        primary: light ? [0.031, 0.569, 0.698] : [0.133, 0.827, 0.933],
        accent: light ? [0.851, 0.467, 0.024] : [0.984, 0.749, 0.141],
        stops: light
          ? [[8,145,178],[5,150,105],[202,138,4],[220,38,38],[2,132,199]]
          : [[34,211,238],[52,211,153],[251,191,36],[249,115,22],[56,189,248]]
      };
    }

    function rgb255To01(c) { return [c[0] / 255, c[1] / 255, c[2] / 255]; }
    function samplePalette(t, pal) {
      t = ((t % 1) + 1) % 1;
      const s = pal.stops;
      const f = t * 5;
      const i = Math.floor(f) % 5;
      const j = (i + 1) % 5;
      const u = f - Math.floor(f);
      return [
        (s[i][0] + (s[j][0] - s[i][0]) * u) / 255,
        (s[i][1] + (s[j][1] - s[i][1]) * u) / 255,
        (s[i][2] + (s[j][2] - s[i][2]) * u) / 255
      ];
    }

    // =========================================================================
    // 2. APPLICATION STATE & CAMERA MATH (Minimal Mat4, Zero Dependencies)
    // =========================================================================

    const VIEW_MODES_3D = {
      dirac: [
        { value: 'cloud', label: 'Volumetric Cloud', hint: 'Phase-colored 3D volumetric spinor density' },
        { value: 'isoshells', label: 'Iso-Shells', hint: 'Nested hollow probability isosurface wavefront shells' },
        { value: 'tomo', label: 'Tri-Planar Slices', hint: 'Orthogonal 3D MRI cross-sections along X, Y & Slice Z' },
        { value: 'dipoles', label: 'Spinor Dipoles', hint: 'High-contrast chiral polarization between Weyl spinor pairs' }
      ],
      clifford: [
        { value: 'crystal', label: 'Crystal Web', hint: '3D entangled qubits & neighbor stabilizer bonds' },
        { value: 'hull', label: 'Frontier Hull', hint: 'Peels core to show only the 3D entanglement boundary surface' },
        { value: 'voxels', label: 'Wireframe Voxels', hint: 'Architectural 3D mini-cubes scaled by log₂(stabilizer weight)' },
        { value: 'halos', label: 'Hub Halos', hint: 'Volumetric weight-scaled orbs & equatorial rings on hubs' }
      ],
      exact: [
        { value: 'bloch', label: 'Bloch Spheres', hint: '3D Bloch wireframes, exact purity arrows & entropy mist' },
        { value: 'globe', label: 'Chord Globe', hint: 'Fibonacci 3D sphere with arched geodesic entanglement chords' },
        { value: 'helix', label: 'Hilbert 3D Helix', hint: 'Live 2^N statevector constellation: azimuth=phase, height=|x|' },
        { value: 'cubes', label: 'Purity Crystals', hint: 'Nested 3D dual-cubes encoding local entropy & purity' }
      ]
    };

    const app = {
      themeKey: 'system',
      engine: 'dirac',     // 'dirac' | 'clifford' | 'exact'
      playing: true,
      reversed: false,
      stepCount: 0,
      stepsPerFrame: 1,
      seedKey: 'collide',
      slice: 1.0,
      octantCut: false,
      autoOrbit: true,
      colorMode: 'phase',

      // Per-engine visualization modes
      diracView: 'cloud',
      cliffView: 'crystal',
      exactView: 'bloch',

      // Dirac 3D params
      diracL: 48,
      diracMass: 0.65,
      diracKerr: 1.5,
      diracTrap: 1.2,
      diracGain: 2.2,

      // Clifford 3D params
      cliffordL: 10,
      cliffordRule: 'gliders3d',
      showBonds: true,

      // Exact 2^N 3D params
      exactDims: [4, 2, 2], // 16 qubits default (65,536 states); also 2x2x3 (12) & 3x3x2 (18)
      exactRule: 'pxp3d',

      // Camera
      yaw: 0.68,
      pitch: 0.42,
      dist: 2.55,
      velYaw: 0,
      velPitch: 0,
      dragging: false,
      dragMoved: false,
      lastX: 0,
      lastY: 0,

      // Performance telemetry
      fps: 60,
      fpsAccum: 0,
      fpsFrames: 0,
      fpsLast: performance.now(),
      lastStepMs: 0.4,
      backendLabel: 'WebGL2 GPU',
      gpuComputeReady: false,

      // Cached MVP for 3D raycast picking
      mvp: new Float32Array(16)
    };

    function mat4Perspective(out, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy * 0.5);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect; out[5] = f;
      out[10] = (far + near) * nf; out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    }

    function mat4LookAt(out, eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    }

    function mat4Mul(out, a, b) {
      for (let c = 0; c < 4; c++) {
        const b0 = b[c*4], b1 = b[c*4+1], b2 = b[c*4+2], b3 = b[c*4+3];
        out[c*4+0] = a[0]*b0 + a[4]*b1 + a[8]*b2 + a[12]*b3;
        out[c*4+1] = a[1]*b0 + a[5]*b1 + a[9]*b2 + a[13]*b3;
        out[c*4+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
        out[c*4+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
      }
      return out;
    }

    // =========================================================================
    // 3. WEBGL2 CONTEXT, SHADERS & ZERO-COPY GPU COMPUTE INFRASTRUCTURE
    // =========================================================================

    const canvas = document.getElementById('canvas-3d');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    let hasFloatFBO = false;

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error('Shader compile error: ' + err);
      }
      return sh;
    }

    function createProgram(vsSrc, fsSrc) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
      }
      return p;
    }

    // --- Shader 1: GPU 3D Tetrahedral Weyl-Dirac Split-Step MRT Compute Shader ---
    const VS_FULLSCREEN = `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
      gl_Position = vec4(p, 0.0, 1.0);
    }`;

    const FS_DIRAC_STEP = `#version 300 es
    precision highp float;
    precision highp int;
    uniform sampler2D uTexA; // (re0, im0, re1, im1)
    uniform sampler2D uTexB; // (re2, im2, re3, im3)
    uniform int uL;
    uniform int uTileCols;
    uniform int uAxis;       // 0=X, 1=Y, 2=Z
    uniform float uCos;
    uniform float uSin;
    uniform int uDir;        // +1 forward, -1 exact inverse U†
    uniform float uKerr;     // nonlinear diagonal Kerr phase strength
    uniform float uTrap;     // 3D parabolic harmonic optical trap strength

    layout(location = 0) out vec4 outA;
    layout(location = 1) out vec4 outB;

    ivec2 cellToUV(ivec3 p) {
      int z = (p.z + uL) % uL;
      int x = (p.x + uL) % uL;
      int y = (p.y + uL) % uL;
      int tx = z % uTileCols;
      int ty = z / uTileCols;
      return ivec2(tx * uL + x, ty * uL + y);
    }

    // Exact SU(2) chiral coin on pair (u, v): u' = c*u + i*s*v, v' = i*s*u + c*v
    void coinPair(inout vec2 u, inout vec2 v, float c, float s) {
      vec2 nu = vec2(c * u.x - s * v.y, c * u.y + s * v.x);
      vec2 nv = vec2(c * v.x - s * u.y, c * v.y + s * u.x);
      u = nu; v = nv;
    }

    void applyKerrTrap(inout vec4 a, inout vec4 b, ivec3 cell, float g, float trap) {
      float ang = 0.0;
      if (abs(g) > 1e-6) {
        float density = dot(a, a) + dot(b, b);
        ang -= g * density * float(uL * uL);
      }
      if (abs(trap) > 1e-6) {
        ivec3 wc = (cell + ivec3(uL)) % uL;
        vec3 d = (vec3(wc) + 0.5) / float(uL) - 0.5;
        ang -= trap * 11.5 * dot(d, d);
      }
      if (abs(ang) < 1e-7) return;
      float ck = cos(ang), sk = sin(ang);
      a = vec4(a.x*ck - a.y*sk, a.x*sk + a.y*ck, a.z*ck - a.w*sk, a.z*sk + a.w*ck);
      b = vec4(b.x*ck - b.y*sk, b.x*sk + b.y*ck, b.z*ck - b.w*sk, b.z*sk + b.w*ck);
    }

    void main() {
      ivec2 uv = ivec2(gl_FragCoord.xy);
      int tx = uv.x / uL;
      int ty = uv.y / uL;
      int z = ty * uTileCols + tx;
      if (z >= uL) { outA = vec4(0.0); outB = vec4(0.0); return; }
      ivec3 p = ivec3(uv.x - tx * uL, uv.y - ty * uL, z);

      ivec3 stepVec = (uAxis == 0) ? ivec3(1,0,0) : ((uAxis == 1) ? ivec3(0,1,0) : ivec3(0,0,1));

      if (uDir > 0) {
        ivec2 uvM = cellToUV(p - stepVec);
        ivec2 uvP = cellToUV(p + stepVec);
        vec4 aM = texelFetch(uTexA, uvM, 0), bM = texelFetch(uTexB, uvM, 0);
        vec4 aP = texelFetch(uTexA, uvP, 0), bP = texelFetch(uTexB, uvP, 0);

        vec2 m0 = aM.xy, m1 = aM.zw, m2 = bM.xy, m3 = bM.zw;
        vec2 p0 = aP.xy, p1 = aP.zw, p2 = bP.xy, p3 = bP.zw;

        if (uAxis == 0) {
          coinPair(m0, m1, uCos, uSin); coinPair(m2, m3, uCos, uSin);
          coinPair(p0, p1, uCos, uSin); coinPair(p2, p3, uCos, uSin);
          outA = vec4(m0, p1);
          outB = vec4(m2, p3);
        } else if (uAxis == 1) {
          coinPair(m0, m2, uCos, uSin); coinPair(m3, m1, uCos, uSin);
          coinPair(p0, p2, uCos, uSin); coinPair(p3, p1, uCos, uSin);
          outA = vec4(m0, p1);
          outB = vec4(p2, m3);
        } else {
          coinPair(m0, m3, uCos, uSin); coinPair(m1, m2, uCos, uSin);
          coinPair(p0, p3, uCos, uSin); coinPair(p1, p2, uCos, uSin);
          outA = vec4(m0, m1);
          outB = vec4(p2, p3);
          applyKerrTrap(outA, outB, p, uKerr, uTrap);
        }
      } else {
        ivec2 uvP = cellToUV(p + stepVec);
        ivec2 uvM = cellToUV(p - stepVec);
        vec4 aP = texelFetch(uTexA, uvP, 0), bP = texelFetch(uTexB, uvP, 0);
        vec4 aM = texelFetch(uTexA, uvM, 0), bM = texelFetch(uTexB, uvM, 0);

        if (uAxis == 2) {
          applyKerrTrap(aP, bP, p + stepVec, -uKerr, -uTrap);
          applyKerrTrap(aM, bM, p - stepVec, -uKerr, -uTrap);
        }

        vec2 s0, s1, s2, s3;
        if (uAxis == 0) {
          s0 = aP.xy; s2 = bP.xy; s1 = aM.zw; s3 = bM.zw;
          coinPair(s0, s1, uCos, -uSin); coinPair(s2, s3, uCos, -uSin);
        } else if (uAxis == 1) {
          s0 = aP.xy; s3 = bP.zw; s1 = aM.zw; s2 = bM.xy;
          coinPair(s0, s2, uCos, -uSin); coinPair(s3, s1, uCos, -uSin);
        } else {
          s0 = aP.xy; s1 = aP.zw; s2 = bM.xy; s3 = bM.zw;
          coinPair(s0, s3, uCos, -uSin); coinPair(s1, s2, uCos, -uSin);
        }
        outA = vec4(s0, s1);
        outB = vec4(s2, s3);
      }
    }`;

    // --- Shader 2: Zero-VBO GPU Volumetric Point-Splat Renderer (up to 2,097,152 cells!) ---
    const VS_DIRAC_RENDER = `#version 300 es
    precision highp float;
    precision highp int;
    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform int uL;
    uniform int uTileCols;
    uniform mat4 uMVP;
    uniform float uGain;
    uniform float uSlice;
    uniform int uOctant;
    uniform int uColorMode;   // 0=phase, 1=chirality
    uniform int uViewMode;    // 0=cloud, 1=isoshells, 2=tomo, 3=dipoles
    uniform float uPointScale;
    uniform vec3 uStops[5];
    uniform int uLightTheme;

    out vec4 vColor;

    vec3 sampleWheel(float t) {
      t = fract(t);
      float f = t * 5.0;
      int i = int(floor(f));
      float u = fract(f);
      if (i <= 0) return mix(uStops[0], uStops[1], u);
      if (i == 1) return mix(uStops[1], uStops[2], u);
      if (i == 2) return mix(uStops[2], uStops[3], u);
      if (i == 3) return mix(uStops[3], uStops[4], u);
      return mix(uStops[4], uStops[0], u);
    }

    void main() {
      int id = gl_VertexID;
      int L = uL;
      int L2 = L * L;
      int z = id / L2;
      int rem = id - z * L2;
      int y = rem / L;
      int x = rem - y * L;

      float fL = float(L);
      float nz = (float(z) + 0.5) / fL;
      float nx = (float(x) + 0.5) / fL;
      float ny = (float(y) + 0.5) / fL;

      if (uViewMode == 2) {
        // Tri-Planar Tomography: keep ONLY three orthogonal MRI slice planes!
        float zPlane = (uSlice > 0.98) ? 0.5 : uSlice;
        float eps = 0.65 / fL;
        bool onPlane = (abs(nx - 0.5) < eps) || (abs(ny - 0.5) < eps) || (abs(nz - zPlane) < eps);
        if (!onPlane) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
      } else {
        // Interactive 3D slice plane or octant cutaway
        if (nz > uSlice) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        if (uOctant == 1 && nx > 0.5 && ny > 0.5 && nz > 0.5) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
      }

      int tx = z % uTileCols;
      int ty = z / uTileCols;
      ivec2 uv = ivec2(tx * L + x, ty * L + y);
      vec4 a = texelFetch(uTexA, uv, 0);
      vec4 b = texelFetch(uTexB, uv, 0);

      float p01 = dot(a, a);
      float p23 = dot(b, b);
      float p = p01 + p23;

      float normP = p * (fL * fL) * 0.65 * uGain;
      if (normP < (uViewMode == 2 ? 0.004 : 0.012)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 0.0;
        return;
      }

      float intensity = clamp(pow(normP, 0.50), 0.0, 1.45);
      float sizeMult = 1.0;
      float alphaMult = 1.0;

      if (uViewMode == 1) {
        // Iso-Shell Contours: hollow nested probability wavefront shells!
        float b1 = abs(normP - 0.14);
        float b2 = abs(normP - 0.48);
        float b3 = abs(normP - 1.08);
        bool inShell = (b1 < 0.032) || (b2 < 0.075) || (b3 < 0.16);
        if (!inShell) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        sizeMult = 0.82;
        alphaMult = 1.32;
      } else if (uViewMode == 2) {
        // Crisp dense tomographic pixels
        sizeMult = 1.25;
        alphaMult = 1.38;
      }

      vec3 col;
      if (uViewMode == 3) {
        // Spinor Dipoles: vivid bipolar chiral polarization + caustic highlight
        float chi = (p01 - p23) / max(p, 1e-8);
        float sgn = smoothstep(-0.65, 0.65, chi);
        col = mix(uStops[0], uStops[3], sgn);
        sizeMult = 0.72 + abs(chi) * 0.75;
        alphaMult = 0.75 + abs(chi) * 0.55;
      } else if (uViewMode == 1) {
        // Color-code the 3 nested iso-shells distinctly while blending phase
        vec2 dom = (p01 >= p23) ? (dot(a.xy,a.xy) >= dot(a.zw,a.zw) ? a.xy : a.zw)
                                : (dot(b.xy,b.xy) >= dot(b.zw,b.zw) ? b.xy : b.zw);
        float ang = atan(dom.y, dom.x);
        vec3 phCol = sampleWheel((ang + 3.14159265) / 6.2831853);
        vec3 shellCol = (normP < 0.30) ? uStops[0] : ((normP < 0.78) ? uStops[2] : uStops[3]);
        col = mix(shellCol, phCol, 0.45);
      } else if (uColorMode == 0) {
        vec2 dom = (p01 >= p23) ? (dot(a.xy,a.xy) >= dot(a.zw,a.zw) ? a.xy : a.zw)
                                : (dot(b.xy,b.xy) >= dot(b.zw,b.zw) ? b.xy : b.zw);
        float ang = atan(dom.y, dom.x);
        col = sampleWheel((ang + 3.14159265) / 6.2831853);
      } else {
        float chi = (p01 - p23) / max(p, 1e-8);
        col = mix(uStops[0], uStops[3], chi * 0.5 + 0.5);
      }

      if (uLightTheme == 0) {
        col = mix(col, vec3(1.0), smoothstep(0.85, 1.35, intensity) * 0.45);
      } else {
        col = mix(col, col * 0.65, smoothstep(0.9, 1.35, intensity) * 0.25);
      }

      vec3 pos = vec3(nx - 0.5, ny - 0.5, nz - 0.5) * 1.32;
      vec4 clip = uMVP * vec4(pos, 1.0);
      gl_Position = clip;

      float invW = 1.0 / max(0.25, clip.w);
      gl_PointSize = clamp((uPointScale / fL) * (0.65 + intensity * 1.15) * sizeMult * invW, 1.8, 22.0);
      float alpha = (uLightTheme == 1)
        ? clamp(intensity * 0.72 * alphaMult, 0.06, 0.94)
        : clamp(intensity * 0.58 * alphaMult, 0.04, 0.92);
      vColor = vec4(col, alpha);
    }`;

    const FS_POINT_SOFT = `#version 300 es
    precision highp float;
    precision highp int;
    uniform int uLightTheme;
    uniform int uThemeKey; // 0=sys, 1=sci, 2=vertigo, 3=phosphor, 4=kintsugi
    in vec4 vColor;
    out vec4 fragColor;
    void main() {
      vec2 d = gl_PointCoord * 2.0 - 1.0;
      float r2 = dot(d, d);
      if (r2 > 1.0) discard;
      float r = sqrt(r2);
      if (uThemeKey == 1) {
        // Scientific crisp drafting disc
        float edge = 1.0 - smoothstep(0.75, 1.0, r);
        fragColor = vec4(vColor.rgb, vColor.a * edge);
      } else if (uThemeKey == 2) {
        // Vertigo specular cleanroom sphere with bright highlight core
        float edge = 1.0 - smoothstep(0.70, 1.0, r);
        float spec = exp(-dot(d + vec2(0.32, 0.32), d + vec2(0.32, 0.32)) * 9.0);
        vec3 col = mix(vColor.rgb, vec3(1.0), spec * 0.55);
        fragColor = vec4(col, vColor.a * edge);
      } else if (uLightTheme == 1) {
        // Sculpted optical-ink volumetric bead with subtle highlight core
        float falloff = pow(1.0 - r, 0.92);
        float spec = exp(-dot(d + vec2(0.28, 0.28), d + vec2(0.28, 0.28)) * 10.0);
        vec3 col = mix(vColor.rgb * 0.86, vec3(1.0), spec * 0.28);
        fragColor = vec4(col, min(1.0, vColor.a * 1.18) * falloff);
      } else {
        // Dark luminous quantum plasma with incandescent optical core
        float halo = exp(-r2 * 2.5);
        float core = exp(-r2 * 10.0);
        vec3 col = mix(vColor.rgb, vec3(0.95, 0.99, 1.0), core * 0.42);
        fragColor = vec4(col, vColor.a * (halo * 0.92 + core * 0.35));
      }
    }`;

    // --- Shader 3: General Dynamic 3D Point Cloud (Clifford, Exact 2^N, CPU fallback) ---
    const VS_CLOUD = `#version 300 es
    precision highp float;
    precision highp int;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec4 aColor;
    layout(location = 2) in float aSize;
    uniform mat4 uMVP;
    uniform float uDpr;
    out vec4 vColor;
    void main() {
      vec4 clip = uMVP * vec4(aPos, 1.0);
      gl_Position = clip;
      gl_PointSize = clamp(aSize * uDpr / max(0.3, clip.w), 2.0, 46.0);
      vColor = aColor;
    }`;

    // --- Shader 4: Crisp 3D Lines (Wireframe Box, Entanglement Web, 3D Bloch Spheres & Arrows) ---
    const VS_LINES = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec4 aColor;
    uniform mat4 uMVP;
    out vec4 vColor;
    void main() {
      gl_Position = uMVP * vec4(aPos, 1.0);
      vColor = aColor;
    }`;

    const FS_LINES = `#version 300 es
    precision highp float;
    in vec4 vColor;
    out vec4 fragColor;
    void main() { fragColor = vColor; }`;

    let progDiracStep, progDiracRender, progCloud, progLines;
    let vaoEmpty, vaoCloud, vboCloud, vaoLines, vboLines;

    function initWebGL() {
      if (!gl) {
        document.getElementById('fallback-banner').classList.remove('hidden');
        return false;
      }
      hasFloatFBO = !!gl.getExtension('EXT_color_buffer_float');
      app.gpuComputeReady = hasFloatFBO;

      progDiracStep = createProgram(VS_FULLSCREEN, FS_DIRAC_STEP);
      progDiracRender = createProgram(VS_DIRAC_RENDER, FS_POINT_SOFT);
      progCloud = createProgram(VS_CLOUD, FS_POINT_SOFT);
      progLines = createProgram(VS_LINES, FS_LINES);

      vaoEmpty = gl.createVertexArray();

      vaoCloud = gl.createVertexArray();
      vboCloud = gl.createBuffer();
      gl.bindVertexArray(vaoCloud);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboCloud);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);

      vaoLines = gl.createVertexArray();
      vboLines = gl.createBuffer();
      gl.bindVertexArray(vaoLines);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboLines);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);
      return true;
    }

    // =========================================================================
    // 4. ENGINE A: 3D DIRAC SPINOR QCA (GPU RGBA32F MRT + CPU FALLBACK)
    // =========================================================================

    const dirac = {
      L: 48,
      tileCols: 8,
      texW: 384,
      texH: 288,
      ping: 0,
      texA: [null, null],
      texB: [null, null],
      fbo: [null, null],
      // CPU fallback buffers
      cpuA: null,
      cpuB: null,
      cloudBuf: null
    };

    function createFloatTex(w, h, data) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data || null);
      return t;
    }

    function destroyDiracGPU() {
      for (let i = 0; i < 2; i++) {
        if (dirac.texA[i]) gl.deleteTexture(dirac.texA[i]);
        if (dirac.texB[i]) gl.deleteTexture(dirac.texB[i]);
        if (dirac.fbo[i]) gl.deleteFramebuffer(dirac.fbo[i]);
        dirac.texA[i] = dirac.texB[i] = dirac.fbo[i] = null;
      }
    }

    function initDirac(L) {
      dirac.L = L;
      app.diracL = L;
      const tileCols = Math.ceil(Math.sqrt(L));
      const tileRows = Math.ceil(L / tileCols);
      dirac.tileCols = tileCols;
      dirac.texW = tileCols * L;
      dirac.texH = tileRows * L;
      dirac.ping = 0;

      const N = L * L * L;
      const seed = app.seedKey;

      // Build initial normalized 3D spinor wavepacket(s)
      const dataA = new Float32Array(dirac.texW * dirac.texH * 4);
      const dataB = new Float32Array(dirac.texW * dirac.texH * 4);
      const cpuBuf = !hasFloatFBO ? new Float32Array(N * 8) : null;

      const half = (L - 1) * 0.5;
      const sig2 = Math.max(1.8, (L * 0.065) * (L * 0.065));
      let normSq = 0;

      const setCell = (x, y, z, r0, i0, r1, i1, r2, i2, r3, i3) => {
        normSq += r0*r0 + i0*i0 + r1*r1 + i1*i1 + r2*r2 + i2*i2 + r3*r3 + i3*i3;
        if (hasFloatFBO) {
          const tx = z % tileCols, ty = (z / tileCols) | 0;
          const o = ((ty * L + y) * dirac.texW + (tx * L + x)) * 4;
          dataA[o] = r0; dataA[o+1] = i0; dataA[o+2] = r1; dataA[o+3] = i1;
          dataB[o] = r2; dataB[o+1] = i2; dataB[o+2] = r3; dataB[o+3] = i3;
        } else {
          const o = ((z * L + y) * L + x) * 8;
          cpuBuf[o] = r0; cpuBuf[o+1] = i0; cpuBuf[o+2] = r1; cpuBuf[o+3] = i1;
          cpuBuf[o+4] = r2; cpuBuf[o+5] = i2; cpuBuf[o+6] = r3; cpuBuf[o+7] = i3;
        }
      };

      for (let z = 0; z < L; z++) {
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const dx = x - half, dy = y - half, dz = z - half;
            if (seed === 'center') {
              const g = Math.exp(-(dx*dx + dy*dy + dz*dz) / (2 * sig2));
              if (g > 1e-4) setCell(x, y, z, g, 0, 0, g * 0.7, g * 0.7, 0, 0, -g * 0.5);
            } else if (seed === 'collide') {
              const off = L * 0.2;
              const d1 = (dx + off)*(dx + off) + dy*dy + dz*dz;
              const d2 = (dx - off)*(dx - off) + dy*dy + dz*dz;
              const g1 = Math.exp(-d1 / (2 * sig2));
              const g2 = Math.exp(-d2 / (2 * sig2));
              if (g1 + g2 > 1e-4) {
                const ph1 = dx * 0.6, ph2 = -dx * 0.6;
                setCell(
                  x, y, z,
                  g1 * Math.cos(ph1), g1 * Math.sin(ph1),
                  g2 * Math.cos(ph2), g2 * Math.sin(ph2),
                  g1 * Math.cos(ph1 + 1.2) * 0.6, g1 * Math.sin(ph1 + 1.2) * 0.6,
                  g2 * Math.cos(ph2 - 1.2) * 0.6, g2 * Math.sin(ph2 - 1.2) * 0.6
                );
              }
            } else if (seed === 'ring') {
              const rad = L * 0.24;
              const rho = Math.hypot(dx, dy);
              const d = (rho - rad)*(rho - rad) + dz*dz;
              const g = Math.exp(-d / (2 * sig2 * 0.65));
              if (g > 1e-4) {
                const theta = Math.atan2(dy, dx);
                setCell(x, y, z, g * Math.cos(theta), g * Math.sin(theta), 0, g * 0.5, g * Math.cos(2*theta)*0.5, g * Math.sin(2*theta)*0.5, 0, 0);
              }
            } else {
              // 8-corner symmetric 3D pulse octahedron
              const q = L * 0.22;
              let g = 0;
              for (const sx of [-q, q]) for (const sy of [-q, q]) for (const sz of [-q, q]) {
                const d = (dx-sx)*(dx-sx) + (dy-sy)*(dy-sy) + (dz-sz)*(dz-sz);
                g += Math.exp(-d / (2 * sig2 * 0.5));
              }
              if (g > 1e-4) setCell(x, y, z, g, 0, g * 0.4, g * 0.4, 0, g * 0.6, -g * 0.3, 0);
            }
          }
        }
      }

      const invNorm = normSq > 1e-12 ? 1 / Math.sqrt(normSq) : 1;

      if (hasFloatFBO) {
        for (let i = 0; i < dataA.length; i++) { dataA[i] *= invNorm; dataB[i] *= invNorm; }
        destroyDiracGPU();
        dirac.texA[0] = createFloatTex(dirac.texW, dirac.texH, dataA);
        dirac.texB[0] = createFloatTex(dirac.texW, dirac.texH, dataB);
        dirac.texA[1] = createFloatTex(dirac.texW, dirac.texH, null);
        dirac.texB[1] = createFloatTex(dirac.texW, dirac.texH, null);
        let fboOK = true;
        for (let i = 0; i < 2; i++) {
          const fb = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dirac.texA[i], 0);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, dirac.texB[i], 0);
          gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) fboOK = false;
          dirac.fbo[i] = fb;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if (fboOK) {
          app.backendLabel = 'WebGL2 GPU';
        } else {
          // Graceful fallback to CPU Float32 Dirac if GPU MRT float FBO is incomplete
          destroyDiracGPU();
          hasFloatFBO = false;
          app.gpuComputeReady = false;
          initDirac(Math.min(L, 32));
          return;
        }
      } else {
        for (let i = 0; i < cpuBuf.length; i++) cpuBuf[i] *= invNorm;
        dirac.cpuA = cpuBuf;
        dirac.cpuB = new Float32Array(N * 8);
        dirac.cloudBuf = new Float32Array(N * 8);
        app.backendLabel = 'Float32 CPU';
      }
      app.stepCount = 0;
    }

    function stepDiracGPU(dir) {
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(progDiracStep);
      gl.bindVertexArray(vaoEmpty);
      gl.viewport(0, 0, dirac.texW, dirac.texH);

      const uTexA = gl.getUniformLocation(progDiracStep, 'uTexA');
      const uTexB = gl.getUniformLocation(progDiracStep, 'uTexB');
      gl.uniform1i(uTexA, 0);
      gl.uniform1i(uTexB, 1);
      gl.uniform1i(gl.getUniformLocation(progDiracStep, 'uL'), dirac.L);
      gl.uniform1i(gl.getUniformLocation(progDiracStep, 'uTileCols'), dirac.tileCols);
      gl.uniform1i(gl.getUniformLocation(progDiracStep, 'uDir'), dir);
      gl.uniform1f(gl.getUniformLocation(progDiracStep, 'uKerr'), app.diracKerr);
      gl.uniform1f(gl.getUniformLocation(progDiracStep, 'uTrap'), app.diracTrap);

      const uAxis = gl.getUniformLocation(progDiracStep, 'uAxis');
      const uCos = gl.getUniformLocation(progDiracStep, 'uCos');
      const uSin = gl.getUniformLocation(progDiracStep, 'uSin');

      const axes = dir > 0 ? [0, 1, 2] : [2, 1, 0];
      const angles = [0.74, 0.74, app.diracMass];

      for (let k = 0; k < 3; k++) {
        const ax = axes[k];
        const src = dirac.ping;
        const dst = 1 - src;
        gl.bindFramebuffer(gl.FRAMEBUFFER, dirac.fbo[dst]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dirac.texA[src]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dirac.texB[src]);
        gl.uniform1i(uAxis, ax);
        gl.uniform1f(uCos, Math.cos(angles[ax]));
        gl.uniform1f(uSin, Math.sin(angles[ax]));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        dirac.ping = dst;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function stepDiracCPU(dir) {
      const L = dirac.L, L2 = L * L;
      const axes = dir > 0 ? [0, 1, 2] : [2, 1, 0];
      const angles = [0.74, 0.74, app.diracMass];
      for (let k = 0; k < 3; k++) {
        const ax = axes[k];
        const src = dirac.cpuA, dst = dirac.cpuB;
        const c = Math.cos(angles[ax] * dir), s = Math.sin(angles[ax] * dir);
        for (let z = 0; z < L; z++) {
          const zOff = z * L2;
          const zp = ((z + 1) % L) * L2, zm = ((z + L - 1) % L) * L2;
          for (let y = 0; y < L; y++) {
            const yOff = y * L;
            const yp = ((y + 1) % L) * L, ym = ((y + L - 1) % L) * L;
            for (let x = 0; x < L; x++) {
              const o = (zOff + yOff + x) << 3;
              if (dir > 0) {
                const r0=src[o],i0=src[o+1], r1=src[o+2],i1=src[o+3], r2=src[o+4],i2=src[o+5], r3=src[o+6],i3=src[o+7];
                if (ax === 0) {
                  const pP = (zOff + yOff + ((x+1)%L)) << 3, pM = (zOff + yOff + ((x+L-1)%L)) << 3;
                  dst[pP]=c*r0-s*i1; dst[pP+1]=c*i0+s*r1; dst[pP+4]=c*r2-s*i3; dst[pP+5]=c*i2+s*r3;
                  dst[pM+2]=c*r1-s*i0; dst[pM+3]=c*i1+s*r0; dst[pM+6]=c*r3-s*i2; dst[pM+7]=c*i3+s*r2;
                } else if (ax === 1) {
                  const pP = (zOff + yp + x) << 3, pM = (zOff + ym + x) << 3;
                  dst[pP]=c*r0-s*i2; dst[pP+1]=c*i0+s*r2; dst[pP+6]=c*r3-s*i1; dst[pP+7]=c*i3+s*r1;
                  dst[pM+2]=c*r1-s*i3; dst[pM+3]=c*i1+s*r3; dst[pM+4]=c*r2-s*i0; dst[pM+5]=c*i2+s*r0;
                } else {
                  const pP = (zp + yOff + x) << 3, pM = (zm + yOff + x) << 3;
                  dst[pP]=c*r0-s*i3; dst[pP+1]=c*i0+s*r3; dst[pP+2]=c*r1-s*i2; dst[pP+3]=c*i1+s*r2;
                  dst[pM+4]=c*r2-s*i1; dst[pM+5]=c*i2+s*r1; dst[pM+6]=c*r3-s*i0; dst[pM+7]=c*i3+s*r0;
                }
              } else {
                let r0,i0,r1,i1,r2,i2,r3,i3;
                if (ax === 0) {
                  const pP = (zOff + yOff + ((x+1)%L)) << 3, pM = (zOff + yOff + ((x+L-1)%L)) << 3;
                  r0=src[pP]; i0=src[pP+1]; r2=src[pP+4]; i2=src[pP+5];
                  r1=src[pM+2]; i1=src[pM+3]; r3=src[pM+6]; i3=src[pM+7];
                  dst[o]=c*r0-s*i1; dst[o+1]=c*i0+s*r1; dst[o+2]=c*r1-s*i0; dst[o+3]=c*i1+s*r0;
                  dst[o+4]=c*r2-s*i3; dst[o+5]=c*i2+s*r3; dst[o+6]=c*r3-s*i2; dst[o+7]=c*i3+s*r2;
                } else if (ax === 1) {
                  const pP = (zOff + yp + x) << 3, pM = (zOff + ym + x) << 3;
                  r0=src[pP]; i0=src[pP+1]; r3=src[pP+6]; i3=src[pP+7];
                  r1=src[pM+2]; i1=src[pM+3]; r2=src[pM+4]; i2=src[pM+5];
                  dst[o]=c*r0-s*i2; dst[o+1]=c*i0+s*r2; dst[o+4]=c*r2-s*i0; dst[o+5]=c*i2+s*r0;
                  dst[o+6]=c*r3-s*i1; dst[o+7]=c*i3+s*r1; dst[o+2]=c*r1-s*i3; dst[o+3]=c*i1+s*r3;
                } else {
                  const pP = (zp + yOff + x) << 3, pM = (zm + yOff + x) << 3;
                  r0=src[pP]; i0=src[pP+1]; r1=src[pP+2]; i1=src[pP+3];
                  r2=src[pM+4]; i2=src[pM+5]; r3=src[pM+6]; i3=src[pM+7];
                  dst[o]=c*r0-s*i3; dst[o+1]=c*i0+s*r3; dst[o+6]=c*r3-s*i0; dst[o+7]=c*i3+s*r0;
                  dst[o+2]=c*r1-s*i2; dst[o+3]=c*i1+s*r2; dst[o+4]=c*r2-s*i1; dst[o+5]=c*i2+s*r1;
                }
              }
            }
          }
        }
        dirac.cpuA = dst; dirac.cpuB = src;
      }
    }

    // =========================================================================
    // 5. ENGINE B: 3D CLIFFORD / STABILIZER ENTANGLEMENT QCA (UP TO 1,728 QUBITS!)
    // =========================================================================

    const cliff = {
      L: 10, N: 1000, words: 32,
      colX: null, colZ: null,
      bondsEven: null, bondsOdd: null, edges: null,
      entFlags: null, weights: null,
      entangledCount: 0, maxWeight: 1,
      pointBuf: null, lineBuf: null
    };

    function popcount32(x) {
      x = x - ((x >>> 1) & 0x55555555);
      x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
      return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
    }

    function initClifford(L) {
      const N = L * L * L;
      const words = (N + 31) >>> 5;
      cliff.L = L; cliff.N = N; cliff.words = words;
      app.cliffordL = L;
      cliff.colX = new Uint32Array(N * words);
      cliff.colZ = new Uint32Array(N * words);
      cliff.entFlags = new Uint8Array(N);
      cliff.weights = new Uint16Array(N);
      cliff.pointBuf = new Float32Array(N * 8);
      cliff.lineBuf = new Float32Array(N * 26 * 7);

      for (let i = 0; i < N; i++) cliff.colZ[i * words + (i >>> 5)] = 1 << (i & 31);

      const setPlus = (x, y, z) => {
        const i = ((z + L) % L) * L * L + ((y + L) % L) * L + ((x + L) % L);
        cliff.colZ[i * words + (i >>> 5)] = 0;
        cliff.colX[i * words + (i >>> 5)] = 1 << (i & 31);
      };
      const cIdx = (x, y, z) => ((z + L) % L) * L * L + ((y + L) % L) * L + ((x + L) % L);
      const cCNOT = (c, t) => {
        const oc = c * words, ot = t * words;
        for (let w = 0; w < words; w++) { cliff.colX[ot+w] ^= cliff.colX[oc+w]; cliff.colZ[oc+w] ^= cliff.colZ[ot+w]; }
      };
      const seedBell3D = (x, y, z) => {
        const a = cIdx(x, y, z), b = cIdx(x + 1, y, z);
        setPlus(x, y, z);
        cCNOT(a, b);
      };

      const m = L >> 1;
      if (app.cliffordRule === 'gliders3d') {
        if (app.seedKey === 'center') {
          seedBell3D(m, m, m);
        } else if (app.seedKey === 'collide') {
          seedBell3D(Math.max(0, m - 2), m, m);
          seedBell3D(Math.min(L - 2, m + 2), m + 1, m + 1);
        } else if (app.seedKey === 'ring') {
          seedBell3D(m - 2, m, m); seedBell3D(m + 2, m, m);
          seedBell3D(m, m - 2, m + 1); seedBell3D(m, m + 2, m - 1);
        } else {
          seedBell3D(m, m, m); seedBell3D(m - 2, m - 2, m - 2); seedBell3D(m + 1, m + 1, m + 1);
        }
      } else {
        if (app.seedKey === 'center') {
          setPlus(m, m, m);
        } else if (app.seedKey === 'collide') {
          setPlus(Math.max(1, m - 2), m, m);
          setPlus(Math.min(L - 2, m + 2), m, m);
        } else if (app.seedKey === 'ring') {
          setPlus(m - 1, m, m); setPlus(m + 1, m, m);
          setPlus(m, m - 1, m); setPlus(m, m + 1, m);
        } else {
          setPlus(m, m, m);
          setPlus(m - 1, m - 1, m - 1);
          setPlus(m + 1, m + 1, m + 1);
        }
      }

      // Precompute 3D checkerboard CNOT layers & unique rendering edges
      const even = [], odd = [], edges = [];
      for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        const a = (z * L + y) * L + x;
        if (x + 1 < L) edges.push(a, a + 1);
        if (y + 1 < L) edges.push(a, a + L);
        if (z + 1 < L) edges.push(a, a + L * L);
        const targetArr = ((x + y + z) & 1) === 0 ? even : odd;
        targetArr.push(a, (z*L + y)*L + ((x+1)%L));
        targetArr.push(a, (z*L + y)*L + ((x+L-1)%L));
        targetArr.push(a, (z*L + ((y+1)%L))*L + x);
        targetArr.push(a, (z*L + ((y+L-1)%L))*L + x);
        targetArr.push(a, (((z+1)%L)*L + y)*L + x);
        targetArr.push(a, (((z+L-1)%L)*L + y)*L + x);
      }
      cliff.bondsEven = new Int32Array(even);
      cliff.bondsOdd = new Int32Array(odd);
      cliff.edges = new Int32Array(edges);
      app.stepCount = 0;
      app.backendLabel = 'Bit-Packed CPU';
      analyzeClifford();
    }

    function applyCNOTLayer(bonds, rev) {
      const { colX, colZ, words } = cliff;
      const len = bonds.length;
      if (!rev) {
        for (let i = 0; i < len; i += 2) {
          const oa = bonds[i] * words, ob = bonds[i+1] * words;
          for (let w = 0; w < words; w++) {
            colX[ob + w] ^= colX[oa + w];
            colZ[oa + w] ^= colZ[ob + w];
          }
        }
      } else {
        for (let i = len - 2; i >= 0; i -= 2) {
          const oa = bonds[i] * words, ob = bonds[i+1] * words;
          for (let w = 0; w < words; w++) {
            colX[ob + w] ^= colX[oa + w];
            colZ[oa + w] ^= colZ[ob + w];
          }
        }
      }
    }

    function applyCZAll() {
      const { colX, colZ, edges, words } = cliff;
      for (let i = 0; i < edges.length; i += 2) {
        const oa = edges[i] * words, ob = edges[i+1] * words;
        for (let w = 0; w < words; w++) {
          const xa = colX[oa + w], xb = colX[ob + w];
          colZ[oa + w] ^= xb;
          colZ[ob + w] ^= xa;
        }
      }
    }

    function applySAll() {
      const { colX, colZ } = cliff;
      for (let i = 0; i < colX.length; i++) colZ[i] ^= colX[i];
    }

    function applyHLayer(parity) {
      const { L, colX, colZ, words } = cliff;
      for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (((x + y + z) & 1) !== parity) continue;
        const o = ((z * L + y) * L + x) * words;
        for (let w = 0; w < words; w++) {
          const tmp = colX[o + w]; colX[o + w] = colZ[o + w]; colZ[o + w] = tmp;
        }
      }
    }

    function stepClifford(dir) {
      if (app.cliffordRule === 'gliders3d') {
        // Vacuum-preserving 3D Margolus 2x2x2 Quantum Billiards / Gliders!
        const { L, colX, colZ, words } = cliff;
        const cIdx = (x, y, z) => ((z + L) % L) * L * L + ((y + L) % L) * L + ((x + L) % L);
        const cz = (a, b) => {
          const oa = a * words, ob = b * words;
          for (let w = 0; w < words; w++) { colZ[oa+w] ^= colX[ob+w]; colZ[ob+w] ^= colX[oa+w]; }
        };
        const cx = (c, t) => {
          const oc = c * words, ot = t * words;
          for (let w = 0; w < words; w++) { colX[ot+w] ^= colX[oc+w]; colZ[oc+w] ^= colZ[ot+w]; }
        };
        const sw = (a, b) => {
          const oa = a * words, ob = b * words;
          for (let w = 0; w < words; w++) {
            let t = colX[oa+w]; colX[oa+w] = colX[ob+w]; colX[ob+w] = t;
            t = colZ[oa+w]; colZ[oa+w] = colZ[ob+w]; colZ[ob+w] = t;
          }
        };
        const pass = (off, inv) => {
          for (let z = off; z < L; z += 2) for (let y = off; y < L; y += 2) for (let x = off; x < L; x += 2) {
            const p000 = cIdx(x, y, z),     p100 = cIdx(x+1, y, z);
            const p010 = cIdx(x, y+1, z),   p110 = cIdx(x+1, y+1, z);
            const p001 = cIdx(x, y, z+1),   p101 = cIdx(x+1, y, z+1);
            const p011 = cIdx(x, y+1, z+1), p111 = cIdx(x+1, y+1, z+1);
            if (!inv) {
              cz(p000, p100); cz(p011, p111);
              cx(p000, p010); cx(p111, p101);
              sw(p000, p111); sw(p100, p011); sw(p010, p101); sw(p110, p001);
            } else {
              sw(p110, p001); sw(p010, p101); sw(p100, p011); sw(p000, p111);
              cx(p111, p101); cx(p000, p010);
              cz(p011, p111); cz(p000, p100);
            }
          }
        };
        if (dir > 0) { pass(0, false); pass(1, false); }
        else { pass(1, true); pass(0, true); }
      } else if (app.cliffordRule === 'fractal') {
        if (dir > 0) {
          applyCNOTLayer(cliff.bondsEven, false);
          applySAll();
          applyCNOTLayer(cliff.bondsOdd, false);
        } else {
          applyCNOTLayer(cliff.bondsOdd, true);
          applySAll();
          applyCNOTLayer(cliff.bondsEven, true);
        }
      } else {
        // 3D Cluster-Wave CZ + checkerboard H
        if (dir > 0) {
          applyCZAll();
          applyHLayer(0);
          applyCZAll();
          applyHLayer(1);
        } else {
          applyHLayer(1);
          applyCZAll();
          applyHLayer(0);
          applyCZAll();
        }
      }
      analyzeClifford();
    }

    function analyzeClifford() {
      const { N, words, colX, colZ, entFlags, weights } = cliff;
      let entCount = 0, maxW = 1;
      for (let q = 0; q < N; q++) {
        const o = q * words;
        let hasX = 0, hasZ = 0, diff = 0, wSum = 0;
        for (let w = 0; w < words; w++) {
          const xv = colX[o + w], zv = colZ[o + w];
          hasX |= xv; hasZ |= zv; diff |= (xv ^ zv);
          const u = xv | zv;
          if (u) wSum += popcount32(u);
        }
        const isEnt = (hasX !== 0 && hasZ !== 0 && diff !== 0) ? 1 : 0;
        entFlags[q] = isEnt;
        weights[q] = wSum;
        if (isEnt) entCount++;
        if (wSum > maxW) maxW = wSum;
      }
      cliff.entangledCount = entCount;
      cliff.maxWeight = maxW;
    }

    // =========================================================================
    // 6. ENGINE C: EXACT 2^N FULL NON-CLIFFORD MANY-BODY 3D QUBIT CRYSTAL
    // =========================================================================

    const exact = {
      dims: [4, 2, 2], N: 16, dim: 65536,
      re: null, im: null,
      preCollapse: null,
      sites: [],       // [{x, y, z, pos:[px,py,pz], parity, tMask, nbrMask}]
      edges: [],       // [[i, j]]
      bloch: [],       // [{rx, ry, rz, r, p1, S}]
      edgeCorr: [],    // correlation strength per 3D edge
      meanS: 0, ipr: 1,
      pointBuf: null, lineBuf: null
    };

    function initExact(dims) {
      const [Lx, Ly, Lz] = dims;
      const N = Lx * Ly * Lz;
      const dim = 1 << N;
      exact.dims = dims; exact.N = N; exact.dim = dim;
      app.exactDims = dims;
      exact.re = new Float32Array(dim);
      exact.im = new Float32Array(dim);
      exact.preCollapse = null;
      updateUndoUI();

      // Build 3D coordinates & 6-neighbor bitmasks
      const sites = [];
      const edges = [];
      const maxD = Math.max(Lx, Ly, Lz);
      const scale = 1.15 / Math.max(1, maxD - 1);
      for (let z = 0; z < Lz; z++) for (let y = 0; y < Ly; y++) for (let x = 0; x < Lx; x++) {
        const i = (z * Ly + y) * Lx + x;
        let nbrMask = 0;
        const addNbr = (nx, ny, nz) => {
          const j = (nz * Ly + ny) * Lx + nx;
          if (j !== i) nbrMask |= (1 << j);
        };
        if (Lx > 1) {
          if (x + 1 < Lx) addNbr(x + 1, y, z); else if ((Lx & 1) === 0) addNbr(0, y, z);
          if (x > 0) addNbr(x - 1, y, z); else if ((Lx & 1) === 0) addNbr(Lx - 1, y, z);
        }
        if (Ly > 1) {
          if (y + 1 < Ly) addNbr(x, y + 1, z); else if ((Ly & 1) === 0) addNbr(x, 0, z);
          if (y > 0) addNbr(x, y - 1, z); else if ((Ly & 1) === 0) addNbr(x, Ly - 1, z);
        }
        if (Lz > 1) {
          if (z + 1 < Lz) addNbr(x, y, z + 1); else if ((Lz & 1) === 0) addNbr(x, y, 0);
          if (z > 0) addNbr(x, y, z - 1); else if ((Lz & 1) === 0) addNbr(x, y, Lz - 1);
        }
        if (x + 1 < Lx) edges.push([i, i + 1]);
        if (y + 1 < Ly) edges.push([i, i + Lx]);
        if (z + 1 < Lz) edges.push([i, i + Lx * Ly]);
        sites.push({
          x, y, z,
          pos: [(x - (Lx - 1)*0.5) * scale, (y - (Ly - 1)*0.5) * scale, (z - (Lz - 1)*0.5) * scale],
          parity: (x + y + z) & 1,
          tMask: 1 << i,
          nbrMask
        });
      }
      exact.sites = sites;
      exact.edges = edges;
      exact.bloch = new Array(N);
      exact.edgeCorr = new Float32Array(edges.length);
      exact.pointBuf = new Float32Array(Math.max(N * 4, 4096) * 8);
      exact.lineBuf = new Float32Array((N * 96 + edges.length * 28 + 1200) * 7);

      // Initial state (3D Neel checkerboard when running PXP Scars or Floquet Time Crystal!)
      const mid = ((Lz >> 1) * Ly + (Ly >> 1)) * Lx + (Lx >> 1);
      if (app.exactRule === 'pxp3d' || app.exactRule === 'dtc3d') {
        let mask = 0;
        for (let i = 0; i < N; i++) if (sites[i].parity === 0) mask |= (1 << i);
        exact.re[mask] = 1;
      } else if (app.seedKey === 'center') {
        exact.re[1 << mid] = 1;
      } else if (app.seedKey === 'collide') {
        exact.re[(1 << 0) | (1 << (N - 1))] = 1;
      } else if (app.seedKey === 'ring') {
        const s2 = Math.SQRT1_2;
        exact.re[0] = s2;
        exact.re[(1 << mid) | (1 << ((mid + 1) % N))] = s2;
      } else {
        let mask = 0;
        for (let i = 0; i < N; i += 2) mask |= (1 << i);
        exact.re[mask] = 1;
      }

      app.stepCount = 0;
      app.backendLabel = 'Float32 Butterfly';
      analyzeExact();
    }

    function stepExact(dir) {
      const { N, dim, re, im, sites, edges } = exact;
      const invS2 = Math.SQRT1_2;

      if (app.exactRule === 'pxp3d') {
        // Exact 3D Rydberg-Blockade PXP Quantum Many-Body Scars (even/odd 3D checkerboard -> strictly unitary!)
        const th = 0.72 * dir;
        const c = Math.cos(th * 0.5), s = Math.sin(th * 0.5);
        const order = dir > 0 ? [0, 1] : [1, 0];
        for (let pIdx = 0; pIdx < 2; pIdx++) {
          const p = order[pIdx];
          for (let q = 0; q < N; q++) {
            const st = sites[q];
            if (st.parity !== p) continue;
            const step = st.tMask, stride = step << 1, nMask = st.nbrMask;
            for (let base = 0; base < dim; base += stride) {
              const end = base + step;
              for (let x = base; x < end; x++) {
                if ((x & nMask) !== 0) continue; // Blockade: rotate ONLY if all 3D neighbors are |0>!
                const y = x | step;
                const ar = re[x], ai = im[x], br = re[y], bi = im[y];
                re[x] = c * ar + s * bi; im[x] = c * ai - s * br;
                re[y] = c * br + s * ai; im[y] = c * bi - s * ar;
              }
            }
          }
        }
      } else if (app.exactRule === 'dtc3d') {
        // Exact 3D Floquet Discrete Time Crystal: MBL-stabilized subharmonic period-2 phase locking!
        const applyZZField = (sgn) => {
          const J = 0.76 * sgn;
          const cp = Math.cos(J), sp = Math.sin(J);
          for (let e = 0; e < edges.length; e++) {
            const ab = 1 << edges[e][0], bb = 1 << edges[e][1];
            for (let x = 0; x < dim; x++) {
              const same = (((x & ab) !== 0) === ((x & bb) !== 0));
              const r = re[x], m = im[x];
              if (same) { re[x] = r*cp + m*sp; im[x] = m*cp - r*sp; }
              else { re[x] = r*cp - m*sp; im[x] = m*cp + r*sp; }
            }
          }
          for (let q = 0; q < N; q++) {
            const hz = (0.4 + 1.3 * (((Math.sin(q * 12.9898) * 43758.5453) % 1 + 1) * 0.5)) * sgn;
            const c = Math.cos(hz * 0.5), s = Math.sin(hz * 0.5), bit = 1 << q;
            for (let x = 0; x < dim; x++) {
              const r = re[x], m = im[x];
              if (x & bit) { re[x] = r*c - m*s; im[x] = m*c + r*s; }
              else { re[x] = r*c + m*s; im[x] = m*c - r*s; }
            }
          }
        };
        const applyFlip = (sgn) => {
          const th = Math.PI * 0.93 * sgn;
          const c = Math.cos(th * 0.5), s = Math.sin(th * 0.5);
          for (let q = 0; q < N; q++) {
            const step = 1 << q, stride = step << 1;
            for (let base = 0; base < dim; base += stride) {
              const end = base + step;
              for (let x = base; x < end; x++) {
                const y = x | step;
                const ar = re[x], ai = im[x], br = re[y], bi = im[y];
                re[x] = c * ar + s * bi; im[x] = c * ai - s * br;
                re[y] = c * br + s * ai; im[y] = c * bi - s * ar;
              }
            }
          }
        };
        if (dir > 0) { applyZZField(1); applyFlip(1); }
        else { applyFlip(-1); applyZZField(-1); }
      } else if (app.exactRule === 'goldilocks3d') {
        // Strictly unitary 3D Goldilocks Controlled-Hadamard (H = H†, reversed order on U†)
        const order = dir > 0 ? [0, 1] : [1, 0];
        for (let pIdx = 0; pIdx < 2; pIdx++) {
          const p = order[pIdx];
          for (let qIdx = 0; qIdx < N; qIdx++) {
            const q = dir > 0 ? qIdx : (N - 1 - qIdx);
            const s = sites[q];
            if (s.parity !== p) continue;
            const step = s.tMask, stride = step << 1, nMask = s.nbrMask;
            for (let base = 0; base < dim; base += stride) {
              const end = base + step;
              for (let x = base; x < end; x++) {
                if ((x & nMask) === 0) continue;
                const y = x | step;
                const ar = re[x], ai = im[x], br = re[y], bi = im[y];
                re[x] = (ar + br) * invS2; im[x] = (ai + bi) * invS2;
                re[y] = (ar - br) * invS2; im[y] = (ai - bi) * invS2;
              }
            }
          }
        }
      } else {
        // 3D Kicked Ising: CZ on all 3D edges + local Rx(0.42pi) Rz(0.25pi) kick!
        const applyCZ3D = () => {
          const eMasks = edges.map(e => (1 << e[0]) | (1 << e[1]));
          const eLen = eMasks.length;
          for (let x = 0; x < dim; x++) {
            let parity = 0;
            for (let k = 0; k < eLen; k++) if ((x & eMasks[k]) === eMasks[k]) parity ^= 1;
            if (parity) { re[x] = -re[x]; im[x] = -im[x]; }
          }
        };
        const applyKick = (sign) => {
          const ct = Math.cos(0.21 * Math.PI), st = Math.sin(0.21 * Math.PI) * sign;
          const ch = Math.cos(0.125 * Math.PI), sh = Math.sin(0.125 * Math.PI) * sign;
          // Forward: Rx*Rz, Inverse: Rz†*Rx†
          let u00r, u00i, u01r, u01i, u10r, u10i, u11r, u11i;
          if (sign > 0) {
            u00r = ct*ch; u00i = -ct*sh; u01r = st*sh; u01i = -st*ch;
            u10r = -st*sh; u10i = -st*ch; u11r = ct*ch; u11i = ct*sh;
          } else {
            // Exact conjugate transpose of forward matrix
            const s = Math.sin(0.21 * Math.PI), h = Math.sin(0.125 * Math.PI);
            u00r = ct*ch; u00i = ct*h; u01r = -s*h; u01i = s*ch;
            u10r = s*h; u10i = s*ch; u11r = ct*ch; u11i = -ct*h;
          }
          for (let q = 0; q < N; q++) {
            const step = 1 << q, stride = step << 1;
            for (let base = 0; base < dim; base += stride) {
              const end = base + step;
              for (let x = base; x < end; x++) {
                const y = x | step;
                const ar = re[x], ai = im[x], br = re[y], bi = im[y];
                re[x] = (u00r*ar - u00i*ai) + (u01r*br - u01i*bi);
                im[x] = (u00r*ai + u00i*ar) + (u01r*bi + u01i*br);
                re[y] = (u10r*ar - u10i*ai) + (u11r*br - u11i*bi);
                im[y] = (u10r*ai + u10i*ar) + (u11r*bi + u11i*br);
              }
            }
          }
        };
        if (dir > 0) { applyCZ3D(); applyKick(1); }
        else { applyKick(-1); applyCZ3D(); }
      }
      analyzeExact();
    }

    function analyzeExact() {
      const { N, dim, re, im, edges } = exact;
      let sumS = 0, p4 = 0, normSq = 0;
      for (let x = 0; x < dim; x++) {
        const p = re[x]*re[x] + im[x]*im[x];
        normSq += p; p4 += p * p;
      }
      exact.ipr = p4 > 1e-14 ? (normSq * normSq) / p4 : 1;

      for (let q = 0; q < N; q++) {
        const step = 1 << q, stride = step << 1;
        let r00 = 0, r11 = 0, r01r = 0, r01i = 0;
        for (let base = 0; base < dim; base += stride) {
          const end = base + step;
          for (let x = base; x < end; x++) {
            const y = x | step;
            const ar = re[x], ai = im[x], br = re[y], bi = im[y];
            r00 += ar*ar + ai*ai; r11 += br*br + bi*bi;
            r01r += ar*br + ai*bi; r01i += ai*br - ar*bi;
          }
        }
        const rx = 2 * r01r, ry = -2 * r01i, rz = r00 - r11;
        const r = Math.min(1, Math.hypot(rx, ry, rz));
        const lp = Math.max(0, 0.5 * (1 + r)), lm = Math.max(0, 0.5 * (1 - r));
        const S = (lp > 1e-10 ? -lp * Math.log2(lp) : 0) + (lm > 1e-10 ? -lm * Math.log2(lm) : 0);
        sumS += S;
        exact.bloch[q] = { rx, ry, rz, r, p1: r11, S };
      }
      exact.meanS = sumS / N;

      // Exact connected ZZ + XX correlation across all 3D lattice edges
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        const ma = 1 << a, mb = 1 << b;
        let zz = 0, xx = 0;
        for (let x = 0; x < dim; x++) {
          const p = re[x]*re[x] + im[x]*im[x];
          const sa = (x & ma) ? -1 : 1;
          const sb = (x & mb) ? -1 : 1;
          zz += sa * sb * p;
          const y = x ^ ma ^ mb;
          xx += re[x] * re[y] + im[x] * im[y];
        }
        const cZZ = Math.abs(zz - exact.bloch[a].rz * exact.bloch[b].rz);
        const cXX = Math.abs(xx - exact.bloch[a].rx * exact.bloch[b].rx);
        exact.edgeCorr[e] = Math.min(1, cZZ + cXX);
      }
    }

    function measureExactQubit(q) {
      const { dim, re, im } = exact;
      exact.preCollapse = { re: new Float32Array(re), im: new Float32Array(im) };
      const p1 = exact.bloch[q].p1;
      const outcome = Math.random() < p1 ? 1 : 0;
      const prob = outcome ? p1 : (1 - p1);
      const invS = prob > 1e-12 ? 1 / Math.sqrt(prob) : 1;
      const mask = 1 << q;
      for (let x = 0; x < dim; x++) {
        if (((x & mask) ? 1 : 0) !== outcome) { re[x] = 0; im[x] = 0; }
        else { re[x] *= invS; im[x] *= invS; }
      }
      analyzeExact();
      updateUndoUI();
      document.getElementById('viewport-hint').textContent = `Measured q${q} → |${outcome}⟩ · Click ↶ Undo to restore entangled crystal`;
    }

    function undoExactCollapse() {
      if (!exact.preCollapse) return;
      exact.re.set(exact.preCollapse.re);
      exact.im.set(exact.preCollapse.im);
      exact.preCollapse = null;
      analyzeExact();
      updateUndoUI();
      document.getElementById('viewport-hint').textContent = 'Restored entangled 3D crystal · Click any Bloch sphere to measure';
    }

    // =========================================================================
    // 7. WEBGL2 3D RENDERING PIPELINE (Bounding Cube + All 3 Quantum Engines)
    // =========================================================================

    function pushLine(buf, offset, x1, y1, z1, x2, y2, z2, r, g, b, a) {
      buf[offset] = x1; buf[offset+1] = y1; buf[offset+2] = z1;
      buf[offset+3] = r; buf[offset+4] = g; buf[offset+5] = b; buf[offset+6] = a;
      buf[offset+7] = x2; buf[offset+8] = y2; buf[offset+9] = z2;
      buf[offset+10] = r; buf[offset+11] = g; buf[offset+12] = b; buf[offset+13] = a;
      return offset + 14;
    }

    const cubeWireBuf = new Float32Array(15 * 2 * 7);
    function drawBoundingBox(pal) {
      const s = 0.67;
      const [wr, wg, wb, wa] = pal.wire;
      let o = 0;
      const pts = [
        [-s,-s,-s],[s,-s,-s],[s,s,-s],[-s,s,-s],
        [-s,-s, s],[s,-s, s],[s,s, s],[-s,s, s]
      ];
      const idx = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      for (const [i, j] of idx) {
        o = pushLine(cubeWireBuf, o, pts[i][0],pts[i][1],pts[i][2], pts[j][0],pts[j][1],pts[j][2], wr,wg,wb,wa);
      }
      // Subtle slice plane perimeter when slicing
      if (app.slice < 0.99 && app.engine !== 'exact') {
        const sz = (app.slice - 0.5) * 1.32;
        const [ar, ag, ab] = pal.accent;
        o = pushLine(cubeWireBuf, o, -s,-s,sz, s,-s,sz, ar,ag,ab, 0.55);
        o = pushLine(cubeWireBuf, o,  s,-s,sz, s, s,sz, ar,ag,ab, 0.55);
        o = pushLine(cubeWireBuf, o,  s, s,sz,-s, s,sz, ar,ag,ab, 0.55);
      }
      gl.useProgram(progLines);
      gl.uniformMatrix4fv(gl.getUniformLocation(progLines, 'uMVP'), false, app.mvp);
      gl.bindVertexArray(vaoLines);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboLines);
      gl.bufferData(gl.ARRAY_BUFFER, cubeWireBuf.subarray(0, o), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, o / 7);
    }

    function pushWireCube(buf, lo, cx, cy, cz, half, r, g, b, a) {
      const x0 = cx - half, x1 = cx + half, y0 = cy - half, y1 = cy + half, z0 = cz - half, z1 = cz + half;
      lo = pushLine(buf, lo, x0,y0,z0, x1,y0,z0, r,g,b,a);
      lo = pushLine(buf, lo, x1,y0,z0, x1,y1,z0, r,g,b,a);
      lo = pushLine(buf, lo, x1,y1,z0, x0,y1,z0, r,g,b,a);
      lo = pushLine(buf, lo, x0,y1,z0, x0,y0,z0, r,g,b,a);
      lo = pushLine(buf, lo, x0,y0,z1, x1,y0,z1, r,g,b,a);
      lo = pushLine(buf, lo, x1,y0,z1, x1,y1,z1, r,g,b,a);
      lo = pushLine(buf, lo, x1,y1,z1, x0,y1,z1, r,g,b,a);
      lo = pushLine(buf, lo, x0,y1,z1, x0,y0,z1, r,g,b,a);
      lo = pushLine(buf, lo, x0,y0,z0, x0,y0,z1, r,g,b,a);
      lo = pushLine(buf, lo, x1,y0,z0, x1,y0,z1, r,g,b,a);
      lo = pushLine(buf, lo, x1,y1,z0, x1,y1,z1, r,g,b,a);
      lo = pushLine(buf, lo, x0,y1,z0, x0,y1,z1, r,g,b,a);
      return lo;
    }

    function flushLines(buf, lo) {
      if (lo <= 0) return;
      gl.useProgram(progLines);
      gl.uniformMatrix4fv(gl.getUniformLocation(progLines, 'uMVP'), false, app.mvp);
      gl.bindVertexArray(vaoLines);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboLines);
      gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, lo), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, lo / 7);
    }

    function getExactSitePos(i) {
      if (app.exactView === 'globe') {
        const N = exact.N;
        const y = 1 - (2 * (i + 0.5)) / N;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const golden = i * 2.399963229728653;
        const R = 0.72;
        return [Math.cos(golden) * rad * R, y * R, Math.sin(golden) * rad * R];
      }
      return exact.sites[i].pos;
    }

    function renderDirac3D(pal, dpr) {
      const themeIdx = THEME_ORDER.indexOf(pal.key);
      const viewIdx = app.diracView === 'cloud' ? 0 : (app.diracView === 'isoshells' ? 1 : (app.diracView === 'tomo' ? 2 : 3));

      // Draw crisp orthogonal reference crosshairs in Tri-Planar Tomography mode
      if (viewIdx === 2) {
        const zP = ((app.slice > 0.98 ? 0.5 : app.slice) - 0.5) * 1.32;
        const h = 0.66;
        const [wr, wg, wb] = pal.wire;
        const tBuf = new Float32Array(12 * 2 * 7);
        let lo = 0;
        // X=0 plane outline
        lo = pushLine(tBuf, lo, 0,-h,-h, 0,h,-h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, 0,h,-h, 0,h,h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, 0,h,h, 0,-h,h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, 0,-h,h, 0,-h,-h, wr,wg,wb, 0.30);
        // Y=0 plane outline
        lo = pushLine(tBuf, lo, -h,0,-h, h,0,-h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, h,0,-h, h,0,h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, h,0,h, -h,0,h, wr,wg,wb, 0.30);
        lo = pushLine(tBuf, lo, -h,0,h, -h,0,-h, wr,wg,wb, 0.30);
        // Z=zP plane outline
        lo = pushLine(tBuf, lo, -h,-h,zP, h,-h,zP, pal.primary[0],pal.primary[1],pal.primary[2], 0.42);
        lo = pushLine(tBuf, lo, h,-h,zP, h,h,zP, pal.primary[0],pal.primary[1],pal.primary[2], 0.42);
        lo = pushLine(tBuf, lo, h,h,zP, -h,h,zP, pal.primary[0],pal.primary[1],pal.primary[2], 0.42);
        lo = pushLine(tBuf, lo, -h,h,zP, -h,-h,zP, pal.primary[0],pal.primary[1],pal.primary[2], 0.42);
        flushLines(tBuf, lo);
      }

      if (hasFloatFBO) {
        gl.useProgram(progDiracRender);
        gl.bindVertexArray(vaoEmpty);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dirac.texA[dirac.ping]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dirac.texB[dirac.ping]);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uTexA'), 0);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uTexB'), 1);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uL'), dirac.L);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uTileCols'), dirac.tileCols);
        gl.uniformMatrix4fv(gl.getUniformLocation(progDiracRender, 'uMVP'), false, app.mvp);
        gl.uniform1f(gl.getUniformLocation(progDiracRender, 'uGain'), app.diracGain);
        gl.uniform1f(gl.getUniformLocation(progDiracRender, 'uSlice'), app.slice);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uOctant'), app.octantCut ? 1 : 0);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uColorMode'), app.colorMode === 'phase' ? 0 : 1);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uViewMode'), viewIdx);
        gl.uniform1f(gl.getUniformLocation(progDiracRender, 'uPointScale'), 620.0 * dpr);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uLightTheme'), pal.light ? 1 : 0);
        gl.uniform1i(gl.getUniformLocation(progDiracRender, 'uThemeKey'), themeIdx);
        const flatStops = new Float32Array(15);
        for (let i = 0; i < 5; i++) {
          flatStops[i*3] = pal.stops[i][0] / 255;
          flatStops[i*3+1] = pal.stops[i][1] / 255;
          flatStops[i*3+2] = pal.stops[i][2] / 255;
        }
        gl.uniform3fv(gl.getUniformLocation(progDiracRender, 'uStops'), flatStops);
        gl.drawArrays(gl.POINTS, 0, dirac.L * dirac.L * dirac.L);
      } else {
        // CPU Fallback cloud upload
        const L = dirac.L, src = dirac.cpuA, buf = dirac.cloudBuf;
        let count = 0;
        const fL = L;
        const zPlane = app.slice > 0.98 ? 0.5 : app.slice;
        for (let z = 0; z < L; z++) {
          const nz = (z + 0.5) / fL;
          if (viewIdx !== 2 && nz > app.slice) continue;
          for (let y = 0; y < L; y++) {
            const ny = (y + 0.5) / fL;
            for (let x = 0; x < L; x++) {
              const nx = (x + 0.5) / fL;
              if (viewIdx === 2) {
                const eps = 0.65 / fL;
                if (Math.abs(nx - 0.5) >= eps && Math.abs(ny - 0.5) >= eps && Math.abs(nz - zPlane) >= eps) continue;
              } else if (app.octantCut && nx > 0.5 && ny > 0.5 && nz > 0.5) continue;
              const o = ((z * L + y) * L + x) << 3;
              const p01 = src[o]*src[o]+src[o+1]*src[o+1]+src[o+2]*src[o+2]+src[o+3]*src[o+3];
              const p23 = src[o+4]*src[o+4]+src[o+5]*src[o+5]+src[o+6]*src[o+6]+src[o+7]*src[o+7];
              const p = p01 + p23;
              const np = p * fL * fL * 0.45 * app.diracGain;
              if (np < 0.025) continue;
              if (viewIdx === 1 && Math.abs(np - 0.14) >= 0.035 && Math.abs(np - 0.48) >= 0.08 && Math.abs(np - 1.05) >= 0.18) continue;
              const inten = Math.min(1.2, Math.pow(np, 0.58));
              const ang = Math.atan2(src[o+1], src[o]);
              const col = viewIdx === 3
                ? (p01 >= p23 ? pal.primary : pal.accent)
                : samplePalette((ang + Math.PI) / (2 * Math.PI), pal);
              const k = count * 8;
              buf[k] = (nx - 0.5) * 1.32; buf[k+1] = (ny - 0.5) * 1.32; buf[k+2] = (nz - 0.5) * 1.32;
              buf[k+3] = col[0]; buf[k+4] = col[1]; buf[k+5] = col[2]; buf[k+6] = inten * 0.78;
              buf[k+7] = (340 / fL) * (0.65 + inten);
              count++;
            }
          }
        }
        drawPointCloud(buf, count, pal, dpr);
      }
    }

    function drawPointCloud(buf, count, pal, dpr) {
      if (count === 0) return;
      gl.useProgram(progCloud);
      gl.uniformMatrix4fv(gl.getUniformLocation(progCloud, 'uMVP'), false, app.mvp);
      gl.uniform1f(gl.getUniformLocation(progCloud, 'uDpr'), dpr);
      gl.uniform1i(gl.getUniformLocation(progCloud, 'uLightTheme'), pal.light ? 1 : 0);
      gl.uniform1i(gl.getUniformLocation(progCloud, 'uThemeKey'), THEME_ORDER.indexOf(pal.key));
      gl.bindVertexArray(vaoCloud);
      gl.bindBuffer(gl.ARRAY_BUFFER, vboCloud);
      gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, count * 8), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    function renderClifford3D(pal, dpr) {
      const { L, N, entFlags, weights, maxWeight, edges, pointBuf, lineBuf } = cliff;
      const fL = L;
      const view = app.cliffView;
      const posOf = (q) => {
        const z = (q / (L * L)) | 0, rem = q - z * L * L, y = (rem / L) | 0, x = rem - y * L;
        return [((x + 0.5)/fL - 0.5)*1.28, ((y + 0.5)/fL - 0.5)*1.28, ((z + 0.5)/fL - 0.5)*1.28, (x+0.5)/fL, (y+0.5)/fL, (z+0.5)/fL, x, y, z];
      };
      const isVisible = (p) => {
        if (p[5] > app.slice) return false;
        if (app.octantCut && p[3] > 0.5 && p[4] > 0.5 && p[5] > 0.5) return false;
        return true;
      };
      const isSurface = (x, y, z) => {
        const at = (dx, dy, dz) => {
          const nx = x + dx, ny = y + dy, nz = z + dz;
          if (nx < 0 || nx >= L || ny < 0 || ny >= L || nz < 0 || nz >= L) return 0;
          return entFlags[(nz * L + ny) * L + nx];
        };
        return !(at(1,0,0) && at(-1,0,0) && at(0,1,0) && at(0,-1,0) && at(0,0,1) && at(0,0,-1));
      };

      const [pr, pg, pb] = pal.primary;
      const [ar, ag, ab] = pal.accent;
      let lo = 0, count = 0;

      if (view === 'voxels') {
        // --- VIEW 3: Architectural 3D Wireframe Mini-Cubes scaled by stabilizer weight ---
        const baseHalf = (0.42 / fL) * 1.28;
        const logMax = Math.log2(Math.max(2, maxWeight));
        for (let q = 0; q < N; q++) {
          if (!entFlags[q]) continue;
          const p = posOf(q);
          if (!isVisible(p)) continue;
          const wNorm = Math.min(1, Math.log2(Math.max(1, weights[q])) / logMax);
          const half = baseHalf * (0.42 + 0.55 * wNorm);
          const r = pr + (ar - pr) * wNorm, g = pg + (ag - pg) * wNorm, b = pb + (ab - pb) * wNorm;
          lo = pushWireCube(lineBuf, lo, p[0], p[1], p[2], half, r, g, b, pal.light ? (0.45 + 0.45 * wNorm) : (0.38 + 0.52 * wNorm));
        }
        flushLines(lineBuf, lo);
        return;
      }

      if (view === 'halos') {
        // --- VIEW 4: Volumetric Hub Halos (Weight-scaled orbs + equatorial rings on top hubs) ---
        const logMax = Math.log2(Math.max(2, maxWeight));
        const segs = 12;
        for (let q = 0; q < N; q++) {
          const p = posOf(q);
          if (!isVisible(p)) continue;
          if (!entFlags[q]) continue;
          const wNorm = Math.min(1, Math.log2(Math.max(1, weights[q])) / logMax);
          const r = pr + (ar - pr) * wNorm, g = pg + (ag - pg) * wNorm, b = pb + (ab - pb) * wNorm;
          const k = count * 8;
          pointBuf[k]=p[0]; pointBuf[k+1]=p[1]; pointBuf[k+2]=p[2];
          pointBuf[k+3]=r; pointBuf[k+4]=g; pointBuf[k+5]=b;
          pointBuf[k+6]=0.35 + 0.62 * wNorm;
          pointBuf[k+7]=(320 / fL) * (0.45 + 1.45 * wNorm);
          count++;
          // Draw crisp equatorial halo ring around peak stabilizer hubs
          if (wNorm > 0.72 && lo + segs * 14 < lineBuf.length) {
            const rad = (0.55 / fL) * 1.28 * (0.8 + 0.6 * wNorm);
            for (let s = 0; s < segs; s++) {
              const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2;
              lo = pushLine(lineBuf, lo,
                p[0] + Math.cos(a0)*rad, p[1], p[2] + Math.sin(a0)*rad,
                p[0] + Math.cos(a1)*rad, p[1], p[2] + Math.sin(a1)*rad,
                ar, ag, ab, 0.65);
            }
          }
        }
        flushLines(lineBuf, lo);
        drawPointCloud(pointBuf, count, pal, dpr);
        return;
      }

      // --- VIEW 1 (Crystal Web) & VIEW 2 (Frontier Hull) ---
      const hullOnly = view === 'hull';
      if (app.showBonds || hullOnly) {
        for (let i = 0; i < edges.length; i += 2) {
          const a = edges[i], b = edges[i+1];
          if (!entFlags[a] || !entFlags[b]) continue;
          const pa = posOf(a), pbPos = posOf(b);
          if (!isVisible(pa) || !isVisible(pbPos)) continue;
          if (hullOnly && (!isSurface(pa[6], pa[7], pa[8]) || !isSurface(pbPos[6], pbPos[7], pbPos[8]))) continue;
          const wNorm = Math.min(1, (weights[a] + weights[b]) / (2 * Math.max(2, maxWeight)));
          const r = pr + (ar - pr) * wNorm, g = pg + (ag - pg) * wNorm, bl = pb + (ab - pb) * wNorm;
          lo = pushLine(lineBuf, lo, pa[0],pa[1],pa[2], pbPos[0],pbPos[1],pbPos[2], r, g, bl, hullOnly ? 0.62 : (pal.light ? 0.38 : 0.42));
        }
        flushLines(lineBuf, lo);
      }

      for (let q = 0; q < N; q++) {
        const p = posOf(q);
        if (!isVisible(p)) continue;
        const isEnt = entFlags[q];
        if (hullOnly) {
          if (!isEnt || !isSurface(p[6], p[7], p[8])) continue;
        }
        const wNorm = Math.min(1, weights[q] / Math.max(2, maxWeight));
        if (!isEnt && weights[q] <= 1) {
          const k = count * 8;
          pointBuf[k]=p[0]; pointBuf[k+1]=p[1]; pointBuf[k+2]=p[2];
          pointBuf[k+3]=pal.wire[0]; pointBuf[k+4]=pal.wire[1]; pointBuf[k+5]=pal.wire[2];
          pointBuf[k+6]=0.12; pointBuf[k+7]=4.5;
          count++;
          continue;
        }
        const col = isEnt
          ? [pr + (ar - pr) * wNorm, pg + (ag - pg) * wNorm, pb + (ab - pb) * wNorm]
          : pal.accent;
        const k = count * 8;
        pointBuf[k]=p[0]; pointBuf[k+1]=p[1]; pointBuf[k+2]=p[2];
        pointBuf[k+3]=col[0]; pointBuf[k+4]=col[1]; pointBuf[k+5]=col[2];
        pointBuf[k+6]= isEnt ? (hullOnly ? 0.88 : (0.62 + wNorm * 0.35)) : 0.92;
        pointBuf[k+7]= (220 / fL) * (0.55 + wNorm * 0.9);
        count++;
      }
      drawPointCloud(pointBuf, count, pal, dpr);
    }

    function renderExact3D(pal, dpr) {
      const { N, dim, re, im, sites, edges, bloch, edgeCorr, pointBuf, lineBuf } = exact;
      const view = app.exactView;
      let lo = 0, pCount = 0;

      // --- VIEW 3: Hilbert 3D Helix (Live 2^N Statevector Constellation in 3D!) ---
      if (view === 'helix') {
        const [wr, wg, wb] = pal.wire;
        // Reference latitude rings for Hamming-weight excitation sectors k = 0..N
        const segs = 28;
        for (let k = 0; k <= N; k += Math.max(1, Math.floor(N / 6))) {
          const y = (k / N - 0.5) * 1.24;
          const ringR = 0.56 * Math.sin((k / N) * Math.PI * 0.8 + 0.1 * Math.PI);
          for (let s = 0; s < segs; s++) {
            const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2;
            lo = pushLine(lineBuf, lo,
              Math.cos(a0)*ringR, y, Math.sin(a0)*ringR,
              Math.cos(a1)*ringR, y, Math.sin(a1)*ringR,
              wr, wg, wb, 0.14);
          }
        }
        // Central vertical Hamming-weight axis
        lo = pushLine(lineBuf, lo, 0, -0.68, 0, 0, 0.68, 0, wr, wg, wb, 0.25);

        // Plot up to 4,096 active computational basis amplitudes in 3D!
        const thresh = 0.008 / Math.sqrt(dim);
        const ampScale = Math.sqrt(dim) * 0.65;
        const stride = Math.max(1, Math.floor(dim / 16384));
        for (let x = 0; x < dim && pCount < 4096; x += stride) {
          const ar = re[x], ai = im[x];
          const mag = Math.hypot(ar, ai);
          if (mag < thresh) continue;
          const hw = popcount32(x);
          const ang = Math.atan2(ai, ar);
          const v = Math.min(1.2, Math.pow(1 - Math.exp(-mag * ampScale), 0.72));
          const rad = 0.10 + 0.56 * v;
          const px = Math.cos(ang) * rad;
          const pz = Math.sin(ang) * rad;
          const py = (hw / N - 0.5) * 1.22 + (((x % 17) / 17) - 0.5) * (0.55 / N);
          const col = samplePalette((ang + Math.PI) / (2 * Math.PI), pal);
          const o = pCount * 8;
          pointBuf[o]=px; pointBuf[o+1]=py; pointBuf[o+2]=pz;
          pointBuf[o+3]=col[0]; pointBuf[o+4]=col[1]; pointBuf[o+5]=col[2];
          pointBuf[o+6]=0.30 + 0.68 * Math.min(1, v);
          pointBuf[o+7]=7.0 + 18.0 * Math.min(1, v);
          pCount++;
        }
        flushLines(lineBuf, lo);
        drawPointCloud(pointBuf, pCount, pal, dpr);
        return;
      }

      // --- VIEW 2: 3D Fibonacci Chord Globe ---
      if (view === 'globe') {
        const [wr, wg, wb] = pal.wire;
        // Subtle celestial globe meridian/equator reference rings
        const segs = 36, R = 0.72;
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2;
          lo = pushLine(lineBuf, lo, Math.cos(a0)*R, 0, Math.sin(a0)*R, Math.cos(a1)*R, 0, Math.sin(a1)*R, wr, wg, wb, 0.16);
          lo = pushLine(lineBuf, lo, Math.cos(a0)*R, Math.sin(a0)*R, 0, Math.cos(a1)*R, Math.sin(a1)*R, 0, wr, wg, wb, 0.12);
          lo = pushLine(lineBuf, lo, 0, Math.cos(a0)*R, Math.sin(a0)*R, 0, Math.cos(a1)*R, Math.sin(a1)*R, wr, wg, wb, 0.12);
        }
        // Arched 3D quadratic Bézier entanglement chords through the globe interior
        const arcSteps = 10;
        for (let e = 0; e < edges.length; e++) {
          const c = edgeCorr[e];
          if (c < 0.025) continue;
          const [a, b] = edges[e];
          const pa = getExactSitePos(a), pb = getExactSitePos(b);
          const pull = 0.25 + 0.30 * (1 - c);
          const mx = (pa[0] + pb[0]) * 0.5 * pull;
          const my = (pa[1] + pb[1]) * 0.5 * pull;
          const mz = (pa[2] + pb[2]) * 0.5 * pull;
          const r = pal.primary[0] + (pal.accent[0] - pal.primary[0]) * c;
          const g = pal.primary[1] + (pal.accent[1] - pal.primary[1]) * c;
          const bl = pal.primary[2] + (pal.accent[2] - pal.primary[2]) * c;
          let lx = pa[0], ly = pa[1], lz = pa[2];
          for (let s = 1; s <= arcSteps; s++) {
            const t = s / arcSteps, it = 1 - t;
            const nx = it*it*pa[0] + 2*it*t*mx + t*t*pb[0];
            const ny = it*it*pa[1] + 2*it*t*my + t*t*pb[1];
            const nz = it*it*pa[2] + 2*it*t*mz + t*t*pb[2];
            lo = pushLine(lineBuf, lo, lx, ly, lz, nx, ny, nz, r, g, bl, 0.24 + c * 0.72);
            lx = nx; ly = ny; lz = nz;
          }
        }
        // Outward radial purity needles + glowing entropy nodes on globe surface
        for (let i = 0; i < N; i++) {
          const p = getExactSitePos(i);
          const b = bloch[i];
          const col = b.p1 > 0.35 ? pal.accent : pal.primary;
          const radialLen = 1.0 + b.r * 0.28;
          lo = pushLine(lineBuf, lo, p[0], p[1], p[2], p[0]*radialLen, p[1]*radialLen, p[2]*radialLen, col[0], col[1], col[2], 0.92);
          const k = pCount * 8;
          pointBuf[k]=p[0]; pointBuf[k+1]=p[1]; pointBuf[k+2]=p[2];
          pointBuf[k+3]=col[0]; pointBuf[k+4]=col[1]; pointBuf[k+5]=col[2];
          pointBuf[k+6]=0.65 + 0.35 * b.S;
          pointBuf[k+7]=18.0 + 34.0 * b.S;
          pCount++;
        }
        flushLines(lineBuf, lo);
        drawPointCloud(pointBuf, pCount, pal, dpr);
        return;
      }

      // --- VIEW 1 (Bloch Spheres) & VIEW 4 (Purity Crystals) ---
      for (let e = 0; e < edges.length; e++) {
        const c = edgeCorr[e];
        if (c < 0.03) continue;
        const [a, b] = edges[e];
        const pa = sites[a].pos, pb = sites[b].pos;
        const r = pal.primary[0] + (pal.accent[0] - pal.primary[0]) * c;
        const g = pal.primary[1] + (pal.accent[1] - pal.primary[1]) * c;
        const bl = pal.primary[2] + (pal.accent[2] - pal.primary[2]) * c;
        lo = pushLine(lineBuf, lo, pa[0],pa[1],pa[2], pb[0],pb[1],pb[2], r, g, bl, 0.25 + c * 0.72);
      }

      const orbR = 0.115;
      const segs = 16;
      for (let i = 0; i < N; i++) {
        const [cx, cy, cz] = sites[i].pos;
        const b = bloch[i];
        const [wr, wg, wb] = pal.wire;
        const col = b.p1 > 0.35 ? pal.accent : pal.primary;

        if (view === 'cubes') {
          // Nested dual-cubes: outer entropy shell + inner purity crystal!
          const outerHalf = orbR * (0.72 + 0.35 * b.S);
          const er = pal.primary[0] + (pal.accent[0] - pal.primary[0]) * b.S;
          const eg = pal.primary[1] + (pal.accent[1] - pal.primary[1]) * b.S;
          const eb = pal.primary[2] + (pal.accent[2] - pal.primary[2]) * b.S;
          lo = pushWireCube(lineBuf, lo, cx, cy, cz, outerHalf, er, eg, eb, 0.35 + 0.55 * b.S);
          if (b.r > 0.06) {
            const innerHalf = orbR * 0.52 * b.r;
            lo = pushWireCube(lineBuf, lo, cx + b.rx*0.03, cy + b.rz*0.03, cz + b.ry*0.03, innerHalf, col[0], col[1], col[2], 0.92);
          }
          const k = pCount * 8;
          pointBuf[k]=cx; pointBuf[k+1]=cy; pointBuf[k+2]=cz;
          pointBuf[k+3]=er; pointBuf[k+4]=eg; pointBuf[k+5]=eb;
          pointBuf[k+6]=0.35 + 0.55 * b.S;
          pointBuf[k+7]=18.0 + 38.0 * b.S;
          pCount++;
          continue;
        }

        const shellA = pal.light ? 0.26 : 0.28;
        for (let k = 0; k < segs; k++) {
          const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2;
          lo = pushLine(lineBuf, lo,
            cx + Math.cos(a0)*orbR, cy, cz + Math.sin(a0)*orbR,
            cx + Math.cos(a1)*orbR, cy, cz + Math.sin(a1)*orbR,
            wr, wg, wb, shellA);
          lo = pushLine(lineBuf, lo,
            cx + Math.cos(a0)*orbR, cy + Math.sin(a0)*orbR, cz,
            cx + Math.cos(a1)*orbR, cy + Math.sin(a1)*orbR, cz,
            wr, wg, wb, shellA * 0.7);
        }

        const tx = cx + b.rx * orbR * 0.92;
        const ty = cy + b.rz * orbR * 0.92;
        const tz = cz + b.ry * orbR * 0.92;
        if (b.r > 0.04) {
          lo = pushLine(lineBuf, lo, cx, cy, cz, tx, ty, tz, col[0], col[1], col[2], 0.98);
          const k = pCount * 8;
          pointBuf[k]=tx; pointBuf[k+1]=ty; pointBuf[k+2]=tz;
          pointBuf[k+3]=col[0]; pointBuf[k+4]=col[1]; pointBuf[k+5]=col[2];
          pointBuf[k+6]=0.98; pointBuf[k+7]=18.0;
          pCount++;
        }

        if (b.S > 0.02) {
          const k = pCount * 8;
          pointBuf[k]=cx; pointBuf[k+1]=cy; pointBuf[k+2]=cz;
          pointBuf[k+3]=pal.primary[0]; pointBuf[k+4]=pal.primary[1]; pointBuf[k+5]=pal.primary[2];
          pointBuf[k+6]=b.S * (pal.light ? 0.55 : 0.72);
          pointBuf[k+7]=22.0 + b.S * 44.0;
          pCount++;
        }
      }

      flushLines(lineBuf, lo);
      drawPointCloud(pointBuf, pCount, pal, dpr);
    }

    const _proj = new Float32Array(16), _view = new Float32Array(16);

    function renderFrame() {
      if (!gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, Math.round(rect.width * dpr));
      const h = Math.max(100, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }

      const pal = getPalette();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(pal.bg[0], pal.bg[1], pal.bg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const cx = Math.cos(app.pitch) * Math.sin(app.yaw) * app.dist;
      const cy = Math.sin(app.pitch) * app.dist;
      const cz = Math.cos(app.pitch) * Math.cos(app.yaw) * app.dist;
      mat4Perspective(_proj, 0.72, w / h, 0.1, 25.0);
      mat4LookAt(_view, [cx, cy, cz], [0, 0, 0], [0, 1, 0]);
      mat4Mul(app.mvp, _proj, _view);

      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.SRC_ALPHA, pal.additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);

      drawBoundingBox(pal);
      if (app.engine === 'dirac') renderDirac3D(pal, dpr);
      else if (app.engine === 'clifford') renderClifford3D(pal, dpr);
      else renderExact3D(pal, dpr);
    }

    // =========================================================================
    // 8. LIVE HARDWARE BENCHMARK & AUTO-MAX CELL SCALER
    // =========================================================================

    function runHardwareAutoMax() {
      const btnLbl = document.getElementById('automax-label');
      btnLbl.textContent = 'Probing…';

      setTimeout(() => {
        if (app.engine === 'dirac') {
          const candidates = hasFloatFBO ? [32, 48, 64, 80, 96, 128] : [16, 24, 32, 40];
          let bestL = candidates[0];
          for (const L of candidates) {
            initDirac(L);
            const t0 = performance.now();
            if (hasFloatFBO) {
              stepDiracGPU(1);
              renderFrame();
              gl.finish(); // Force exact GPU completion timing!
            } else {
              stepDiracCPU(1);
              renderFrame();
            }
            const dt = performance.now() - t0;
            if (dt <= 20.0) bestL = L;
            else break;
          }
          initDirac(bestL);
          document.getElementById('select-grid').value = String(bestL);
          btnLbl.textContent = `⚡ Maxed: ${bestL}³`;
        } else if (app.engine === 'clifford') {
          const candidates = [6, 8, 10, 12, 14];
          let bestL = 6;
          for (const L of candidates) {
            initClifford(L);
            stepClifford(1);
            const t0 = performance.now();
            stepClifford(1);
            const dt = performance.now() - t0;
            if (dt <= 18.0) bestL = L;
            else break;
          }
          initClifford(bestL);
          document.getElementById('select-grid').value = String(bestL);
          btnLbl.textContent = `⚡ Maxed: ${bestL}³`;
        } else {
          const candidates = [[2,2,3], [4,2,2], [3,3,2]];
          let best = candidates[0];
          for (const d of candidates) {
            initExact(d);
            const t0 = performance.now();
            stepExact(1);
            const dt = performance.now() - t0;
            if (dt <= 42.0) best = d;
            else break;
          }
          initExact(best);
          document.getElementById('select-grid').value = best.join('x');
          btnLbl.textContent = `⚡ Maxed: ${best[0]*best[1]*best[2]}q`;
        }
        updateMetrics();
        setTimeout(() => { btnLbl.textContent = '⚡ Max Out Hardware'; }, 2400);
      }, 20);
    }

    // =========================================================================
    // 9. UI SYNC, GRID OPTIONS, METRICS & 3D ORBIT / RAYCAST INTERACTION
    // =========================================================================

    function populateGridSelect() {
      const sel = document.getElementById('select-grid');
      sel.innerHTML = '';
      if (app.engine === 'dirac') {
        const opts = hasFloatFBO
          ? [[24,'24³ · 13,824'], [32,'32³ · 32,768'], [48,'48³ · 110,592'], [64,'64³ · 262,144'], [96,'96³ · 884,736'], [128,'128³ · 2.1M']]
          : [[16,'16³ · 4,096'], [24,'24³ · 13,824'], [32,'32³ · 32,768']];
        for (const [v, label] of opts) {
          const o = document.createElement('option'); o.value = String(v); o.textContent = label;
          if (v === app.diracL) o.selected = true;
          sel.appendChild(o);
        }
      } else if (app.engine === 'clifford') {
        for (const v of [6, 8, 10, 12, 14]) {
          const o = document.createElement('option'); o.value = String(v); o.textContent = `${v}³ · ${(v*v*v).toLocaleString()} qubits`;
          if (v === app.cliffordL) o.selected = true;
          sel.appendChild(o);
        }
      } else {
        const opts = [['2x2x3','2×2×3 · 12 qubits (4K)'], ['4x2x2','4×2×2 · 16 qubits (65K)'], ['3x3x2','3×3×2 · 18 qubits (262K)']];
        const cur = app.exactDims.join('x');
        for (const [v, label] of opts) {
          const o = document.createElement('option'); o.value = v; o.textContent = label;
          if (v === cur) o.selected = true;
          sel.appendChild(o);
        }
      }
    }

    function syncSwatches() {
      const pal = getPalette();
      const sA = document.getElementById('swatch-primary');
      const sB = document.getElementById('swatch-secondary');
      const toCss = (c) => `rgb(${Math.round(c[0]*255)},${Math.round(c[1]*255)},${Math.round(c[2]*255)})`;
      if (sA) sA.style.backgroundColor = toCss(pal.primary);
      if (sB) sB.style.backgroundColor = toCss(pal.accent);
      const badge = document.getElementById('gpu-badge');
      if (badge) {
        badge.style.backgroundColor = pal.light ? 'rgba(255,255,255,0.82)' : 'rgba(11,15,23,0.78)';
        badge.style.color = pal.light ? '#334155' : '#cbd5e1';
        badge.style.borderColor = pal.light ? 'rgba(15,23,42,0.14)' : 'rgba(226,232,240,0.16)';
      }
    }

    function updateUndoUI() {
      document.getElementById('btn-undo-collapse').classList.toggle('hidden', app.engine !== 'exact' || !exact.preCollapse);
    }

    function getActiveView3D() {
      return app.engine === 'dirac' ? app.diracView : (app.engine === 'clifford' ? app.cliffView : app.exactView);
    }

    function setActiveView3D(val) {
      if (app.engine === 'dirac') app.diracView = val;
      else if (app.engine === 'clifford') app.cliffView = val;
      else app.exactView = val;
      syncUI();
    }

    function populateViewTrack3D() {
      const track = document.getElementById('view-track');
      if (!track) return;
      const list = VIEW_MODES_3D[app.engine] || [];
      track.innerHTML = '';
      for (const item of list) {
        const btn = document.createElement('button');
        btn.dataset.viewChoice = item.value;
        btn.title = item.hint + ' (M to cycle)';
        btn.textContent = item.label;
        btn.addEventListener('click', () => setActiveView3D(item.value));
        track.appendChild(btn);
      }
    }

    function syncUI() {
      if (document.getElementById('view-track') && document.getElementById('view-track').dataset.engine !== app.engine) {
        document.getElementById('view-track').dataset.engine = app.engine;
        populateViewTrack3D();
      }
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === app.themeKey;
        btn.className = 'theme-btn qca-pill-sm shrink-0 ' + (
          active ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm' : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });
      document.querySelectorAll('.eng-btn').forEach(btn => {
        const active = btn.dataset.engine === app.engine;
        btn.className = 'eng-btn qca-pill-sm shrink-0';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      const curView = getActiveView3D();
      document.querySelectorAll('#view-track button').forEach(btn => {
        const active = btn.dataset.viewChoice === curView;
        btn.className = 'qca-pill-sm shrink-0';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      document.getElementById('play-icon').textContent = app.playing ? '❚❚' : '▶';
      document.getElementById('play-label').textContent = app.playing ? 'Pause' : 'Play';
      document.getElementById('rev-label').textContent = app.reversed ? '← Reverse' : 'Forward';
      document.getElementById('btn-reverse').classList.toggle('!bg-[var(--secondary)]', app.reversed);

      document.getElementById('dirac-params').classList.toggle('hidden', app.engine !== 'dirac');
      document.getElementById('clifford-params').classList.toggle('hidden', app.engine !== 'clifford');
      document.getElementById('exact-params').classList.toggle('hidden', app.engine !== 'exact');

      const desc = document.getElementById('engine-description');
      const legA = document.getElementById('legend-a');
      const legB = document.getElementById('legend-b');
      const hint = document.getElementById('viewport-hint');
      const viewMeta = (VIEW_MODES_3D[app.engine] || []).find(x => x.value === curView);
      if (app.engine === 'dirac') {
        desc.textContent = '3D Tetrahedral Weyl-Dirac Split-Step QCA computed directly in WebGL2 RGBA32F MRT ping-pong textures with zero CPU-GPU readback and exact unitary time reversal.';
        legA.textContent = 'Quantum phase / spin chirality';
        legB.textContent = 'Volumetric probability density |Ψ|²';
      } else if (app.engine === 'clifford') {
        desc.textContent = 'Bit-packed column-major Uint32Array 3D Clifford/Stabilizer QCA simulating exact many-body entanglement in a 2^N Hilbert space with real-time per-qubit entropy S(ρ) and 3D bonds.';
        legA.textContent = 'Entangled 3D qubits (S = 1 bit)';
        legB.textContent = 'Peak stabilizer web weight & 3D bonds';
      } else {
        desc.textContent = 'Full unapproximated 2^N complex statevector on a 3D cubic lattice with cache-blocked Float32 butterflies, 3D Bloch spheres, entropy mist, and raycast projective collapse.';
        legA.textContent = 'Local entropy mist & Bloch spheres';
        legB.textContent = '3D pairwise entanglement bonds';
      }
      hint.textContent = (viewMeta ? viewMeta.hint + ' · ' : '') + 'M view · Drag orbit';
      updateUndoUI();
      syncSwatches();
    }

    function updateMetrics() {
      document.getElementById('time-readout').textContent = String(app.stepCount);
      document.getElementById('metric-ms').textContent = app.lastStepMs < 10 ? app.lastStepMs.toFixed(2) : app.lastStepMs.toFixed(1);
      document.getElementById('metric-backend').textContent = `ms · ${app.backendLabel}`;
      const dimTag = app.engine === 'dirac' ? `${dirac.L}³` : (app.engine === 'clifford' ? `${cliff.L}³` : `${exact.nx}×${exact.ny}×${exact.nz}`);
      const fpsNum = Math.round(app.fps);
      document.getElementById('gpu-badge').textContent = fpsNum >= 1 ? `${app.backendLabel} · ${dimTag} · ${fpsNum} fps` : `${app.backendLabel} · ${dimTag}`;

      if (app.engine === 'dirac') {
        const N = dirac.L * dirac.L * dirac.L;
        document.getElementById('metric-cells').textContent = N.toLocaleString();
        document.getElementById('metric-dims').textContent = `${dirac.L}³`;
        document.getElementById('metric-hilbert').textContent = (N * 4 >= 1e6) ? ((N * 4 / 1e6).toFixed(2) + 'M') : ((N * 4 / 1e3).toFixed(0) + 'K');
        document.getElementById('metric-hilbert-sub').textContent = 'complex spinors';
        const cps = N * app.stepsPerFrame * app.fps;
        document.getElementById('metric-fourth-label').textContent = 'Live Throughput';
        document.getElementById('metric-fourth').textContent = cps >= 1e6 ? (cps / 1e6).toFixed(1) + 'M' : (cps / 1e3).toFixed(0) + 'K';
        document.getElementById('metric-fourth-sub').textContent = 'cells / sec';
      } else if (app.engine === 'clifford') {
        document.getElementById('metric-cells').textContent = cliff.N.toLocaleString();
        document.getElementById('metric-dims').textContent = `${cliff.L}³ qubits`;
        document.getElementById('metric-hilbert').textContent = `2^${cliff.N}`;
        document.getElementById('metric-hilbert-sub').textContent = 'Hilbert dim';
        document.getElementById('metric-fourth-label').textContent = 'Entangled Qubits';
        document.getElementById('metric-fourth').textContent = cliff.entangledCount.toLocaleString();
        document.getElementById('metric-fourth-sub').textContent = `of ${cliff.N} (S=1b)`;
      } else {
        document.getElementById('metric-cells').textContent = String(exact.N);
        document.getElementById('metric-dims').textContent = exact.dims.join('×');
        document.getElementById('metric-hilbert').textContent = exact.dim.toLocaleString();
        document.getElementById('metric-hilbert-sub').textContent = `2^${exact.N} exact amps`;
        document.getElementById('metric-fourth-label').textContent = 'Mean Local Entropy';
        document.getElementById('metric-fourth').textContent = exact.meanS.toFixed(2);
        document.getElementById('metric-fourth-sub').textContent = `/ 1.00 bit · IPR ${Math.round(exact.ipr)}`;
      }
    }

    function switchEngine(eng) {
      app.engine = eng;
      app.reversed = false;
      populateGridSelect();
      if (eng === 'dirac') initDirac(app.diracL);
      else if (eng === 'clifford') initClifford(app.cliffordL);
      else initExact(app.exactDims);
      syncUI();
      updateMetrics();
    }

    function resetActive() {
      app.reversed = false;
      if (app.engine === 'dirac') initDirac(app.diracL);
      else if (app.engine === 'clifford') initClifford(app.cliffordL);
      else initExact(app.exactDims);
      syncUI();
      updateMetrics();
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
      app.lastStepMs = performance.now() - t0;
      app.stepCount += dir;
    }

    // Event bindings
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

    document.getElementById('btn-play').addEventListener('click', () => { app.playing = !app.playing; syncUI(); });
    document.getElementById('btn-step-fwd').addEventListener('click', () => { app.playing = false; app.reversed = false; advanceOnce(1); syncUI(); updateMetrics(); });
    document.getElementById('btn-step-back').addEventListener('click', () => { app.playing = false; advanceOnce(-1); syncUI(); updateMetrics(); });
    document.getElementById('btn-reverse').addEventListener('click', () => { app.reversed = !app.reversed; syncUI(); });
    document.getElementById('btn-reset').addEventListener('click', resetActive);
    document.getElementById('btn-undo-collapse').addEventListener('click', undoExactCollapse);
    document.getElementById('btn-automax').addEventListener('click', runHardwareAutoMax);

    document.getElementById('select-grid').addEventListener('change', e => {
      const v = e.target.value;
      if (app.engine === 'dirac') initDirac(parseInt(v, 10));
      else if (app.engine === 'clifford') initClifford(parseInt(v, 10));
      else initExact(v.split('x').map(Number));
      updateMetrics();
    });

    document.getElementById('select-seed').addEventListener('change', e => { app.seedKey = e.target.value; resetActive(); });
    document.getElementById('slider-slice').addEventListener('input', e => { app.slice = parseFloat(e.target.value); });
    document.getElementById('chk-orbit').addEventListener('change', e => { app.autoOrbit = e.target.checked; });
    document.getElementById('select-steps').addEventListener('change', e => { app.stepsPerFrame = parseInt(e.target.value, 10); });
    document.getElementById('select-color').addEventListener('change', e => { app.colorMode = e.target.value; });

    document.getElementById('slider-mass').addEventListener('input', e => {
      app.diracMass = parseFloat(e.target.value);
      document.getElementById('val-mass').textContent = app.diracMass.toFixed(2);
    });
    document.getElementById('slider-kerr').addEventListener('input', e => {
      app.diracKerr = parseFloat(e.target.value);
      document.getElementById('val-kerr').textContent = app.diracKerr.toFixed(2);
    });
    document.getElementById('slider-trap').addEventListener('input', e => {
      app.diracTrap = parseFloat(e.target.value);
      document.getElementById('val-trap').textContent = app.diracTrap.toFixed(1);
    });
    document.getElementById('slider-gain').addEventListener('input', e => {
      app.diracGain = parseFloat(e.target.value);
      document.getElementById('val-gain').textContent = app.diracGain.toFixed(1) + '×';
    });
    document.getElementById('chk-octant').addEventListener('change', e => { app.octantCut = e.target.checked; });

    document.getElementById('select-clifford-rule').addEventListener('change', e => { app.cliffordRule = e.target.value; resetActive(); });
    document.getElementById('chk-bonds').addEventListener('change', e => { app.showBonds = e.target.checked; });
    document.getElementById('select-exact-rule').addEventListener('change', e => { app.exactRule = e.target.value; resetActive(); });

    document.getElementById('btn-tune-toggle').addEventListener('click', () => {
      const d = document.getElementById('tune-drawer');
      const hidden = d.classList.toggle('hidden');
      document.getElementById('tune-label').textContent = hidden ? 'Configure ▾' : 'Configure ▴';
    });

    document.getElementById('btn-guide-toggle').addEventListener('click', () => {
      const b = document.getElementById('guide-body');
      const hidden = b.classList.toggle('hidden');
      document.getElementById('guide-chevron').textContent = hidden ? '▾' : '▴';
    });

    // Guided 3D Experiments
    document.getElementById('exp-shell').addEventListener('click', () => {
      app.seedKey = 'center'; document.getElementById('select-seed').value = 'center';
      app.octantCut = true; document.getElementById('chk-octant').checked = true;
      app.slice = 1.0; document.getElementById('slider-slice').value = '1.0';
      app.diracL = hasFloatFBO ? 64 : 32;
      app.playing = true;
      switchEngine('dirac');
    });
    document.getElementById('exp-fractal').addEventListener('click', () => {
      app.seedKey = 'center'; document.getElementById('select-seed').value = 'center';
      app.cliffordRule = 'fractal'; document.getElementById('select-clifford-rule').value = 'fractal';
      app.cliffordL = 12;
      app.octantCut = false; document.getElementById('chk-octant').checked = false;
      app.slice = 1.0; document.getElementById('slider-slice').value = '1.0';
      app.playing = true;
      switchEngine('clifford');
    });
    document.getElementById('exp-bloch3d').addEventListener('click', () => {
      app.seedKey = 'center'; document.getElementById('select-seed').value = 'center';
      app.exactRule = 'goldilocks3d'; document.getElementById('select-exact-rule').value = 'goldilocks3d';
      app.exactDims = [3, 3, 2];
      app.playing = true;
      switchEngine('exact');
    });

    // 3D Orbit, Zoom & Exact-Mode Raycast Click-to-Measure
    canvas.addEventListener('pointerdown', e => {
      app.dragging = true; app.dragMoved = false;
      app.lastX = e.clientX; app.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!app.dragging) return;
      const dx = e.clientX - app.lastX, dy = e.clientY - app.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) app.dragMoved = true;
      app.lastX = e.clientX; app.lastY = e.clientY;
      app.velYaw = -dx * 0.007;
      app.velPitch = dy * 0.007;
      app.yaw += app.velYaw;
      app.pitch = Math.max(-1.42, Math.min(1.42, app.pitch + app.velPitch));
    });
    canvas.addEventListener('pointerup', e => {
      app.dragging = false;
      // Click-to-measure in Exact 2^N 3D mode via projected screen-space hit-test!
      if (!app.dragMoved && app.engine === 'exact' && app.exactView !== 'helix') {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const m = app.mvp;
        let bestQ = -1, bestD = 26;
        for (let i = 0; i < exact.N; i++) {
          const [px, py, pz] = getExactSitePos(i);
          const cw = m[3]*px + m[7]*py + m[11]*pz + m[15];
          if (cw <= 0.1) continue;
          const sx = ((m[0]*px + m[4]*py + m[8]*pz + m[12]) / cw * 0.5 + 0.5) * rect.width;
          const sy = (0.5 - (m[1]*px + m[5]*py + m[9]*pz + m[13]) / cw * 0.5) * rect.height;
          const d = Math.hypot(mx - sx, my - sy);
          if (d < bestD) { bestD = d; bestQ = i; }
        }
        if (bestQ >= 0) { measureExactQubit(bestQ); updateMetrics(); }
      }
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      app.dist = Math.max(1.25, Math.min(5.2, app.dist * (1 + e.deltaY * 0.001)));
    }, { passive: false });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); app.playing = !app.playing; syncUI(); }
      else if (e.code === 'ArrowRight') { app.playing = false; app.reversed = false; advanceOnce(1); syncUI(); updateMetrics(); }
      else if (e.code === 'ArrowLeft') { app.playing = false; advanceOnce(-1); syncUI(); updateMetrics(); }
      else if (e.key === 'r' || e.key === 'R') resetActive();
      else if (e.key === 'v' || e.key === 'V') { app.reversed = !app.reversed; syncUI(); }
      else if (e.key === 'm' || e.key === 'M') {
        const list = VIEW_MODES_3D[app.engine] || [];
        const idx = list.findIndex(x => x.value === getActiveView3D());
        if (list.length) setActiveView3D(list[(idx + 1) % list.length].value);
      }
      else if (e.key === 't' || e.key === 'T') {
        const next = THEME_ORDER[(THEME_ORDER.indexOf(app.themeKey) + 1) % THEME_ORDER.length];
        app.themeKey = next;
        try { /* theme managed by SPA core/theme.js */ } catch (_) {}
        document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme");
        syncUI();
      }
    });

    window.addEventListener('themechange', syncSwatches);

    // =========================================================================
    // 10. MAIN 60 FPS ANIMATION & THROTTLED STEP LOOP
    // =========================================================================

    let stepAccum = 0;
    let lastNow = performance.now();

    function loop(now) {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      // Inertial camera orbit
      if (!app.dragging) {
        if (app.autoOrbit) app.yaw += dt * 0.24;
        app.yaw += app.velYaw;
        app.pitch = Math.max(-1.42, Math.min(1.42, app.pitch + app.velPitch));
        app.velYaw *= 0.90; app.velPitch *= 0.90;
      }

      // Evolve active 3D quantum engine
      if (app.playing) {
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
          // Pace Clifford & Exact 2^N steps cleanly so 3D entanglement structure is legible!
          const rate = app.engine === 'clifford' ? 1.8 * app.stepsPerFrame : 2.2 * app.stepsPerFrame;
          stepAccum += dt * rate;
          if (stepAccum >= 1) {
            stepAccum = 0;
            advanceOnce(dir);
          }
        }
      }

      renderFrame();

      // Smooth FPS counter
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
    if (initWebGL()) {
      app.diracL = hasFloatFBO ? 48 : 24;
      populateGridSelect();
      initDirac(app.diracL);
      syncUI();
      updateMetrics();
      requestAnimationFrame(loop);
    }
  

    // Wire SPA global theme sync into this lab instance
    window.addEventListener('themechange', (ev) => { const t = ev?.detail?.theme || document.getElementById('app-shell')?.getAttribute('data-theme') || 'system'; app.themeKey = t; if (typeof syncUI === 'function') syncUI(); });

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
        const byIdx = btns[Number(params.view)];
        if (byIdx) byIdx.click();
      }
    
    };
  })();

  return {
    applyParams(params) {
      if (__applyParams) __applyParams(params);
    },
  };
}
