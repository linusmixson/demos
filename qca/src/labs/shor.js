// Auto-modularized SPA Lab Module: shor.js (Zero-Build Native ES Module)
const TEMPLATE = "<!-- HERO STAGE -->\n    <section class=\"qca-panel overflow-hidden\">\n      <!-- Quiet Top Control Bar: Factoring Target + Playback Dock -->\n      <div class=\"flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n        <div class=\"flex flex-wrap items-center gap-2\">\n          <!-- Composite Target N selector -->\n          <div class=\"qca-track\" role=\"radiogroup\" aria-label=\"Composite Number N\">\n            <button data-n=\"15\" class=\"n-btn qca-pill-sm\">N = 15</button>\n            <button data-n=\"21\" class=\"n-btn qca-pill-sm\">N = 21</button>\n            <button data-n=\"33\" class=\"n-btn qca-pill-sm\">N = 33</button>\n            <button data-n=\"35\" class=\"n-btn qca-pill-sm\">N = 35</button>\n          </div>\n          <label class=\"inline-flex items-center gap-1.5 text-[11.5px] text-[var(--muted-foreground)] pl-1\">\n            <span>Base a</span>\n            <select data-id=\"sel-base\" class=\"qca-select font-mono tabular-nums\"></select>\n          </label>\n          <label class=\"inline-flex items-center gap-1.5 text-[11.5px] text-[var(--muted-foreground)] pl-1 cursor-pointer\" title=\"Collapse work register |a^x mod N⟩ before QFT† to visually reveal the periodic Dirac comb (same QFT probabilities by deferred measurement)\">\n            <input data-id=\"chk-collapse-work\" type=\"checkbox\" checked class=\"accent-[var(--primary)]\" />\n            <span>Collapse work reg</span>\n          </label>\n        </div>\n\n        <!-- Minimal Circuit Playback & Measurement Dock -->\n        <div class=\"flex flex-wrap items-center gap-1.5\">\n          <button data-id=\"btn-play\" class=\"qca-icon-btn !bg-[var(--primary)] !text-[var(--primary-foreground)] !border-transparent px-3\" title=\"Run / Pause Gate-by-Gate Circuit (Space)\">\n            <span data-id=\"play-icon\">&#9646;&#9646;</span>\n            <span data-id=\"play-label\">Pause</span>\n          </button>\n          <button data-id=\"btn-step-back\" class=\"qca-icon-btn\" title=\"Uncompute Previous Gate U† (Left Arrow)\">&#9666;</button>\n          <button data-id=\"btn-step-fwd\" class=\"qca-icon-btn\" title=\"Apply Next Gate U (Right Arrow)\">&#9656;</button>\n          <button data-id=\"btn-jump-end\" class=\"qca-icon-btn px-2.5\" title=\"Run full circuit through QFT† immediately\">Run QFT&dagger;</button>\n          <button data-id=\"btn-reset\" class=\"qca-icon-btn\" title=\"Reset to |0…0⟩|1⟩ (R)\">&#8635;</button>\n\n          <span class=\"qca-divider mx-0.5\"></span>\n\n          <button data-id=\"btn-sample\" class=\"qca-icon-btn !border-[var(--primary)] px-3\" title=\"Sample 1 Born-rule measurement from the live quantum state &amp; factor via continued fractions\">\n            Sample Shot\n          </button>\n          <button data-id=\"btn-sample100\" class=\"qca-icon-btn px-2.5\" title=\"Fire 100 Born-rule shots from the live quantum distribution\">\n            100&times;\n          </button>\n        </div>\n      </div>\n\n      <!-- Subtle Stage Progress Strip -->\n      <div class=\"px-4 sm:px-5 py-2 border-b border-[var(--card-border)] bg-[var(--content)] flex flex-wrap items-center justify-between gap-2 text-xs\">\n        <div class=\"flex items-center gap-2 min-w-0\">\n          <span data-id=\"stage-pill\" class=\"px-2 py-0.5 rounded-md font-mono text-[11px] bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--card-border)] shrink-0\">Stage 1</span>\n          <span data-id=\"gate-label\" class=\"font-mono text-[11.5px] text-[var(--foreground)] truncate\">Initializing |0…0⟩ ⊗ |1⟩</span>\n        </div>\n        <div class=\"flex items-center gap-3 font-mono text-[11px] tabular-nums text-[var(--muted-foreground)] shrink-0\">\n          <span data-id=\"gate-progress\">Gate 0 / 0</span>\n          <span data-id=\"hilbert-badge\">12 qubits &middot; 4,096 amp</span>\n        </div>\n      </div>\n\n      <!-- Main High-DPI Interactive Visualization Canvas -->\n      <div class=\"relative w-full h-[430px] sm:h-[490px] select-none overflow-hidden\">\n        <canvas data-id=\"stage-canvas\" class=\"w-full h-full\"></canvas>\n      </div>\n\n      <!-- Delicate Stage Footer: Visualization Switcher -->\n      <div class=\"qca-dock-bar px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-[var(--muted-foreground)]\">\n        <div class=\"flex flex-wrap items-center gap-3 min-w-0\">\n          <div data-id=\"view-track\" class=\"qca-track overflow-x-auto no-scrollbar max-w-full\" role=\"radiogroup\" aria-label=\"Visualization Mode\">\n            <button data-view=\"dual\" class=\"view-btn qca-pill-sm shrink-0\">Register + QFT Spectrum</button>\n            <button data-view=\"joint\" class=\"view-btn qca-pill-sm shrink-0\">Joint (x, aˣ mod N) Map</button>\n            <button data-view=\"circuit\" class=\"view-btn qca-pill-sm shrink-0\">Circuit Timeline</button>\n          </div>\n          <span data-id=\"view-caption\" class=\"hidden md:inline truncate\">\n            Soap-bubble register orbs &amp; entanglement harp above live Fourier interference\n          </span>\n        </div>\n        <span class=\"font-mono text-[11px] opacity-70 shrink-0 hidden sm:block\">\n          S sample &middot; M view\n        </span>\n      </div>\n    </section>\n\n    <!-- Classical Continued-Fractions Post-Processing & Telemetry Strip -->\n    <section class=\"grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch\">\n      <!-- Open Hairline Factoring Result Readout -->\n      <div class=\"lg:col-span-8 qca-panel px-4 sm:px-5 py-3.5 flex flex-col justify-between gap-2\">\n        <div class=\"flex flex-wrap items-center justify-between gap-2\">\n          <span class=\"text-[11.5px] font-medium text-[var(--muted-foreground)]\">Born-Rule Measurement &amp; Continued-Fractions Decoder</span>\n          <span data-id=\"shot-stats\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">0 shots &middot; 0% factored</span>\n        </div>\n        <div data-id=\"factor-headline\" class=\"text-[15px] sm:text-base font-medium font-mono tabular-nums text-[var(--foreground)]\">\n          Run circuit through QFT&dagger; to concentrate period peaks, then sample a shot.\n        </div>\n        <div data-id=\"factor-trace\" class=\"text-[11.5px] font-mono tabular-nums text-[var(--muted-foreground)] leading-relaxed\">\n          Period r of f(x) = aˣ mod N is encoded in the constructive interference spikes at k &approx; s &middot; Q / r.\n        </div>\n      </div>\n\n      <!-- Compact Quantum Telemetry Panel -->\n      <div class=\"lg:col-span-4 qca-panel px-4 sm:px-5 py-3.5 grid grid-cols-2 gap-3 text-xs\">\n        <div>\n          <div class=\"text-[11px] text-[var(--muted-foreground)]\">Exact Register</div>\n          <div data-id=\"kpi-qubits\" class=\"text-sm font-mono font-medium tabular-nums text-[var(--foreground)] mt-0.5\">8 + 4 = 12q</div>\n          <div data-id=\"kpi-dim\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">4,096 amp</div>\n        </div>\n        <div>\n          <div class=\"text-[11px] text-[var(--muted-foreground)]\">Register Entropy</div>\n          <div data-id=\"kpi-ent\" class=\"text-sm font-mono font-medium tabular-nums text-[var(--foreground)] mt-0.5\">0.00 bits</div>\n          <div data-id=\"kpi-ent-sub\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">Product state</div>\n        </div>\n        <div>\n          <div class=\"text-[11px] text-[var(--muted-foreground)]\">Work Register</div>\n          <div data-id=\"kpi-work\" class=\"text-sm font-mono font-medium tabular-nums text-[var(--foreground)] mt-0.5\">|1⟩</div>\n          <div data-id=\"kpi-work-sub\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">Unmeasured</div>\n        </div>\n        <div>\n          <div class=\"text-[11px] text-[var(--muted-foreground)]\">State Norm</div>\n          <div data-id=\"kpi-norm\" class=\"text-sm font-mono font-medium tabular-nums text-[var(--foreground)] mt-0.5\">1.000000</div>\n          <div data-id=\"kpi-ms\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">0.0 ms</div>\n        </div>\n      </div>\n    </section>";

export function mountLab(rootEl, host) {
  rootEl.innerHTML = TEMPLATE;
  const document = host.doc;
  const window = host.win;
  const requestAnimationFrame = host.raf;

  let __applyParams = null;

  (function () {

    'use strict';

    // =========================================================================
    // 1. MULTI-THEME PALETTE SYSTEM (Synchronized with 1D, 2D & 3D QCA Labs)
    // =========================================================================

    const THEME_ORDER = ['system', 'scientific', 'vertigo', 'phosphor', 'kintsugi'];
    const VIEW_ORDER = ['dual', 'joint', 'circuit'];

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
          key: 'scientific', light: true, bgCss: '#fcfbf7', fg: '#141923', muted: '#525d70',
          grid: 'rgba(20, 25, 35, 0.10)', primary: '#0c4a6e', accent: '#c2410c',
          stops: [[12,74,110],[15,118,110],[180,110,12],[194,65,12],[29,78,216]]
        };
      }
      if (tk === 'vertigo') {
        return {
          key: 'vertigo', light: true, bgCss: '#ffffff', fg: '#050811', muted: '#4c5d7a',
          grid: 'rgba(0, 85, 255, 0.10)', primary: '#ff3d00', accent: '#0055ff',
          stops: [[0,85,255],[0,180,216],[255,61,0],[217,0,119],[79,70,229]]
        };
      }
      if (tk === 'phosphor') {
        return {
          key: 'phosphor', light: false, bgCss: '#040a06', fg: '#c4ffe0', muted: '#5da682',
          grid: 'rgba(34, 229, 139, 0.11)', primary: '#22e58b', accent: '#ffb830',
          stops: [[16,185,129],[34,229,139],[140,255,190],[255,184,48],[56,240,175]]
        };
      }
      if (tk === 'kintsugi') {
        return {
          key: 'kintsugi', light: true, bgCss: '#f9f4ea', fg: '#1d1916', muted: '#6b5f53',
          grid: 'rgba(60, 42, 20, 0.10)', primary: '#b42318', accent: '#b8860b',
          stops: [[30,41,59],[71,85,105],[184,134,11],[180,35,24],[120,80,35]]
        };
      }
      const light = detectHostTheme() === 'light';
      if (light) {
        return {
          key: 'system', light: true, bgCss: '#fcfdff', fg: '#0d1320', muted: '#5a667a',
          grid: 'rgba(13, 19, 32, 0.08)', primary: '#0284c7', accent: '#d97706',
          stops: [[2,132,199],[13,148,136],[217,119,6],[225,29,72],[29,78,216]]
        };
      }
      return {
        key: 'system', light: false, bgCss: '#070a10', fg: '#edf2fa', muted: '#8a9ab5',
        grid: 'rgba(148, 163, 184, 0.09)', primary: '#38bdf8', accent: '#f59e0b',
        stops: [[56,189,248],[45,212,191],[251,191,36],[251,113,133],[96,165,250]]
      };
    }

    function sampleStop(stops, t) {
      const u = ((t % 1) + 1) % 1;
      const x = u * 5;
      const i0 = Math.floor(x) % 5, i1 = (i0 + 1) % 5, f = x - Math.floor(x);
      const a = stops[i0], b = stops[i1];
      return [
        Math.round(a[0] + (b[0] - a[0]) * f),
        Math.round(a[1] + (b[1] - a[1]) * f),
        Math.round(a[2] + (b[2] - a[2]) * f)
      ];
    }

    // =========================================================================
    // 2. NUMBER THEORY & CONTINUED FRACTIONS (EXACT CLASSICAL POST-PROCESSING)
    // =========================================================================

    function gcd(a, b) {
      a = Math.abs(a); b = Math.abs(b);
      while (b) { const t = a % b; a = b; b = t; }
      return a;
    }

    function modPow(base, exp, mod) {
      let res = 1, b = ((base % mod) + mod) % mod, e = exp;
      while (e > 0) {
        if (e & 1) res = (res * b) % mod;
        b = (b * b) % mod;
        e >>>= 1;
      }
      return res;
    }

    function modInv(a, mod) {
      let t = 0, newT = 1, r = mod, newR = ((a % mod) + mod) % mod;
      while (newR !== 0) {
        const q = Math.floor(r / newR);
        [t, newT] = [newT, t - q * newT];
        [r, newR] = [newR, r - q * newR];
      }
      return t < 0 ? t + mod : t;
    }

    function coprimeBases(N) {
      const out = [];
      for (let a = 2; a < N - 1; a++) if (gcd(a, N) === 1) out.push(a);
      return out;
    }

    // Exact continued-fractions convergents p_k / q_k of m / Q with q_k < N
    function continuedFractionConvergents(num, den, maxDen) {
      const convs = [];
      let n = num, d = den;
      let hPrev2 = 0, hPrev1 = 1, kPrev2 = 1, kPrev1 = 0;
      while (d !== 0) {
        const q = Math.floor(n / d);
        const h = q * hPrev1 + hPrev2;
        const k = q * kPrev1 + kPrev2;
        if (k > maxDen) break;
        if (k > 0) convs.push({ p: h, q: k });
        hPrev2 = hPrev1; hPrev1 = h;
        kPrev2 = kPrev1; kPrev1 = k;
        const rem = n - q * d;
        n = d; d = rem;
      }
      return convs;
    }

    // Extract factors from measured QFT integer m using exact Shor post-processing
    function decodeShorShot(m, Q, a, N) {
      if (m === 0) {
        return { ok: false, m, reason: 'Measured m = 0 (trivial DC harmonic) — sample again!' };
      }
      const convs = continuedFractionConvergents(m, Q, N);
      // Test each convergent denominator r' and small multiples (2*r', 3*r' < N)
      const candidates = [];
      for (const c of convs) {
        if (c.q >= 2 && !candidates.includes(c.q)) candidates.push(c.q);
        if (c.q * 2 >= 2 && c.q * 2 < N && !candidates.includes(c.q * 2)) candidates.push(c.q * 2);
      }
      let foundPeriod = 0;
      for (const r of candidates) {
        if (modPow(a, r, N) === 1) { foundPeriod = r; break; }
      }
      if (!foundPeriod) {
        return { ok: false, m, convs, reason: `m/${Q} = ${(m/Q).toFixed(4)} → convergents [${convs.map(c=>c.p+'/'+c.q).join(', ')}] did not yield period r` };
      }
      if (foundPeriod % 2 !== 0) {
        return { ok: false, m, r: foundPeriod, convs, reason: `Recovered odd period r = ${foundPeriod} — pick another base a or resample` };
      }
      const x = modPow(a, foundPeriod / 2, N);
      if (x === N - 1 || x === 1) {
        return { ok: false, m, r: foundPeriod, convs, reason: `Recovered r = ${foundPeriod}, but a^(r/2) ≡ ${x === 1 ? '1' : '-1'} (mod ${N}) (trivial root)` };
      }
      const f1 = gcd(x - 1, N);
      const f2 = gcd(x + 1, N);
      const p = (f1 > 1 && f1 < N) ? f1 : ((f2 > 1 && f2 < N) ? f2 : 0);
      if (p) {
        return {
          ok: true, m, r: foundPeriod, p, q: N / p, x, convs,
          detail: `m = ${m} → ${m}/${Q} ≈ ${convs[convs.length - 1].p}/${convs[convs.length - 1].q} → r = ${foundPeriod} → gcd(${a}^${foundPeriod/2} ± 1, ${N}) = {${p}, ${N / p}}`
        };
      }
      return { ok: false, m, r: foundPeriod, convs, reason: `Recovered r = ${foundPeriod}, trivial gcd` };
    }

    // =========================================================================
    // 3. EXACT 2^N QUANTUM STATEVECTOR ENGINE FOR SHOR'S ALGORITHM
    // =========================================================================

    const TARGETS = {
      15: { N: 15, nc: 8, nw: 4, defaultA: 7 },
      21: { N: 21, nc: 9, nw: 5, defaultA: 2 },
      33: { N: 33, nc: 9, nw: 6, defaultA: 7 },
      35: { N: 35, nc: 10, nw: 6, defaultA: 2 }
    };

    const app = {
      themeKey: 'system',
      view: 'dual', // 'dual' | 'joint' | 'circuit'
      N: 15,
      a: 7,
      collapseWork: true,
      playing: true,
      stepIdx: 0,
      lastStepMs: 0,
      // Shots
      totalShots: 0,
      factoredShots: 0,
      lastShot: null,
      shotCounts: null,
      // Pre-collapse snapshot for exact U† stepping back across measurement
      preMeasureRe: null,
      preMeasureIm: null,
      measuredWorkVal: -1
    };

    const sim = {
      nc: 8, nw: 4, totalQ: 12,
      Q: 256, Wdim: 16, dim: 4096,
      re: null, im: null,
      gates: [],
      bloch: [],       // [{x,y,z,r,S,p1}] for all totalQ qubits (0..nc-1 = counting, nc..totalQ-1 = work)
      countProb: null, // Float32Array(Q) marginal probability P(x)
      countPhase: null,// Float32Array(Q) dominant phase arg(psi)
      workProb: null,  // Float32Array(Wdim)
      interEnt: 0,     // mean counting-qubit local entropy (tracks entanglement with work register!)
      norm: 1.0,
      truePeriod: 4    // computed solely for optional dashed theoretical peak markers after QFT†
    };

    function h2(p) {
      if (p <= 1e-12 || p >= 1 - 1e-12) return 0;
      return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
    }

    // Index mapping: state index = (x << nw) | y, where x ∈ [0, 2^nc) is counting register and y ∈ [0, 2^nw) is work register!
    // Counting qubit j (0 = MSB of x for standard QFT ordering, or bit (nc - 1 - j)):
    // Let counting qubit j correspond to bit (nw + j) of index (so j=0 is LSB of x, j=nc-1 is MSB of x).
    // Work qubit k corresponds to bit k of index (k = 0..nw-1).

    function buildCircuit() {
      const gates = [];
      const { nc, nw } = sim;
      const { N, a } = app;

      // Stage 1: Hadamard superposition on all counting qubits
      for (let j = 0; j < nc; j++) {
        gates.push({ type: 'H', stage: 1, stageName: 'Stage 1 · Superposition', q: nw + j, wire: j, label: `H(c${j}) — uniform superposition` });
      }

      // Stage 2: Controlled modular exponentiation U^(2^j): |x>|y> -> |x>|y * a^(2^j) mod N>
      for (let j = 0; j < nc; j++) {
        const mult = modPow(a, 1 << j, N);
        gates.push({
          type: 'CMOD', stage: 2, stageName: 'Stage 2 · Modular Exp',
          ctrl: nw + j, wire: j, mult, invMult: modInv(mult, N),
          label: `C-U(×${mult} mod ${N}) controlled by c${j} (a^${1 << j})`
        });
      }

      // Stage 3: Optional Born-rule measurement of work register (collapses counting register to periodic comb!)
      if (app.collapseWork) {
        gates.push({
          type: 'MEAS_W', stage: 3, stageName: 'Stage 3 · Work Collapse',
          wire: -1, label: `Measure work register |aˣ mod ${N}⟩ → periodic comb`
        });
      }

      // Stage 4: Exact Inverse Quantum Fourier Transform (QFT†) on counting register
      // 4a) Bit-reversal SWAPs across counting register
      for (let j = 0; j < (nc >> 1); j++) {
        const k = nc - 1 - j;
        gates.push({
          type: 'SWAP', stage: 4, stageName: 'Stage 4 · Inverse QFT†',
          q1: nw + j, q2: nw + k, w1: j, w2: k,
          label: `SWAP(c${j}, c${k}) — QFT† bit reversal`
        });
      }
      // 4b) Controlled inverse phase rotations & Hadamards (standard textbook QFT†!)
      for (let j = 0; j < nc; j++) {
        for (let m = 0; m < j; m++) {
          const pow = j - m + 1; // angle = -2*pi / 2^pow
          gates.push({
            type: 'CPHASE', stage: 4, stageName: 'Stage 4 · Inverse QFT†',
            q1: nw + m, q2: nw + j, w1: m, w2: j,
            angle: -(2 * Math.PI) / (1 << pow),
            label: `C-R†_${pow}(c${m}, c${j}) — phase interference`
          });
        }
        gates.push({
          type: 'H', stage: 4, stageName: 'Stage 4 · Inverse QFT†',
          q: nw + j, wire: j,
          label: `H(c${j}) — QFT† interference`
        });
      }

      sim.gates = gates;
    }

    function initShor(N, a) {
      const cfg = TARGETS[N];
      app.N = cfg.N;
      app.a = a;
      sim.nc = cfg.nc;
      sim.nw = cfg.nw;
      sim.totalQ = cfg.nc + cfg.nw;
      sim.Q = 1 << cfg.nc;
      sim.Wdim = 1 << cfg.nw;
      sim.dim = 1 << sim.totalQ;
      sim.re = new Float32Array(sim.dim);
      sim.im = new Float32Array(sim.dim);
      sim.countProb = new Float32Array(sim.Q);
      sim.countPhase = new Float32Array(sim.Q);
      sim.workProb = new Float32Array(sim.Wdim);

      // Compute reference period r purely for post-QFT theoretical peak markers
      let r = 1, v = a % N;
      while (v !== 1 && r < N) { v = (v * a) % N; r++; }
      sim.truePeriod = r;

      // Exact initial quantum state: |0...0>_count ⊗ |0...01>_work  (index = 1!)
      sim.re[1] = 1.0;

      app.stepIdx = 0;
      app.preMeasureRe = null;
      app.preMeasureIm = null;
      app.measuredWorkVal = -1;
      app.totalShots = 0;
      app.factoredShots = 0;
      app.lastShot = null;
      app.shotCounts = new Uint32Array(sim.Q);

      buildCircuit();
      analyzeShor();
      updateShotReadout();
    }

    // --- Exact Unitary Gate Kernels on 2^N Float32Array Statevector ---

    function gateH(bitPos) {
      const bit = 1 << bitPos, step = bit << 1, dim = sim.dim, re = sim.re, im = sim.im;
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

    function gateSWAP(b1, b2) {
      const m1 = 1 << b1, m2 = 1 << b2, dim = sim.dim, re = sim.re, im = sim.im;
      for (let i = 0; i < dim; i++) {
        if ((i & m1) && !(i & m2)) {
          const j = (i ^ m1) | m2;
          let t = re[i]; re[i] = re[j]; re[j] = t;
          t = im[i]; im[i] = im[j]; im[j] = t;
        }
      }
    }

    function gateCPhase(b1, b2, angle) {
      const m1 = 1 << b1, m2 = 1 << b2, mask = m1 | m2;
      const dim = sim.dim, re = sim.re, im = sim.im;
      const c = Math.cos(angle), s = Math.sin(angle);
      for (let i = 0; i < dim; i++) {
        if ((i & mask) === mask) {
          const r = re[i], m = im[i];
          re[i] = r * c - m * s;
          im[i] = r * s + m * c;
        }
      }
    }

    function gateCModMul(ctrlBitPos, mult) {
      // Exact controlled unitary permutation |x>|y> -> |x>|(y * mult) mod N> for y < N (identity for y >= N)
      const cMask = 1 << ctrlBitPos;
      const Wdim = sim.Wdim, Q = sim.Q, N = app.N, nw = sim.nw;
      const re = sim.re, im = sim.im;
      const tmpR = new Float32Array(Wdim), tmpI = new Float32Array(Wdim);
      // Precompute exact permutation map on [0, Wdim)
      const perm = new Int32Array(Wdim);
      for (let y = 0; y < Wdim; y++) perm[y] = y < N ? (y * mult) % N : y;

      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        if (!(base & cMask)) continue;
        for (let y = 0; y < Wdim; y++) {
          const ty = perm[y];
          tmpR[ty] = re[base + y];
          tmpI[ty] = im[base + y];
        }
        for (let y = 0; y < Wdim; y++) {
          re[base + y] = tmpR[y];
          im[base + y] = tmpI[y];
        }
      }
    }

    function gateMeasureWork() {
      // Save exact pre-measurement statevector for clean step-back undo
      app.preMeasureRe = new Float32Array(sim.re);
      app.preMeasureIm = new Float32Array(sim.im);

      const Wdim = sim.Wdim, Q = sim.Q, nw = sim.nw, re = sim.re, im = sim.im;
      const probs = new Float64Array(Wdim);
      let total = 0;
      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        for (let y = 0; y < Wdim; y++) {
          const p = re[base + y] * re[base + y] + im[base + y] * im[base + y];
          probs[y] += p; total += p;
        }
      }
      // Sample work outcome y* via Born rule
      let r = Math.random() * total, chosen = 1;
      for (let y = 0; y < Wdim; y++) {
        r -= probs[y];
        if (r <= 0) { chosen = y; break; }
      }
      const inv = 1 / Math.sqrt(Math.max(1e-12, probs[chosen]));
      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        for (let y = 0; y < Wdim; y++) {
          if (y === chosen) { re[base + y] *= inv; im[base + y] *= inv; }
          else { re[base + y] = 0; im[base + y] = 0; }
        }
      }
      app.measuredWorkVal = chosen;
    }

    function applyGateStep(g, dir) {
      const t0 = performance.now();
      if (g.type === 'H') {
        gateH(g.q);
      } else if (g.type === 'SWAP') {
        gateSWAP(g.q1, g.q2);
      } else if (g.type === 'CPHASE') {
        gateCPhase(g.q1, g.q2, g.angle * dir);
      } else if (g.type === 'CMOD') {
        gateCModMul(g.ctrl, dir > 0 ? g.mult : g.invMult);
      } else if (g.type === 'MEAS_W') {
        if (dir > 0) {
          gateMeasureWork();
        } else if (app.preMeasureRe) {
          sim.re.set(app.preMeasureRe);
          sim.im.set(app.preMeasureIm);
          app.measuredWorkVal = -1;
        }
      }
      app.lastStepMs = performance.now() - t0;
    }

    function stepForward() {
      if (app.stepIdx >= sim.gates.length) {
        app.playing = false;
        syncUI();
        return false;
      }
      applyGateStep(sim.gates[app.stepIdx], 1);
      app.stepIdx++;
      analyzeShor();
      if (app.stepIdx === sim.gates.length) {
        app.playing = false;
        // Automatically take 1 inaugural Born-rule shot upon completing QFT†!
        sampleShots(1);
      }
      syncUI();
      return true;
    }

    function stepBackward() {
      if (app.stepIdx <= 0) return false;
      app.stepIdx--;
      applyGateStep(sim.gates[app.stepIdx], -1);
      analyzeShor();
      syncUI();
      return true;
    }

    function runToEnd() {
      app.playing = false;
      const t0 = performance.now();
      while (app.stepIdx < sim.gates.length) {
        applyGateStep(sim.gates[app.stepIdx], 1);
        app.stepIdx++;
      }
      app.lastStepMs = performance.now() - t0;
      analyzeShor();
      sampleShots(1);
      syncUI();
    }

    function analyzeShor() {
      const { nc, nw, totalQ, Q, Wdim, dim, re, im } = sim;

      // 1) Marginal counting & work distributions + total norm
      sim.countProb.fill(0);
      sim.countPhase.fill(0);
      sim.workProb.fill(0);
      let norm = 0;
      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        let cp = 0, bestP = -1, bestPh = 0;
        for (let y = 0; y < Wdim; y++) {
          const ar = re[base + y], ai = im[base + y];
          const p = ar * ar + ai * ai;
          if (p > 0) {
            cp += p;
            sim.workProb[y] += p;
            if (p > bestP) { bestP = p; bestPh = Math.atan2(ai, ar); }
          }
        }
        sim.countProb[x] = cp;
        sim.countPhase[x] = bestPh;
        norm += cp;
      }
      sim.norm = norm;

      // 2) Exact single-qubit Bloch vectors & local entropies across counting + work registers
      sim.bloch = new Array(totalQ);
      let sumCountS = 0;
      for (let q = 0; q < totalQ; q++) {
        // Order: 0..nc-1 are counting qubits (bit nw + q), nc..totalQ-1 are work qubits (bit q - nc)
        const bitPos = q < nc ? (nw + q) : (q - nc);
        const bit = 1 << bitPos, step = bit << 1;
        let p0 = 0, p1 = 0, cr = 0, ci = 0;
        for (let i = 0; i < dim; i += step) {
          for (let j = i; j < i + bit; j++) {
            const k = j + bit;
            const ar = re[j], ai = im[j], br = re[k], bi = im[k];
            p0 += ar * ar + ai * ai;
            p1 += br * br + bi * bi;
            cr += ar * br + ai * bi;
            ci += ai * br - ar * bi;
          }
        }
        const bx = 2 * cr, by = -2 * ci, bz = p0 - p1;
        const r = Math.min(1, Math.hypot(bx, by, bz));
        const S = h2(0.5 * (1 + r));
        if (q < nc) sumCountS += S;
        sim.bloch[q] = { x: bx, y: by, z: bz, r, S, p1 };
      }
      sim.interEnt = sumCountS / nc;
    }

    function sampleShots(count) {
      const Q = sim.Q, probs = sim.countProb;
      let totalP = 0;
      for (let x = 0; x < Q; x++) totalP += probs[x];
      if (totalP < 1e-9) return;

      let lastRes = null;
      for (let s = 0; s < count; s++) {
        let r = Math.random() * totalP, m = 0;
        for (let x = 0; x < Q; x++) {
          r -= probs[x];
          if (r <= 0) { m = x; break; }
        }
        app.shotCounts[m]++;
        const res = decodeShorShot(m, Q, app.a, app.N);
        app.totalShots++;
        if (res.ok) app.factoredShots++;
        lastRes = res;
      }
      app.lastShot = lastRes;
      updateShotReadout();
    }

    function updateShotReadout() {
      const head = document.getElementById('factor-headline');
      const trace = document.getElementById('factor-trace');
      const stats = document.getElementById('shot-stats');

      const rate = app.totalShots > 0 ? Math.round((app.factoredShots / app.totalShots) * 100) : 0;
      stats.textContent = `${app.totalShots} shot${app.totalShots === 1 ? '' : 's'} · ${rate}% factored`;

      if (!app.lastShot) {
        head.textContent = `Target N = ${app.N} with base a = ${app.a} — evolving exact 2^${sim.totalQ} statevector…`;
        trace.textContent = `Q = ${sim.Q} counting states, ${sim.Wdim} work states. Complete QFT† to reveal constructive period peaks k ≈ s·Q/r.`;
        return;
      }
      const s = app.lastShot;
      if (s.ok) {
        head.textContent = `Factored: ${app.N} = ${s.p} × ${s.q}  (period r = ${s.r})`;
        trace.textContent = s.detail;
      } else {
        head.textContent = `Shot m = ${s.m} did not factor ${app.N} — click Sample Shot again`;
        trace.textContent = s.reason;
      }
    }

    // =========================================================================
    // 4. HIGH-DPI VISUALIZATIONS (Register+QFT Spectrum, Joint 2D Map, Circuit)
    // =========================================================================

    const canvas = document.getElementById('stage-canvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      return { w, h, dpr };
    }

    function renderStage() {
      const { w, h, dpr } = resizeCanvas();
      const pal = getPalette();
      ctx.fillStyle = pal.bgCss;
      ctx.fillRect(0, 0, w, h);

      if (app.view === 'joint') renderJointMap(w, h, dpr, pal);
      else if (app.view === 'circuit') renderCircuitView(w, h, dpr, pal);
      else renderDualStage(w, h, dpr, pal);
    }

    // --- VIEW 1: Register Bloch-Purity Harp + Live QFT Interference Spectrum ---
    function renderDualStage(w, h, dpr, pal) {
      const { nc, nw, totalQ, Q, bloch, countProb, countPhase } = sim;
      const topH = Math.round(h * 0.36);

      // Divider between Register Harp and QFT Spectrum
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = Math.max(1, dpr);
      ctx.beginPath(); ctx.moveTo(16 * dpr, topH); ctx.lineTo(w - 16 * dpr, topH); ctx.stroke();

      // 1) Top Strip: Counting Qubits (left) & Work Qubits (right) with Entanglement Harp Arcs
      const padX = 28 * dpr;
      const gapReg = 28 * dpr;
      const availW = w - padX * 2 - gapReg;
      const slot = availW / totalQ;
      const orbR = Math.min(slot * 0.34, 17 * dpr);
      const orbY = topH * 0.62;

      const xOf = (q) => padX + (q + 0.5) * slot + (q >= nc ? gapReg : 0);

      // Register bracket labels
      ctx.fillStyle = pal.muted;
      ctx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`COUNTING REGISTER (c0…c${nc - 1} · Q = ${Q})`, padX, 18 * dpr);
      ctx.textAlign = 'right';
      ctx.fillText(`WORK REGISTER (w0…w${nw - 1} · mod ${app.N})`, w - padX, 18 * dpr);

      // Glowing exterior-bubble-clipped inter-register entanglement harp arcs
      const cArc = pal.stops[2];
      const nowSec = performance.now() * 0.001;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, topH);
      for (let q = 0; q < totalQ; q++) {
        const cx = xOf(q);
        ctx.moveTo(cx + orbR + 2.5 * dpr, orbY);
        ctx.arc(cx, orbY, orbR + 2.5 * dpr, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');
      for (let c = 0; c < nc; c++) {
        const sc = bloch[c].S;
        if (sc < 0.04) continue;
        for (let k = 0; k < nw; k++) {
          const sw = bloch[nc + k].S;
          const str = Math.min(sc, sw);
          if (str < 0.04) continue;
          const x1 = xOf(c), x2 = xOf(nc + k);
          const arch = Math.min(orbY - 22 * dpr, 18 * dpr + Math.abs(x2 - x1) * 0.14);
          const lg = ctx.createLinearGradient(x1, orbY, x2, orbY);
          const aMid = (0.08 + 0.28 * str).toFixed(3);
          lg.addColorStop(0, `rgba(${cArc[0]},${cArc[1]},${cArc[2]},0)`);
          lg.addColorStop(0.14, `rgba(${cArc[0]},${cArc[1]},${cArc[2]},${aMid})`);
          lg.addColorStop(0.86, `rgba(${cArc[0]},${cArc[1]},${cArc[2]},${aMid})`);
          lg.addColorStop(1, `rgba(${cArc[0]},${cArc[1]},${cArc[2]},0)`);
          ctx.strokeStyle = lg;
          ctx.lineWidth = (0.85 + 1.35 * str) * dpr;
          ctx.beginPath();
          ctx.moveTo(x1, orbY - orbR * 0.35);
          ctx.quadraticCurveTo((x1 + x2) * 0.5, orbY - arch, x2, orbY - orbR * 0.35);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Active gate wire highlight
      const curGate = app.stepIdx > 0 ? sim.gates[app.stepIdx - 1] : null;

      // Draw every qubit as a razor-thin translucent soap-bubble Bloch sphere
      for (let q = 0; q < totalQ; q++) {
        const cx = xOf(q), cy = orbY, b = bloch[q];
        const isWork = q >= nc;
        const isActiveWire = curGate && (
          (curGate.wire === q) || (curGate.w1 === q) || (curGate.w2 === q) ||
          (curGate.type === 'MEAS_W' && isWork) || (curGate.type === 'CMOD' && isWork)
        );
        const col = isWork ? pal.stops[2] : pal.stops[0];
        const rgb = `rgb(${col[0]},${col[1]},${col[2]})`;

        // Delicate floating contact caustic beneath bubble
        if (pal.key !== 'scientific') {
          const causY = cy + orbR + 6 * dpr;
          const cg = ctx.createRadialGradient(cx, causY, 1, cx, causY, orbR * 0.88);
          cg.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${pal.light ? 0.14 : 0.22})`);
          cg.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cx, causY, orbR * 0.88, orbR * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Local entropy mist inside bubble
        if (b.S > 0.04) {
          const gc = isWork ? pal.stops[2] : pal.stops[0];
          const grad = ctx.createRadialGradient(cx, cy, orbR * 0.05, cx, cy, orbR);
          grad.addColorStop(0, `rgba(${gc[0]},${gc[1]},${gc[2]},${(0.38 * b.S).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${gc[0]},${gc[1]},${gc[2]},0.02)`);
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(cx, cy, orbR - 0.5 * dpr, 0, Math.PI * 2); ctx.fill();
        }

        // Grazing-angle Fresnel soap-film rim
        const fres = ctx.createRadialGradient(cx, cy, orbR * 0.78, cx, cy, orbR);
        fres.addColorStop(0, 'rgba(255,255,255,0)');
        fres.addColorStop(0.84, 'rgba(255,255,255,0)');
        fres.addColorStop(0.95, `rgba(${col[0]},${col[1]},${col[2]},${pal.light ? 0.18 : 0.26})`);
        fres.addColorStop(1, pal.light ? 'rgba(15,23,42,0.20)' : 'rgba(226,242,255,0.28)');
        ctx.fillStyle = fres;
        ctx.beginPath(); ctx.arc(cx, cy, orbR, 0, Math.PI * 2); ctx.fill();

        // Thin-film rotating iridescent meniscus (1.1px)
        if (pal.key !== 'scientific' && typeof ctx.createConicGradient === 'function') {
          const cg2 = ctx.createConicGradient(nowSec * 0.55 + q * 0.9, cx, cy);
          const ra = pal.light ? 0.36 : 0.44;
          cg2.addColorStop(0.0, `rgba(92,240,255,${ra})`);
          cg2.addColorStop(0.3, `rgba(250,145,232,${ra})`);
          cg2.addColorStop(0.6, `rgba(255,220,128,${ra})`);
          cg2.addColorStop(1.0, `rgba(92,240,255,${ra})`);
          ctx.strokeStyle = cg2;
          ctx.lineWidth = 1.15 * dpr;
          ctx.beginPath(); ctx.arc(cx, cy, orbR - 0.5 * dpr, 0, Math.PI * 2); ctx.stroke();
        }

        // Equator guide hairline
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 0.75 * dpr;
        ctx.beginPath(); ctx.ellipse(cx, cy, orbR * 0.96, orbR * 0.30, 0, 0, Math.PI * 2); ctx.stroke();

        // Outer gossamer shell / active gate ring
        ctx.strokeStyle = isActiveWire ? pal.primary : (pal.light ? 'rgba(13,19,32,0.22)' : 'rgba(226,232,240,0.24)');
        ctx.lineWidth = (isActiveWire ? 1.85 : 0.85) * dpr;
        ctx.beginPath(); ctx.arc(cx, cy, orbR, 0, Math.PI * 2); ctx.stroke();

        // Bloch vector arrow
        const px = cx + (b.x + b.y * 0.35) * orbR * 0.78;
        const py = cy + (-b.z + b.y * 0.25) * orbR * 0.78;
        if (b.r > 0.04) {
          ctx.strokeStyle = rgb;
          ctx.lineWidth = 1.8 * dpr;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
          ctx.fillStyle = rgb;
          ctx.beginPath(); ctx.arc(px, py, 2.5 * dpr, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = `rgb(${cArc[0]},${cArc[1]},${cArc[2]})`;
          ctx.beginPath(); ctx.arc(cx, cy, 3.0 * dpr, 0, Math.PI * 2); ctx.fill();
        }

        // Tiny crisp window catchlight
        if (pal.key !== 'scientific') {
          ctx.fillStyle = pal.light ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.42)';
          ctx.beginPath();
          ctx.ellipse(cx - orbR * 0.36, cy - orbR * 0.38, orbR * 0.18, orbR * 0.085, -0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isActiveWire ? pal.fg : pal.muted;
        ctx.font = `${Math.round(9.5 * dpr)}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(isWork ? `w${q - nc}` : `c${q}`, cx, cy + orbR + 13 * dpr);
      }

      // 2) Bottom Stage: Exact Counting-Register Probability & Phase Spectrum P(x)
      const plotX = 36 * dpr, plotW = w - 58 * dpr;
      const plotTop = topH + 38 * dpr, plotBot = h - 30 * dpr, plotH = plotBot - plotTop;

      // Axis baseline & title
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = Math.max(1, dpr);
      ctx.beginPath(); ctx.moveTo(plotX, plotBot); ctx.lineTo(plotX + plotW, plotBot); ctx.stroke();

      const inQFT = app.stepIdx > 0 && sim.gates[Math.min(app.stepIdx - 1, sim.gates.length - 1)].stage === 4;
      ctx.fillStyle = pal.muted;
      ctx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(
        inQFT ? `QFT† INTERFERENCE SPECTRUM P(k) · k ∈ [0, ${Q - 1}] (hue = phase)` : `COUNTING REGISTER DISTRIBUTION P(x) · x ∈ [0, ${Q - 1}]`,
        plotX, topH + 17 * dpr
      );

      // Peak scaling (auto-scales smoothly so uniform superposition AND sharp QFT spikes are both legible!)
      let maxP = 0;
      for (let x = 0; x < Q; x++) if (countProb[x] > maxP) maxP = countProb[x];
      const scaleMax = Math.max(maxP * 1.12, 1.5 / Q);

      // Subtle theoretical period-harmonic guide lines s * Q / r once QFT† finishes!
      if (app.stepIdx === sim.gates.length) {
        const r = sim.truePeriod;
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.lineWidth = 1 * dpr;
        for (let s = 1; s < r; s++) {
          const kx = plotX + (s / r) * plotW;
          ctx.beginPath(); ctx.moveTo(kx, plotTop); ctx.lineTo(kx, plotBot); ctx.stroke();
          ctx.fillStyle = pal.muted;
          ctx.textAlign = 'center';
          ctx.font = `${Math.round(9 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.fillText(`${s}/${r}`, kx, plotTop - 4 * dpr);
        }
        ctx.restore();
      }

      // Draw all Q counting amplitudes as phase-colored spectral bars
      const barW = Math.max(1.2 * dpr, plotW / Q);
      for (let x = 0; x < Q; x++) {
        const p = countProb[x];
        if (p < 1e-7) continue;
        const bh = Math.max(1.5 * dpr, (p / scaleMax) * plotH);
        const bx = plotX + (x / Q) * plotW;
        const col = sampleStop(pal.stops, countPhase[x] / (2 * Math.PI) + 0.5);
        ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        ctx.fillRect(bx, plotBot - bh, Math.max(1, barW * 0.85), bh);
      }

      // Highlight the last sampled Born-rule outcome m with a crisp needle!
      if (app.lastShot) {
        const mx = plotX + (app.lastShot.m / Q) * plotW + barW * 0.4;
        ctx.strokeStyle = app.lastShot.ok ? pal.primary : pal.accent;
        ctx.lineWidth = 1.6 * dpr;
        ctx.beginPath(); ctx.moveTo(mx, plotTop); ctx.lineTo(mx, plotBot + 4 * dpr); ctx.stroke();
        ctx.fillStyle = app.lastShot.ok ? pal.primary : pal.accent;
        ctx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = mx > w * 0.82 ? 'right' : 'left';
        ctx.fillText(`m = ${app.lastShot.m}`, mx + (mx > w * 0.82 ? -5 : 5) * dpr, plotTop + 11 * dpr);
      }

      // X-axis tick labels
      ctx.fillStyle = pal.muted;
      ctx.font = `${Math.round(9.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      for (let t = 0; t <= 4; t++) {
        const val = Math.round((t / 4) * (Q - 1));
        ctx.fillText(String(val), plotX + (t / 4) * plotW, plotBot + 16 * dpr);
      }
    }

    // --- VIEW 2: Full 2D Joint State Map |ψ(x, y)|² across Counting (x) × Work (y) ---
    function renderJointMap(w, h, dpr, pal) {
      const { Q, nw, re, im } = sim;
      const N = app.N;
      const padL = 48 * dpr, padR = 24 * dpr, padT = 36 * dpr, padB = 34 * dpr;
      const mapW = w - padL - padR, mapH = h - padT - padB;

      ctx.fillStyle = pal.muted;
      ctx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`JOINT QUANTUM AMPLITUDE MAP |ψ(x, y)|² · x ∈ [0,${Q - 1}] × y = aˣ mod ${N} ∈ [0,${N - 1}]`, padL, 20 * dpr);

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = Math.max(1, dpr);
      ctx.strokeRect(padL, padT, mapW, mapH);

      let maxP = 0;
      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        for (let y = 0; y < N; y++) {
          const p = re[base + y] * re[base + y] + im[base + y] * im[base + y];
          if (p > maxP) maxP = p;
        }
      }
      const invMax = 1 / Math.max(1e-9, maxP);
      const cw = Math.max(1.6 * dpr, mapW / Q);
      const ch = Math.max(3.0 * dpr, mapH / N);

      for (let x = 0; x < Q; x++) {
        const base = x << nw;
        const px = padL + (x / Q) * mapW;
        for (let y = 0; y < N; y++) {
          const ar = re[base + y], ai = im[base + y];
          const p = ar * ar + ai * ai;
          if (p < maxP * 0.004) continue;
          const v = Math.pow(Math.min(1, p * invMax), 0.55);
          const col = sampleStop(pal.stops, Math.atan2(ai, ar) / (2 * Math.PI) + 0.5);
          const py = padT + (1 - (y + 1) / N) * mapH;
          ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(0.22 + 0.78 * v).toFixed(3)})`;
          ctx.fillRect(px, py, Math.max(1.4, cw), Math.max(2, ch * 0.88));
        }
      }

      // Y-axis ticks (work register values 0..N-1)
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'right';
      ctx.font = `${Math.round(9.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (let t = 0; t <= 4; t++) {
        const yv = Math.round((t / 4) * (N - 1));
        const py = padT + (1 - yv / Math.max(1, N - 1)) * mapH + 3 * dpr;
        ctx.fillText(`|${yv}⟩`, padL - 6 * dpr, py);
      }
      // X-axis ticks
      ctx.textAlign = 'center';
      for (let t = 0; t <= 4; t++) {
        const xv = Math.round((t / 4) * (Q - 1));
        ctx.fillText(String(xv), padL + (t / 4) * mapW, padT + mapH + 16 * dpr);
      }
    }

    // --- VIEW 3: Live Quantum Circuit Timeline with Gate Playhead ---
    function renderCircuitView(w, h, dpr, pal) {
      const { nc, nw, totalQ, gates } = sim;
      const padL = 56 * dpr, padR = 26 * dpr, padT = 36 * dpr, padB = 26 * dpr;
      const cw = w - padL - padR, ch = h - padT - padB;
      const rowH = ch / totalQ;

      ctx.fillStyle = pal.muted;
      ctx.font = `${Math.round(10 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`EXACT GATE-BY-GATE CIRCUIT TIMELINE (${gates.length} unitary/measurement operations)`, padL, 20 * dpr);

      const yOf = (wire) => padT + (wire + 0.5) * rowH;

      // Draw horizontal qubit wires
      for (let q = 0; q < totalQ; q++) {
        const y = yOf(q);
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = Math.max(1, dpr);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.textAlign = 'right';
        ctx.font = `${Math.round(9.5 * dpr)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(q < nc ? `c${q}` : `w${q - nc}`, padL - 8 * dpr, y + 3 * dpr);
      }

      // Draw every gate along the timeline
      const gx = (i) => padL + ((i + 0.5) / Math.max(1, gates.length)) * cw;
      const cPrim = pal.stops[0], cAcc = pal.stops[3], cGold = pal.stops[2];

      for (let i = 0; i < gates.length; i++) {
        const g = gates[i];
        const x = gx(i);
        const done = i < app.stepIdx;
        const isCur = i === app.stepIdx - 1;
        const alpha = done ? 0.92 : 0.24;

        if (g.type === 'H') {
          const y = yOf(g.wire);
          const sz = Math.min(rowH * 0.65, 11 * dpr);
          ctx.fillStyle = `rgba(${cPrim[0]},${cPrim[1]},${cPrim[2]},${alpha})`;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        } else if (g.type === 'CMOD') {
          const yc = yOf(g.wire), yw0 = yOf(nc), yw1 = yOf(totalQ - 1);
          ctx.strokeStyle = `rgba(${cAcc[0]},${cAcc[1]},${cAcc[2]},${alpha})`;
          ctx.lineWidth = (isCur ? 2.2 : 1.3) * dpr;
          ctx.beginPath(); ctx.moveTo(x, yc); ctx.lineTo(x, yw0); ctx.stroke();
          ctx.fillStyle = `rgba(${cAcc[0]},${cAcc[1]},${cAcc[2]},${alpha})`;
          ctx.beginPath(); ctx.arc(x, yc, 3.2 * dpr, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(x - 4.5 * dpr, yw0 - rowH * 0.3, 9 * dpr, (yw1 - yw0) + rowH * 0.6);
        } else if (g.type === 'MEAS_W') {
          const yw0 = yOf(nc), yw1 = yOf(totalQ - 1);
          ctx.fillStyle = `rgba(${cGold[0]},${cGold[1]},${cGold[2]},${alpha})`;
          ctx.fillRect(x - 5 * dpr, yw0 - rowH * 0.35, 10 * dpr, (yw1 - yw0) + rowH * 0.7);
        } else if (g.type === 'SWAP' || g.type === 'CPHASE') {
          const y1 = yOf(g.w1), y2 = yOf(g.w2);
          const col = g.type === 'SWAP' ? cGold : cPrim;
          ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`;
          ctx.lineWidth = (isCur ? 1.8 : 1.0) * dpr;
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
          ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha})`;
          ctx.beginPath(); ctx.arc(x, y1, 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y2, 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Glowing vertical playhead
      const px = padL + (app.stepIdx / Math.max(1, gates.length)) * cw;
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath(); ctx.moveTo(px, padT - 4 * dpr); ctx.lineTo(px, h - padB + 4 * dpr); ctx.stroke();
    }

    // =========================================================================
    // 5. UI SYNC & CONTROLS
    // =========================================================================

    function populateBases(N, selectedA) {
      const sel = document.getElementById('sel-base');
      sel.innerHTML = '';
      for (const a of coprimeBases(N)) {
        const opt = document.createElement('option');
        opt.value = String(a); opt.textContent = String(a);
        if (a === selectedA) opt.selected = true;
        sel.appendChild(opt);
      }
    }

    function syncUI() {
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === app.themeKey;
        btn.className = 'theme-btn qca-pill-sm shrink-0 ' + (
          active ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                 : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });
      document.querySelectorAll('.n-btn').forEach(btn => {
        const active = Number(btn.dataset.n) === app.N;
        btn.className = 'n-btn qca-pill-sm';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      document.querySelectorAll('.view-btn').forEach(btn => {
        const active = btn.dataset.view === app.view;
        btn.className = 'view-btn qca-pill-sm shrink-0';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });

      document.getElementById('play-icon').innerHTML = app.playing ? '&#9646;&#9646;' : '&#9654;';
      document.getElementById('play-label').textContent = app.playing ? 'Pause' : (app.stepIdx >= sim.gates.length ? 'Done' : 'Play');

      const cur = app.stepIdx > 0 ? sim.gates[app.stepIdx - 1] : null;
      document.getElementById('stage-pill').textContent = cur ? cur.stageName : 'Stage 0 · Init';
      document.getElementById('gate-label').textContent = cur ? cur.label : `Initialized |0…0⟩_count ⊗ |1⟩_work (N = ${app.N}, a = ${app.a})`;
      document.getElementById('gate-progress').textContent = `Gate ${app.stepIdx} / ${sim.gates.length}`;
      document.getElementById('hilbert-badge').textContent = `${sim.totalQ} qubits · ${sim.dim.toLocaleString()} amp`;

      document.getElementById('kpi-qubits').textContent = `${sim.nc} + ${sim.nw} = ${sim.totalQ}q`;
      document.getElementById('kpi-dim').textContent = `${sim.dim.toLocaleString()} amp`;
      document.getElementById('kpi-ent').textContent = `${sim.interEnt.toFixed(3)} bits`;
      document.getElementById('kpi-ent-sub').textContent = sim.interEnt > 0.05 ? 'Entangled registers' : 'Separable / collapsed';
      document.getElementById('kpi-work').textContent = app.measuredWorkVal >= 0 ? `|${app.measuredWorkVal}⟩` : (app.stepIdx > sim.nc ? 'Superposition' : '|1⟩');
      document.getElementById('kpi-work-sub').textContent = app.measuredWorkVal >= 0 ? 'Periodic comb' : 'Unmeasured';
      document.getElementById('kpi-norm').textContent = sim.norm.toFixed(6);
      document.getElementById('kpi-ms').textContent = `${app.lastStepMs.toFixed(2)} ms`;

      const cap = document.getElementById('view-caption');
      if (app.view === 'dual') cap.textContent = 'Bloch-purity orbs & entanglement harp above live counting-register Fourier interference';
      else if (app.view === 'joint') cap.textContent = '2D joint probability map |ψ(x, y)|² revealing the periodic orbit y = aˣ mod N';
      else cap.textContent = 'Live gate-by-gate quantum circuit diagram with active unitary playhead';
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

    document.querySelectorAll('.n-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const N = Number(btn.dataset.n);
        const a = TARGETS[N].defaultA;
        populateBases(N, a);
        app.playing = true;
        initShor(N, a);
        syncUI();
      });
    });

    document.getElementById('sel-base').addEventListener('change', e => {
      app.playing = true;
      initShor(app.N, Number(e.target.value));
      syncUI();
    });

    document.getElementById('chk-collapse-work').addEventListener('change', e => {
      app.collapseWork = e.target.checked;
      app.playing = true;
      initShor(app.N, app.a);
      syncUI();
    });

    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => { app.view = btn.dataset.view; syncUI(); });
    });

    document.getElementById('btn-play').addEventListener('click', () => {
      if (app.stepIdx >= sim.gates.length) { initShor(app.N, app.a); app.playing = true; }
      else app.playing = !app.playing;
      syncUI();
    });
    document.getElementById('btn-step-fwd').addEventListener('click', () => { app.playing = false; stepForward(); });
    document.getElementById('btn-step-back').addEventListener('click', () => { app.playing = false; stepBackward(); });
    document.getElementById('btn-jump-end').addEventListener('click', runToEnd);
    document.getElementById('btn-reset').addEventListener('click', () => { app.playing = true; initShor(app.N, app.a); syncUI(); });
    document.getElementById('btn-sample').addEventListener('click', () => sampleShots(1));
    document.getElementById('btn-sample100').addEventListener('click', () => sampleShots(100));

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (app.stepIdx >= sim.gates.length) { initShor(app.N, app.a); app.playing = true; }
        else app.playing = !app.playing;
        syncUI();
      } else if (e.code === 'ArrowRight') { app.playing = false; stepForward(); }
      else if (e.code === 'ArrowLeft') { app.playing = false; stepBackward(); }
      else if (e.key === 'r' || e.key === 'R') { app.playing = true; initShor(app.N, app.a); syncUI(); }
      else if (e.key === 's' || e.key === 'S') sampleShots(1);
      else if (e.key === 'm' || e.key === 'M') {
        app.view = VIEW_ORDER[(VIEW_ORDER.indexOf(app.view) + 1) % VIEW_ORDER.length];
        syncUI();
      } else if (e.key === 't' || e.key === 'T') {
        app.themeKey = THEME_ORDER[(THEME_ORDER.indexOf(app.themeKey) + 1) % THEME_ORDER.length];
        try { /* theme managed by SPA core/theme.js */ } catch (_) {}
        document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme");
        syncUI();
      }
    });

    // =========================================================================
    // 6. MAIN ANIMATION LOOP
    // =========================================================================

    let accum = 0, lastNow = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      if (app.playing && app.stepIdx < sim.gates.length) {
        // Pace Hadamards & C-U gates cleanly (~6 gates/s), accelerate QFT† phase rotations (~22 gates/s) so the full circuit completes in ~5 seconds!
        const nextGate = sim.gates[app.stepIdx];
        const rate = nextGate.type === 'CPHASE' ? 26 : (nextGate.type === 'CMOD' ? 4.5 : 8.5);
        accum += dt * rate;
        if (accum >= 1) {
          accum = 0;
          stepForward();
        }
      }
      renderStage();
      requestAnimationFrame(loop);
    }

    // Boot
    try { const s = localStorage.getItem('qca-theme'); if (s && THEME_ORDER.includes(s)) { app.themeKey = s; document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme"); } } catch (_) {}
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (app.themeKey === 'system') syncUI(); });
    populateBases(15, 7);
    initShor(15, 7);
    syncUI();
    requestAnimationFrame(loop);
  

    // Wire SPA global theme sync into this lab instance
    window.addEventListener('themechange', (ev) => { const t = ev?.detail?.theme || document.getElementById('app-shell')?.getAttribute('data-theme') || 'system'; app.themeKey = t; if (typeof syncUI === 'function') syncUI(); });

    // Sync initial theme from SPA shell immediately on mount
    const __initT = document.getElementById('app-shell')?.getAttribute('data-theme') || 'system';
    window.addEventListener('themechange', () => {});
    host.notifyTheme(__initT);

    // Expose deep-link / ⌘K preset parameter handler
    __applyParams = function (params) {
      if (!params) return;
      
      if (params.n) {
        const b = document.querySelector('.n-btn[data-n="' + params.n + '"]');
        if (b) b.click();
      }
      if (params.a) {
        const sel = document.getElementById('sel-base');
        if (sel) { sel.value = String(params.a); sel.dispatchEvent(new Event('change')); }
      }
      if (params.view) {
        const b = document.querySelector('.view-btn[data-view="' + params.view + '"]');
        if (b) b.click();
      }
    
    };
  })();

  return {
    applyParams(params) {
      if (__applyParams) __applyParams(params);
    },
  };
}
