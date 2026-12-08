// Auto-modularized SPA Lab Module: lab1d.js (Zero-Build Native ES Module)
const TEMPLATE = "<!-- ACT I: Hero Stage — Immediate Visual Focus -->\n    <section class=\"qca-panel overflow-hidden\">\n      <!-- Quiet Top Stage Bar: Rule Tabs + Minimal Playback Dock -->\n      <div class=\"flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n        <div class=\"qca-track overflow-x-auto no-scrollbar max-w-full\" role=\"tablist\" aria-label=\"QCA Rule\">\n          <button data-rule=\"goldilocks\" class=\"rule-btn qca-pill-sm shrink-0\">Goldilocks</button>\n          <button data-rule=\"xor\" class=\"rule-btn qca-pill-sm shrink-0\">Quantum XOR</button>\n          <button data-rule=\"walk\" class=\"rule-btn qca-pill-sm shrink-0\">Soliton Walk</button>\n          <button data-rule=\"ising\" class=\"rule-btn qca-pill-sm shrink-0\">Kicked Ising</button>\n          <button data-rule=\"scrambler\" class=\"rule-btn qca-pill-sm shrink-0\">Scrambler</button>\n          <button data-rule=\"custom\" class=\"rule-btn qca-pill-sm shrink-0\">Custom</button>\n        </div>\n\n        <!-- Delicate Playback Dock -->\n        <div class=\"flex items-center gap-1.5\">\n          <button data-id=\"btn-undo-collapse\" class=\"hidden qca-icon-btn !bg-[var(--secondary)] !text-[var(--secondary-foreground)]\">\n            ↶ Undo\n          </button>\n          <button data-id=\"btn-play\" title=\"Play / Pause (Space)\" class=\"qca-icon-btn min-w-[70px] !bg-[var(--primary)] !text-[var(--primary-foreground)] !border-transparent hover:opacity-90\">\n            <span data-id=\"play-icon\">❚❚</span>\n            <span data-id=\"play-label\">Pause</span>\n          </button>\n          <button data-id=\"btn-step-back\" title=\"Step Backward U† (←)\" class=\"qca-icon-btn\">‹</button>\n          <button data-id=\"btn-step-fwd\" title=\"Step Forward U (→)\" class=\"qca-icon-btn\">›</button>\n          <button data-id=\"btn-reverse\" title=\"Reverse Time U† (V)\" class=\"qca-icon-btn min-w-[82px]\">\n            <span data-id=\"rev-label\">Forward</span>\n          </button>\n          <button data-id=\"btn-reset\" title=\"Reset State (R)\" class=\"qca-icon-btn\">↺</button>\n          <span class=\"text-[11.5px] font-mono tabular-nums text-[var(--muted-foreground)] pl-1.5 min-w-[54px] text-right\">\n            t <span data-id=\"time-readout\" class=\"text-[var(--foreground)]\">0.00</span>\n          </span>\n        </div>\n      </div>\n\n      <!-- Generous Living Quantum Canvas -->\n      <div class=\"relative w-full\">\n        <canvas data-id=\"canvas-hero\" class=\"w-full h-[300px] sm:h-[345px] cursor-pointer\"></canvas>\n      </div>\n\n      <!-- Whisper-Quiet Legend & Live Hover Readout -->\n      <div class=\"flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 px-4 sm:px-5 py-2 border-t border-[var(--card-border)] text-[11.5px] text-[var(--muted-foreground)]\">\n        <div class=\"flex flex-wrap items-center gap-x-4 gap-y-1\">\n          <span class=\"inline-flex items-center gap-1.5\">\n            <span data-id=\"swatch-conc\" class=\"inline-block w-2.5 h-0.5 rounded-full\"></span>\n            Direct entanglement\n          </span>\n          <span class=\"inline-flex items-center gap-1.5\">\n            <span data-id=\"swatch-mi\" class=\"inline-block w-2.5 h-0.5 rounded-full\"></span>\n            Multipartite web\n          </span>\n          <span class=\"inline-flex items-center gap-1.5\">\n            <span data-id=\"swatch-mist\" class=\"inline-block w-2 h-2 rounded-full border\"></span>\n            Local entropy mist\n          </span>\n        </div>\n        <span data-id=\"orb-telemetry\" class=\"font-mono tabular-nums text-[11.5px]\">\n          Click any qubit to measure\n        </span>\n      </div>\n\n      <!-- Docked Parameter Ribbon -->\n      <div class=\"qca-dock-bar flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-2.5 text-[11.5px]\">\n        <div class=\"flex flex-wrap items-center gap-x-3.5 gap-y-2\">\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Initial</span>\n            <select data-id=\"select-init\" class=\"qca-select\">\n              <option value=\"single\">Single |1⟩</option>\n              <option value=\"two\">Two Colliding</option>\n              <option value=\"plus\">Superposition |+⟩</option>\n              <option value=\"bell\">Bell Pair</option>\n              <option value=\"domain\">Domain Wall</option>\n              <option value=\"neel\">Alternating |1010…⟩</option>\n            </select>\n          </label>\n\n          <span class=\"hidden sm:inline-block qca-divider\"></span>\n\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>On click</span>\n            <select data-id=\"select-click\" class=\"qca-select\">\n              <option value=\"measure\">Measure</option>\n              <option value=\"flip\">Flip X</option>\n              <option value=\"hadamard\">Hadamard</option>\n            </select>\n          </label>\n\n          <span class=\"hidden sm:inline-block qca-divider\"></span>\n\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>Pace</span>\n            <input data-id=\"slider-speed\" type=\"range\" min=\"0.2\" max=\"2.5\" step=\"0.1\" value=\"0.9\" class=\"qca-range w-20\" />\n          </label>\n        </div>\n\n        <div class=\"flex items-center gap-2.5\">\n          <span data-id=\"unitary-status\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">\n            Unitary · 2¹⁰ states\n          </span>\n          <button data-id=\"btn-tune-toggle\" class=\"qca-icon-btn\">\n            <span data-id=\"tune-label\">Configure ▾</span>\n          </button>\n        </div>\n      </div>\n\n      <!-- Collapsible Advanced Configuration & Rule Notes Drawer -->\n      <div data-id=\"tune-drawer\" class=\"hidden border-t border-[var(--card-border)] bg-[var(--content)] px-4 sm:px-5 py-3 space-y-3 text-xs\">\n        <div class=\"flex flex-wrap items-center justify-between gap-3\">\n          <p data-id=\"rule-description\" class=\"text-[var(--muted-foreground)] leading-relaxed max-w-2xl\">\n            Controlled-Hadamard whenever ≥ 1 neighbor is |1⟩ (Hillberry et al.). Generates structured small-world entanglement webs without collapsing into featureless noise.\n          </p>\n          <div class=\"flex flex-wrap items-center gap-3 shrink-0\">\n            <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n              <span>Qubits</span>\n              <select data-id=\"select-n\" class=\"qca-select font-mono\">\n                <option value=\"8\">8 (256)</option>\n                <option value=\"10\" selected>10 (1024)</option>\n                <option value=\"12\">12 (4096)</option>\n              </select>\n            </label>\n            <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n              <span>Boundary</span>\n              <select data-id=\"select-bc\" class=\"qca-select\">\n                <option value=\"ring\">Ring</option>\n                <option value=\"open\">Open</option>\n              </select>\n            </label>\n          </div>\n        </div>\n\n        <div data-id=\"custom-controls\" class=\"hidden flex flex-wrap items-center gap-4 pt-2.5 border-t border-[var(--card-border)]\">\n          <span class=\"text-[var(--muted-foreground)]\">Apply local gate when neighbors are</span>\n          <label class=\"inline-flex items-center gap-1.5 cursor-pointer\">\n            <input data-id=\"trig-0\" type=\"checkbox\" class=\"accent-[var(--primary)]\" /> <span class=\"font-mono\">00</span>\n          </label>\n          <label class=\"inline-flex items-center gap-1.5 cursor-pointer\">\n            <input data-id=\"trig-1\" type=\"checkbox\" checked class=\"accent-[var(--primary)]\" /> <span class=\"font-mono\">01 / 10</span>\n          </label>\n          <label class=\"inline-flex items-center gap-1.5 cursor-pointer\">\n            <input data-id=\"trig-2\" type=\"checkbox\" checked class=\"accent-[var(--primary)]\" /> <span class=\"font-mono\">11</span>\n          </label>\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>θ</span>\n            <input data-id=\"custom-theta\" type=\"range\" min=\"0.1\" max=\"3.14\" step=\"0.05\" value=\"1.57\" class=\"qca-range w-20\" />\n            <span data-id=\"custom-theta-val\" class=\"font-mono tabular-nums text-[var(--foreground)]\">0.50π</span>\n          </label>\n          <label class=\"inline-flex items-center gap-2 text-[var(--muted-foreground)]\">\n            <span>φ</span>\n            <input data-id=\"custom-phi\" type=\"range\" min=\"0\" max=\"3.14\" step=\"0.05\" value=\"0.79\" class=\"qca-range w-20\" />\n            <span data-id=\"custom-phi-val\" class=\"font-mono tabular-nums text-[var(--foreground)]\">0.25π</span>\n          </label>\n        </div>\n      </div>\n    </section>\n\n    <!-- ACT II: Synchronized Twin Exhibition Plates -->\n    <section class=\"grid grid-cols-1 lg:grid-cols-12 gap-4\">\n\n      <!-- Left: Spacetime Worldsheet -->\n      <div class=\"lg:col-span-7 qca-panel overflow-hidden flex flex-col\">\n        <div class=\"flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n          <h2 class=\"text-[13px] font-semibold tracking-[-0.01em] text-[var(--foreground)]\">\n            Spacetime Worldsheet\n          </h2>\n          <div class=\"qca-track\">\n            <button data-lens=\"unified\" class=\"lens-btn qca-pill-sm\">Unified</button>\n            <button data-lens=\"entropy\" class=\"lens-btn qca-pill-sm\">Entropy</button>\n            <button data-lens=\"interference\" class=\"lens-btn qca-pill-sm\">Phase</button>\n          </div>\n        </div>\n        <div class=\"relative w-full flex-1\">\n          <canvas data-id=\"canvas-spacetime\" class=\"w-full h-[290px] sm:h-[320px]\"></canvas>\n        </div>\n        <div class=\"flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2 border-t border-[var(--card-border)] text-[11px] text-[var(--muted-foreground)]\">\n          <span data-id=\"spacetime-telemetry\" class=\"font-mono tabular-nums\">Space horizontal · Time downward · Right: S(t)</span>\n          <span class=\"font-mono tabular-nums\">Page limit <span data-id=\"page-limit-readout\">4.28</span> bits</span>\n        </div>\n      </div>\n\n      <!-- Right: Hilbert Constellation -->\n      <div class=\"lg:col-span-5 qca-panel overflow-hidden flex flex-col\">\n        <div class=\"flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n          <h2 class=\"text-[13px] font-semibold tracking-[-0.01em] text-[var(--foreground)]\">\n            Hilbert Constellation\n          </h2>\n          <div class=\"qca-track\">\n            <button data-hview=\"constellation\" class=\"hview-btn qca-pill-sm\">Constellation</button>\n            <button data-hview=\"spectrum\" class=\"hview-btn qca-pill-sm\">Top States</button>\n          </div>\n        </div>\n        <div class=\"relative w-full flex-1\">\n          <canvas data-id=\"canvas-hilbert\" class=\"w-full h-[290px] sm:h-[320px] cursor-crosshair\"></canvas>\n        </div>\n        <div class=\"flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2 border-t border-[var(--card-border)] text-[11px] text-[var(--muted-foreground)]\">\n          <span data-id=\"hilbert-telemetry\" class=\"font-mono tabular-nums truncate\">Hover a star to project |x⟩ onto the chain</span>\n          <span class=\"font-mono tabular-nums shrink-0\">Hue = phase</span>\n        </div>\n      </div>\n    </section>\n\n    <!-- ACT III: Open Editorial Telemetry Strip -->\n    <section class=\"py-3.5 border-y border-[var(--card-border)] grid grid-cols-2 sm:grid-cols-4 gap-y-3 sm:divide-x sm:divide-[var(--card-border)]\">\n      <div class=\"px-2 sm:px-5 first:sm:pl-1\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Half-Chain Entanglement</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-half-s\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">0.00</span>\n          <span data-id=\"metric-half-pct\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">/ 4.28 bits</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Local Uncertainty</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-local-s\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">0.00</span>\n          <span class=\"text-[11px] font-mono text-[var(--muted-foreground)]\">/ 1.00 bit</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Active Branches</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-ipr\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">1.0</span>\n          <span data-id=\"metric-ipr-max\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">of 1024</span>\n        </div>\n      </div>\n      <div class=\"px-2 sm:px-5\">\n        <div class=\"text-[11px] text-[var(--muted-foreground)]\">Peak Mutual Info</div>\n        <div class=\"mt-1 flex items-baseline gap-1.5\">\n          <span data-id=\"metric-max-mi\" class=\"text-lg font-mono font-medium tabular-nums text-[var(--foreground)]\">0.00</span>\n          <span data-id=\"metric-norm\" class=\"text-[11px] font-mono tabular-nums text-[var(--muted-foreground)]\">‖Ψ‖ = 1.0000</span>\n        </div>\n      </div>\n    </section>\n\n    <!-- Quiet Footer: Guided Experiments + Collapsible Field Guide -->\n    <footer class=\"space-y-3 pb-2\">\n      <div class=\"flex flex-wrap items-center justify-between gap-3 text-xs\">\n        <div class=\"flex flex-wrap items-center gap-1.5\">\n          <span class=\"text-[11px] font-mono text-[var(--muted-foreground)] mr-1\">Try</span>\n          <button data-id=\"exp-rewind\" class=\"qca-icon-btn\">Scramble &amp; Reverse</button>\n          <button data-id=\"exp-spooky\" class=\"qca-icon-btn\">Measurement Collapse</button>\n          <button data-id=\"exp-soliton\" class=\"qca-icon-btn\">Soliton Collision</button>\n        </div>\n        <button data-id=\"btn-guide-toggle\" class=\"text-[11.5px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition cursor-pointer inline-flex items-center gap-1.5\">\n          <span>How to read this</span>\n          <span data-id=\"guide-chevron\" class=\"font-mono\">▾</span>\n        </button>\n      </div>\n\n      <div data-id=\"guide-body\" class=\"hidden qca-panel px-5 py-4 text-xs text-[var(--muted-foreground)] leading-relaxed\">\n        <div class=\"grid grid-cols-1 md:grid-cols-3 gap-5\">\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">1. Shrinking arrows &amp; entropy mist</div>\n            In a classical automaton, each cell is simply 0 or 1. Here, when a qubit entangles with neighbors, its local state becomes mixed: the Bloch arrow shrinks inward while the translucent mist fills the sphere. Certainty hasn't vanished—it has moved into the arcs.\n          </div>\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">2. Two kinds of quantum arcs</div>\n            <strong class=\"text-[var(--foreground)]\">Direct entanglement filaments</strong> track exact Wootters Concurrence (two-qubit Bell bonds). <strong class=\"text-[var(--foreground)]\">Multipartite arcs</strong> show Quantum Mutual Information woven across three or more qubits simultaneously.\n          </div>\n          <div>\n            <div class=\"font-medium text-[var(--foreground)] mb-1\">3. The 2<sup>N</sup> hidden universe</div>\n            Every star in the constellation is one classical bitstring |x⟩ sized by probability |α<sub>x</sub>|² and colored by complex phase. Click any qubit to measure it and watch half the universe vanish while surviving branches brighten.\n          </div>\n        </div>\n      </div>\n    </footer>";

export function mountLab(rootEl, host) {
  rootEl.innerHTML = TEMPLATE;
  const document = host.doc;
  const window = host.win;
  const requestAnimationFrame = host.raf;

  let __applyParams = null;

  (function () {

    'use strict';

    // =========================================================================
    // 1. EXACT COMPLEX LINEAR ALGEBRA KERNELS (Hermitian Eigenvalues & Wootters)
    // =========================================================================

    // Exact 4x4 (or small NxN) Complex Hermitian Jacobi eigensolver (supports eigenvectors)
    function jacobiHermitian(n, Ar, Ai, needVecs) {
      const Vr = needVecs ? new Float64Array(n * n) : null;
      const Vi = needVecs ? new Float64Array(n * n) : null;
      if (needVecs) for (let i = 0; i < n; i++) Vr[i * n + i] = 1;
      const maxSweeps = 12;
      for (let sweep = 0; sweep < maxSweeps; sweep++) {
        let off = 0;
        for (let p = 0; p < n; p++) {
          for (let q = p + 1; q < n; q++) {
            const pr = Ar[p * n + q], pi = Ai[p * n + q];
            const mag = Math.hypot(pr, pi);
            off += mag;
            if (mag < 1e-13) continue;
            const app = Ar[p * n + p], aqq = Ar[q * n + q];
            const tau = (aqq - app) / (2 * mag);
            const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.hypot(1, tau));
            const c = 1 / Math.hypot(1, t);
            const s = t * c;
            const er = pr / mag, ei = pi / mag;
            const sr = s * er, si = s * ei;
            for (let k = 0; k < n; k++) {
              if (k === p || k === q) continue;
              const kpr = Ar[k * n + p], kpi = Ai[k * n + p];
              const kqr = Ar[k * n + q], kqi = Ai[k * n + q];
              const npr = c * kpr - (sr * kqr + si * kqi);
              const npi = c * kpi - (sr * kqi - si * kqr);
              const nqr = (sr * kpr - si * kpi) + c * kqr;
              const nqi = (sr * kpi + si * kpr) + c * kqi;
              Ar[k * n + p] = npr; Ai[k * n + p] = npi;
              Ar[p * n + k] = npr; Ai[p * n + k] = -npi;
              Ar[k * n + q] = nqr; Ai[k * n + q] = nqi;
              Ar[q * n + k] = nqr; Ai[q * n + k] = -nqi;
            }
            Ar[p * n + p] = app - t * mag;
            Ar[q * n + q] = aqq + t * mag;
            Ar[p * n + q] = 0; Ai[p * n + q] = 0;
            Ar[q * n + p] = 0; Ai[q * n + p] = 0;
            if (needVecs) {
              for (let k = 0; k < n; k++) {
                const vpr = Vr[k * n + p], vpi = Vi[k * n + p];
                const vqr = Vr[k * n + q], vqi = Vi[k * n + q];
                Vr[k * n + p] = c * vpr - (sr * vqr + si * vqi);
                Vi[k * n + p] = c * vpi - (sr * vqi - si * vqr);
                Vr[k * n + q] = (sr * vpr - si * vpi) + c * vqr;
                Vi[k * n + q] = (sr * vpi + si * vpr) + c * vqi;
              }
            }
          }
        }
        if (off < 1e-12) break;
      }
      const evals = new Float64Array(n);
      for (let i = 0; i < n; i++) evals[i] = Ar[i * n + i];
      return { evals, Vr, Vi };
    }

    // Fast O(n^3) Complex Hermitian Householder Tridiagonalization + Implicit QL
    // Operates on lower triangle of (Ar, Ai); returns exact real eigenvalues.
    function hermitianEigenvaluesFast(n, Ar, Ai) {
      if (n <= 4) return jacobiHermitian(n, Ar, Ai, false).evals;
      const d = new Float64Array(n);
      const e = new Float64Array(n);
      const pr = new Float64Array(n);
      const pi = new Float64Array(n);
      for (let i = n - 1; i >= 1; i--) {
        const l = i - 1;
        let h = 0, scale = 0;
        const rowI = i * n;
        for (let k = 0; k <= l; k++) scale += Math.abs(Ar[rowI + k]) + Math.abs(Ai[rowI + k]);
        if (scale === 0) {
          e[i] = 0;
          continue;
        }
        const invScale = 1 / scale;
        for (let k = 0; k <= l; k++) {
          const ar = Ar[rowI + k] * invScale;
          const ai = Ai[rowI + k] * invScale;
          Ar[rowI + k] = ar;
          Ai[rowI + k] = ai;
          h += ar * ar + ai * ai;
        }
        const g = Math.sqrt(h);
        e[i] = scale * g;
        const f = Math.hypot(Ar[rowI + l], Ai[rowI + l]);
        if (f !== 0) {
          h += f * g;
          const fac = 1 + g / f;
          Ar[rowI + l] *= fac;
          Ai[rowI + l] *= fac;
        } else {
          Ar[rowI + l] = g;
          Ai[rowI + l] = 0;
        }
        if (l === 0) continue;
        const invH = 1 / h;
        for (let j = 0; j < i; j++) {
          let sr = 0, si = 0;
          const rowJ = j * n;
          for (let k = 0; k <= j; k++) {
            const ajkr = Ar[rowJ + k], ajki = Ai[rowJ + k];
            const ukr = Ar[rowI + k], uki = -Ai[rowI + k];
            sr += ajkr * ukr - ajki * uki;
            si += ajkr * uki + ajki * ukr;
          }
          for (let k = j + 1; k < i; k++) {
            const ajkr = Ar[k * n + j], ajki = -Ai[k * n + j];
            const ukr = Ar[rowI + k], uki = -Ai[rowI + k];
            sr += ajkr * ukr - ajki * uki;
            si += ajkr * uki + ajki * ukr;
          }
          pr[j] = sr * invH;
          pi[j] = si * invH;
        }
        let hh = 0;
        for (let j = 0; j < i; j++) {
          hh += Ar[rowI + j] * pr[j] - Ai[rowI + j] * pi[j];
        }
        hh *= 0.5 * invH;
        for (let j = 0; j < i; j++) {
          pr[j] -= hh * Ar[rowI + j];
          pi[j] += hh * Ai[rowI + j];
        }
        for (let j = 0; j < i; j++) {
          const ujr = Ar[rowI + j], uji = -Ai[rowI + j];
          const qjr = pr[j], qji = pi[j];
          const rowJ = j * n;
          for (let k = 0; k <= j; k++) {
            const ukr = Ar[rowI + k], uki = -Ai[rowI + k];
            const qkr = pr[k], qki = pi[k];
            Ar[rowJ + k] -= (ujr * qkr + uji * qki) + (qjr * ukr + qji * uki);
            Ai[rowJ + k] -= (uji * qkr - ujr * qki) + (qji * ukr - qjr * uki);
          }
        }
      }
      for (let i = 0; i < n; i++) d[i] = Ar[i * n + i];
      for (let i = 0; i < n - 1; i++) e[i] = e[i + 1];
      e[n - 1] = 0;
      for (let l = 0; l < n; l++) {
        let iter = 0;
        while (true) {
          let m = l;
          while (m < n - 1) {
            const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
            if (Math.abs(e[m]) <= 1e-13 * dd) break;
            m++;
          }
          if (m === l || ++iter > 50) break;
          let g = (d[l + 1] - d[l]) / (2 * e[l]);
          let r = Math.hypot(g, 1);
          g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r));
          let s = 1, c = 1, p = 0;
          for (let i = m - 1; i >= l; i--) {
            const f = s * e[i], b = c * e[i];
            r = Math.hypot(f, g);
            e[i + 1] = r;
            if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
            s = f / r; c = g / r;
            g = d[i + 1] - p;
            r = (d[i] - g) * s + 2 * c * b;
            p = s * r;
            d[i + 1] = g + p;
            g = c * r - b;
          }
          d[l] -= p; e[l] = g; e[m] = 0;
        }
      }
      return d;
    }

    // Reusable 4x4 scratch buffers for Wootters Concurrence & 2-qubit RDM
    const _rhoR = new Float64Array(16), _rhoI = new Float64Array(16);
    const _wrkR = new Float64Array(16), _wrkI = new Float64Array(16);
    const _sqR = new Float64Array(16), _sqI = new Float64Array(16);
    const _tilR = new Float64Array(16), _tilI = new Float64Array(16);
    const _tmpR = new Float64Array(16), _tmpI = new Float64Array(16);
    const _mR = new Float64Array(16), _mI = new Float64Array(16);
    const _ySgn = [1, -1, -1, 1];

    function entropyFromEvals(evals) {
      let S = 0;
      for (let i = 0; i < evals.length; i++) {
        const v = evals[i];
        if (v > 1e-12) S -= v * Math.log2(v);
      }
      return Math.max(0, S);
    }

    // Compute exact S(rho_ij) AND exact Wootters Concurrence C(rho_ij) from _rhoR, _rhoI
    function analyzeTwoQubitRDM() {
      _wrkR.set(_rhoR);
      _wrkI.set(_rhoI);
      const { evals, Vr, Vi } = jacobiHermitian(4, _wrkR, _wrkI, true);
      const S2 = entropyFromEvals(evals);

      // Compute sqrt(rho) = V diag(sqrt(evals)) V^H
      const sw0 = Math.sqrt(Math.max(0, evals[0]));
      const sw1 = Math.sqrt(Math.max(0, evals[1]));
      const sw2 = Math.sqrt(Math.max(0, evals[2]));
      const sw3 = Math.sqrt(Math.max(0, evals[3]));
      const sw = [sw0, sw1, sw2, sw3];

      for (let a = 0; a < 4; a++) {
        for (let b = 0; b < 4; b++) {
          let rr = 0, ri = 0;
          for (let k = 0; k < 4; k++) {
            const w = sw[k];
            const vr1 = Vr[a * 4 + k], vi1 = Vi[a * 4 + k];
            const vr2 = Vr[b * 4 + k], vi2 = -Vi[b * 4 + k];
            rr += w * (vr1 * vr2 - vi1 * vi2);
            ri += w * (vr1 * vi2 + vi1 * vr2);
          }
          _sqR[a * 4 + b] = rr;
          _sqI[a * 4 + b] = ri;
        }
      }

      // tilde(rho) = (Y x Y) rho* (Y x Y)
      for (let a = 0; a < 4; a++) {
        for (let b = 0; b < 4; b++) {
          const s = _ySgn[a] * _ySgn[b];
          _tilR[a * 4 + b] = s * _rhoR[(3 - a) * 4 + (3 - b)];
          _tilI[a * 4 + b] = -s * _rhoI[(3 - a) * 4 + (3 - b)];
        }
      }

      // tmp = sqrt(rho) * tilde(rho)
      for (let a = 0; a < 4; a++) {
        for (let b = 0; b < 4; b++) {
          let rr = 0, ri = 0;
          for (let k = 0; k < 4; k++) {
            rr += _sqR[a * 4 + k] * _tilR[k * 4 + b] - _sqI[a * 4 + k] * _tilI[k * 4 + b];
            ri += _sqR[a * 4 + k] * _tilI[k * 4 + b] + _sqI[a * 4 + k] * _tilR[k * 4 + b];
          }
          _tmpR[a * 4 + b] = rr;
          _tmpI[a * 4 + b] = ri;
        }
      }

      // M = tmp * sqrt(rho) (Hermitian PSD)
      for (let a = 0; a < 4; a++) {
        for (let b = 0; b < 4; b++) {
          let rr = 0, ri = 0;
          for (let k = 0; k < 4; k++) {
            rr += _tmpR[a * 4 + k] * _sqR[k * 4 + b] - _tmpI[a * 4 + k] * _sqI[k * 4 + b];
            ri += _tmpR[a * 4 + k] * _sqI[k * 4 + b] + _tmpI[a * 4 + k] * _sqR[k * 4 + b];
          }
          _mR[a * 4 + b] = rr;
          _mI[a * 4 + b] = ri;
        }
      }

      const { evals: mu } = jacobiHermitian(4, _mR, _mI, false);
      const r0 = Math.sqrt(Math.max(0, mu[0]));
      const r1 = Math.sqrt(Math.max(0, mu[1]));
      const r2 = Math.sqrt(Math.max(0, mu[2]));
      const r3 = Math.sqrt(Math.max(0, mu[3]));
      const mx = Math.max(r0, r1, r2, r3);
      const concurrence = Math.max(0, 2 * mx - (r0 + r1 + r2 + r3));
      return { S2, concurrence };
    }

    // =========================================================================
    // 2. EXACT 2x2 UNITARY PARAMETERIZATION & FRACTIONAL POWER V^s
    // =========================================================================

    function makeUnitary2x2(u00r, u00i, u01r, u01i, u10r, u10i, u11r, u11i) {
      // Determinant det = u00*u11 - u01*u10 = exp(i * 2*alpha)
      const dr = (u00r * u11r - u00i * u11i) - (u01r * u10r - u01i * u10i);
      const di = (u00r * u11i + u00i * u11r) - (u01r * u10i + u01i * u10r);
      const alpha = 0.5 * Math.atan2(di, dr);
      const ca = Math.cos(-alpha), sa = Math.sin(-alpha);
      // W = exp(-i*alpha) * U in SU(2)
      const w00r = ca * u00r - sa * u00i;
      const w00i = ca * u00i + sa * u00r;
      const w01r = ca * u01r - sa * u01i;
      const w01i = ca * u01i + sa * u01r;
      const clamped = Math.max(-1, Math.min(1, w00r));
      const halfTheta = Math.acos(clamped);
      const sinHT = Math.sin(halfTheta);
      let nx = 0, ny = 0, nz = 1;
      if (sinHT > 1e-10) {
        nz = -w00i / sinHT;
        nx = -w01i / sinHT;
        ny = -w01r / sinHT;
      }
      return { alpha, halfTheta, nx, ny, nz };
    }

    function evalUnitaryPower(param, s) {
      const a = param.alpha * s;
      const ht = param.halfTheta * s;
      const ca = Math.cos(a), sa = Math.sin(a);
      const c = Math.cos(ht), sn = Math.sin(ht);
      // W(s) = c I - i sn (nx X + ny Y + nz Z)
      const w00r = c, w00i = -sn * param.nz;
      const w01r = -sn * param.ny, w01i = -sn * param.nx;
      const w10r = sn * param.ny, w10i = -sn * param.nx;
      const w11r = c, w11i = sn * param.nz;
      return [
        ca * w00r - sa * w00i, ca * w00i + sa * w00r,
        ca * w01r - sa * w01i, ca * w01i + sa * w01r,
        ca * w10r - sa * w10i, ca * w10i + sa * w10r,
        ca * w11r - sa * w11i, ca * w11i + sa * w11r
      ];
    }

    const INV_SQRT2 = Math.SQRT1_2;
    const GATE_H = makeUnitary2x2(INV_SQRT2, 0, INV_SQRT2, 0, INV_SQRT2, 0, -INV_SQRT2, 0);

    function makeRyRz(theta, phi) {
      // Rz(phi) * Ry(theta)
      const ct = Math.cos(theta * 0.5), st = Math.sin(theta * 0.5);
      const cp = Math.cos(phi * 0.5), sp = Math.sin(phi * 0.5);
      // Rz(phi) = diag(e^{-i phi/2}, e^{i phi/2})
      return makeUnitary2x2(
        cp * ct, -sp * ct,
        -cp * st, sp * st,
        cp * st, sp * st,
        cp * ct, sp * ct
      );
    }

    function makeRxRz(theta, h) {
      // Rx(theta) * Rz(h)
      const ct = Math.cos(theta * 0.5), st = Math.sin(theta * 0.5);
      const ch = Math.cos(h * 0.5), sh = Math.sin(h * 0.5);
      // Rx = [[ct, -i st], [-i st, ct]], Rz = diag(ch - i sh, ch + i sh)
      return makeUnitary2x2(
        ct * ch, -ct * sh,
        st * sh, -st * ch,
        -st * sh, -st * ch,
        ct * ch, ct * sh
      );
    }

    const GATE_ISING_KICK = makeRxRz(0.44 * Math.PI, 0.25 * Math.PI);
    const GATE_SCRAMBLE_LOCAL = makeRyRz(Math.PI * 0.52, 0.95);

    // =========================================================================
    // 3. EXACT MANY-BODY QCA ENGINE
    // =========================================================================

    const RULES = {
      goldilocks: {
        name: 'Goldilocks T₆',
        type: 'totalistic',
        triggers: [false, true, true],
        gate: GATE_H,
        desc: 'Controlled-Hadamard whenever ≥ 1 neighbor is |1⟩ (Hillberry et al.). Builds rich small-world entanglement webs without collapsing into featureless thermal noise.'
      },
      xor: {
        name: 'Quantum XOR (T₂)',
        type: 'totalistic',
        triggers: [false, true, false],
        gate: GATE_H,
        desc: 'Applies Hadamard only when exactly one neighbor is |1⟩ (quantum Rule 90). Produces self-similar fractal interference diamonds and crisp light-cone arcs.'
      },
      walk: {
        name: 'Interacting Walk',
        type: 'walk',
        J: Math.PI * 0.28,
        Delta: Math.PI * 1.15,
        desc: 'Conserves total excitation count via XXZ hopping + |11⟩ phase interaction. Single excitations travel as Dirac wavepackets; pairs collide, scatter, and entangle.'
      },
      ising: {
        name: 'Kicked Ising',
        type: 'ising',
        phi: Math.PI,
        gate: GATE_ISING_KICK,
        desc: 'Floquet brickwork of nearest-neighbor CZ entanglers followed by non-Clifford Rx·Rz kicks. Bridges graph-state entanglement crystals and quantum chaos.'
      },
      scrambler: {
        name: 'Scrambler',
        type: 'scrambler',
        J: Math.PI * 0.25,
        Delta: Math.PI * 1.0,
        gate: GATE_SCRAMBLE_LOCAL,
        desc: 'Alternating fSim entanglers and magic single-qubit rotations. Rapidly scrambles local info to the Page entanglement limit—yet Reverse Time (U†) untangles it completely!'
      },
      custom: {
        name: 'Custom Totalistic',
        type: 'totalistic',
        triggers: [false, true, true],
        gate: makeRyRz(Math.PI * 0.5, Math.PI * 0.25),
        desc: 'Build your own strictly unitary QCA: toggle neighbor-sum triggers (00, 01/10, 11) and tune the local unitary rotation (θ, φ) live.'
      }
    };

    const state = {
      N: 10,
      dim: 1024,
      ruleKey: 'goldilocks',
      initKey: 'single',
      bc: 'ring',
      clickMode: 'measure',
      speed: 0.9,
      playing: true,
      reversed: false,

      // Discrete base state at step `stepCount` + current half-layer `subLayer` (0 or 1)
      baseRe: null,
      baseIm: null,
      // Live interpolated state (base evolved by fractional s in [0,1] of current subLayer)
      liveRe: null,
      liveIm: null,

      stepCount: 0,      // integer half-steps completed (1 full QCA step = 2 subLayers)
      subProgress: 0,    // [0, 1) within current half-step
      wasMeasured: false,

      // Undo buffer for last measurement collapse
      preCollapseSnapshot: null,

      // Computed live observables
      bloch: [],         // [{rx, ry, rz, r, p1, S, purity, phase, coh}]
      links: [],         // [{i, j, mi, conc, dist}]
      cuts: [],          // [S(0..k)] for k=0..N-2
      halfS: 0,
      pageLimit: 4.28,
      meanLocalS: 0,
      maxMI: 0,
      ipr: 1,
      norm: 1,

      // Spacetime history (array of snapshots per half-step or full-step)
      history: [],
      maxHistory: 54,

      // Interactive & Visual FX state
      hoveredOrb: -1,
      hoveredKet: -1,
      hoveredSTCell: null, // {row, col}
      spacetimeLens: 'unified',
      hilbertView: 'constellation',
      ripples: [],       // [{orb, outcome, t0, partners:[{i, delta}]}]
      ghostStars: [],    // [{idx, p, phase, t0}] stars that just vanished on collapse
      starCoords: [],    // precomputed {x, y, weight} per basis index for fast rendering
      bitCounts: null,
      lastFrameTime: 0,
      animPhase: 0,
      experimentTimer: null
    };

    function allocBuffers(N) {
      const dim = 1 << N;
      state.N = N;
      state.dim = dim;
      state.baseRe = new Float64Array(dim);
      state.baseIm = new Float64Array(dim);
      state.liveRe = new Float64Array(dim);
      state.liveIm = new Float64Array(dim);
      // Page entropy approximation for N/2 qubits: N/2 - 1/(2 ln 2)
      state.pageLimit = Math.max(0.5, (N / 2) - 1 / (2 * Math.LN2));
      document.getElementById('page-limit-readout').textContent = state.pageLimit.toFixed(2);
      document.getElementById('metric-ipr-max').textContent = 'of ' + dim;
      document.getElementById('metric-half-pct').textContent = '/ ' + state.pageLimit.toFixed(2) + ' bits';
      precomputeStarCoords(N, dim);
    }

    // Deterministic layout of all 2^N basis states by Hamming weight (Y) & spatial center of mass (X)
    function precomputeStarCoords(N, dim) {
      const coords = new Array(dim);
      const counts = new Uint8Array(dim);
      for (let x = 0; x < dim; x++) {
        let w = 0, com = 0;
        let hash = 0;
        for (let i = 0; i < N; i++) {
          if ((x >> (N - 1 - i)) & 1) {
            w++;
            com += i;
            hash = ((hash * 31) + (i + 1) * 17) & 0xffff;
          }
        }
        counts[x] = w;
        const normX = w === 0 ? 0.5 : (com / w) / (N - 1);
        // Subtle deterministic spread so equal-COM states form crisp clusters
        const jitterX = (((hash % 97) / 96) - 0.5) * 0.085;
        const jitterY = ((((hash * 7 + x * 13) % 89) / 88) - 0.5) * 0.34;
        coords[x] = {
          w,
          nx: Math.max(0.05, Math.min(0.95, normX + jitterX)),
          wy: w + jitterY
        };
      }
      state.starCoords = coords;
      state.bitCounts = counts;
    }

    function setInitialState() {
      const { N, dim, baseRe, baseIm, initKey } = state;
      baseRe.fill(0);
      baseIm.fill(0);
      const mid = Math.floor(N / 2);
      const oddMid = (mid & 1) ? mid : mid - 1;

      if (initKey === 'single') {
        const idx = 1 << (N - 1 - oddMid);
        baseRe[idx] = 1;
      } else if (initKey === 'two') {
        const q1 = Math.max(1, Math.floor(N * 0.25));
        const q2 = Math.min(N - 2, Math.floor(N * 0.75));
        const idx = (1 << (N - 1 - q1)) | (1 << (N - 1 - q2));
        baseRe[idx] = 1;
      } else if (initKey === 'plus') {
        const idx0 = 0;
        const idx1 = 1 << (N - 1 - oddMid);
        baseRe[idx0] = INV_SQRT2;
        baseRe[idx1] = INV_SQRT2;
      } else if (initKey === 'bell') {
        const q1 = mid - 1, q2 = mid;
        const idx00 = 0;
        const idx11 = (1 << (N - 1 - q1)) | (1 << (N - 1 - q2));
        baseRe[idx00] = INV_SQRT2;
        baseRe[idx11] = INV_SQRT2;
      } else if (initKey === 'domain') {
        let idx = 0;
        for (let i = 0; i < mid; i++) idx |= (1 << (N - 1 - i));
        baseRe[idx] = 1;
      } else if (initKey === 'neel') {
        let idx = 0;
        for (let i = 0; i < N; i += 2) idx |= (1 << (N - 1 - i));
        baseRe[idx] = 1;
      }

      state.liveRe.set(baseRe);
      state.liveIm.set(baseIm);
      state.stepCount = 0;
      state.subProgress = 0;
      state.wasMeasured = false;
      state.preCollapseSnapshot = null;
      state.ripples = [];
      state.ghostStars = [];
      state.history = [];
      updateUndoButton();
      updateStatusBadge();
      computeObservables(true);
      recordHistoryRow(false);
    }

    // =========================================================================
    // 4. STRICTLY UNITARY LAYER OPERATORS (Supporting Forward, Inverse & Smooth s)
    // =========================================================================

    function applySingleQubitControlled(re, im, target, s, triggers, gateParam) {
      const N = state.N, dim = state.dim;
      const mat = evalUnitaryPower(gateParam, s);
      const [u00r, u00i, u01r, u01i, u10r, u10i, u11r, u11i] = mat;
      const tMask = 1 << (N - 1 - target);
      const hasL = state.bc === 'ring' || target > 0;
      const hasR = state.bc === 'ring' || target < N - 1;
      const lMask = hasL ? (1 << (N - 1 - ((target - 1 + N) % N))) : 0;
      const rMask = hasR ? (1 << (N - 1 - ((target + 1) % N))) : 0;

      for (let x = 0; x < dim; x++) {
        if (x & tMask) continue;
        const nSum = ((x & lMask) ? 1 : 0) + ((x & rMask) ? 1 : 0);
        if (!triggers[nSum]) continue;
        const y = x | tMask;
        const ar = re[x], ai = im[x];
        const br = re[y], bi = im[y];
        re[x] = (u00r * ar - u00i * ai) + (u01r * br - u01i * bi);
        im[x] = (u00r * ai + u00i * ar) + (u01r * bi + u01i * br);
        re[y] = (u10r * ar - u10i * ai) + (u11r * br - u11i * bi);
        im[y] = (u10r * ai + u10i * ar) + (u11r * bi + u11i * br);
      }
    }

    function applySingleQubitUnconditional(re, im, target, s, gateParam) {
      const N = state.N, dim = state.dim;
      const mat = evalUnitaryPower(gateParam, s);
      const [u00r, u00i, u01r, u01i, u10r, u10i, u11r, u11i] = mat;
      const tMask = 1 << (N - 1 - target);
      for (let x = 0; x < dim; x++) {
        if (x & tMask) continue;
        const y = x | tMask;
        const ar = re[x], ai = im[x];
        const br = re[y], bi = im[y];
        re[x] = (u00r * ar - u00i * ai) + (u01r * br - u01i * bi);
        im[x] = (u00r * ai + u00i * ar) + (u01r * bi + u01i * br);
        re[y] = (u10r * ar - u10i * ai) + (u11r * br - u11i * bi);
        im[y] = (u10r * ai + u10i * ar) + (u11r * bi + u11i * br);
      }
    }

    function applyTwoQubitFSim(re, im, q1, q2, s, J, Delta) {
      const N = state.N, dim = state.dim;
      const m1 = 1 << (N - 1 - q1);
      const m2 = 1 << (N - 1 - q2);
      const c = Math.cos(s * J);
      const sn = Math.sin(s * J); // -i sin(sJ)
      const cp = Math.cos(-s * Delta);
      const sp = Math.sin(-s * Delta);

      for (let x = 0; x < dim; x++) {
        if ((x & m1) || (x & m2)) continue;
        const i01 = x | m2;
        const i10 = x | m1;
        const i11 = i10 | m2;

        // Subspace {|01>, |10>}
        const a01r = re[i01], a01i = im[i01];
        const a10r = re[i10], a10i = im[i10];
        re[i01] = c * a01r + sn * a10i;
        im[i01] = c * a01i - sn * a10r;
        re[i10] = c * a10r + sn * a01i;
        im[i10] = c * a10i - sn * a01r;

        // Subspace |11>
        const a11r = re[i11], a11i = im[i11];
        re[i11] = cp * a11r - sp * a11i;
        im[i11] = cp * a11i + sp * a11r;
      }
    }

    function applyAllCZ(re, im, s, phi) {
      const N = state.N, dim = state.dim;
      const bonds = state.bc === 'ring' ? N : N - 1;
      const masks = new Int32Array(bonds);
      for (let i = 0; i < bonds; i++) {
        const j = (i + 1) % N;
        masks[i] = (1 << (N - 1 - i)) | (1 << (N - 1 - j));
      }
      for (let x = 0; x < dim; x++) {
        let pairs = 0;
        for (let b = 0; b < bonds; b++) {
          if ((x & masks[b]) === masks[b]) pairs++;
        }
        if (pairs === 0) continue;
        const ang = s * phi * pairs;
        const c = Math.cos(ang), sn = Math.sin(ang);
        const r = re[x], i = im[x];
        re[x] = c * r - sn * i;
        im[x] = c * i + sn * r;
      }
    }

    // Apply half-layer `layerIdx` (0 = even/A, 1 = odd/B) with fractional power `s` in [-1, 1]
    function applyHalfLayer(re, im, layerIdx, s) {
      if (Math.abs(s) < 1e-12) return;
      const rule = RULES[state.ruleKey];
      const N = state.N;

      if (rule.type === 'totalistic') {
        for (let i = layerIdx; i < N; i += 2) {
          applySingleQubitControlled(re, im, i, s, rule.triggers, rule.gate);
        }
      } else if (rule.type === 'walk') {
        const limit = state.bc === 'ring' ? N : N - 1;
        for (let i = layerIdx; i < limit; i += 2) {
          applyTwoQubitFSim(re, im, i, (i + 1) % N, s, rule.J, rule.Delta);
        }
      } else if (rule.type === 'ising') {
        if (layerIdx === 0) {
          applyAllCZ(re, im, s, rule.phi);
        } else {
          for (let i = 0; i < N; i++) {
            applySingleQubitUnconditional(re, im, i, s, rule.gate);
          }
        }
      } else if (rule.type === 'scrambler') {
        const limit = state.bc === 'ring' ? N : N - 1;
        if (s > 0) {
          // Forward: fSim bonds then local magic rotations
          for (let i = layerIdx; i < limit; i += 2) {
            applyTwoQubitFSim(re, im, i, (i + 1) % N, s, rule.J, rule.Delta);
          }
          for (let i = 0; i < N; i++) {
            applySingleQubitUnconditional(re, im, i, s, rule.gate);
          }
        } else {
          // Exact inverse U†: reverse order! Local inverse first, then fSim inverse
          for (let i = 0; i < N; i++) {
            applySingleQubitUnconditional(re, im, i, s, rule.gate);
          }
          for (let i = layerIdx; i < limit; i += 2) {
            applyTwoQubitFSim(re, im, i, (i + 1) % N, s, rule.J, rule.Delta);
          }
        }
      }
    }

    function updateLiveInterpolatedState() {
      state.liveRe.set(state.baseRe);
      state.liveIm.set(state.baseIm);
      const frac = state.subProgress;
      if (frac > 1e-6) {
        if (!state.reversed) {
          const layer = ((state.stepCount % 2) + 2) % 2;
          applyHalfLayer(state.liveRe, state.liveIm, layer, frac);
        } else {
          // Going backward from stepCount undoes layer ((stepCount - 1) mod 2)
          const prevLayer = (((state.stepCount - 1) % 2) + 2) % 2;
          applyHalfLayer(state.liveRe, state.liveIm, prevLayer, -frac);
        }
      }
    }

    function commitHalfStep(direction) {
      if (direction > 0) {
        const layer = ((state.stepCount % 2) + 2) % 2;
        applyHalfLayer(state.baseRe, state.baseIm, layer, 1);
        state.stepCount++;
      } else {
        const prevLayer = (((state.stepCount - 1) % 2) + 2) % 2;
        applyHalfLayer(state.baseRe, state.baseIm, prevLayer, -1);
        state.stepCount--;
      }
      state.subProgress = 0;
      state.liveRe.set(state.baseRe);
      state.liveIm.set(state.baseIm);
      computeObservables(true);
      recordHistoryRow();
    }

    function stepDiscreteFull(direction) {
      // Finish any fractional sub-progress cleanly or jump 1 full step (2 half-layers)
      state.subProgress = 0;
      commitHalfStep(direction);
      commitHalfStep(direction);
    }

    // =========================================================================
    // 5. EXACT QUANTUM OBSERVABLES (Bloch, Mutual Info, Concurrence, Cuts)
    // =========================================================================

    function computeBipartiteEntropy(k) {
      const N = state.N;
      const re = state.liveRe, im = state.liveIm;
      const effK = Math.min(k, N - k);
      const M = 1 << effK;
      const R = 1 << (N - effK);
      const Ar = new Float64Array(M * M);
      const Ai = new Float64Array(M * M);

      if (k <= N - k) {
        // Left subsystem is upper k bits (stride R)
        for (let a = 0; a < M; a++) {
          const baseA = a * R;
          for (let b = 0; b <= a; b++) {
            const baseB = b * R;
            let rr = 0, ri = 0;
            for (let j = 0; j < R; j++) {
              rr += re[baseA + j] * re[baseB + j] + im[baseA + j] * im[baseB + j];
              ri += im[baseA + j] * re[baseB + j] - re[baseA + j] * im[baseB + j];
            }
            Ar[a * M + b] = rr; Ai[a * M + b] = ri;
            Ar[b * M + a] = rr; Ai[b * M + a] = -ri;
          }
        }
      } else {
        // Right subsystem is lower effK bits (contiguous M, outer R)
        for (let a = 0; a < M; a++) {
          for (let b = 0; b <= a; b++) {
            let rr = 0, ri = 0;
            for (let j = 0; j < R; j++) {
              const ia = j * M + a, ib = j * M + b;
              rr += re[ia] * re[ib] + im[ia] * im[ib];
              ri += im[ia] * re[ib] - re[ia] * im[ib];
            }
            Ar[a * M + b] = rr; Ai[a * M + b] = ri;
            Ar[b * M + a] = rr; Ai[b * M + a] = -ri;
          }
        }
      }
      const evals = hermitianEigenvaluesFast(M, Ar, Ai);
      return entropyFromEvals(evals);
    }

    function computeObservables(includeAllCuts) {
      const N = state.N, dim = state.dim;
      const re = state.liveRe, im = state.liveIm;

      // 1. Norm & Inverse Participation Ratio (effective active branches)
      let normSq = 0, p4 = 0;
      for (let x = 0; x < dim; x++) {
        const p = re[x] * re[x] + im[x] * im[x];
        normSq += p;
        p4 += p * p;
      }
      state.norm = Math.sqrt(normSq);
      state.ipr = p4 > 1e-15 ? (normSq * normSq) / p4 : 1;

      // 2. Single-qubit Bloch vectors & local von Neumann entropy S(rho_i)
      const bloch = new Array(N);
      let sumS = 0;
      for (let i = 0; i < N; i++) {
        const mask = 1 << (N - 1 - i);
        let r00 = 0, r11 = 0, r01r = 0, r01i = 0;
        for (let x = 0; x < dim; x++) {
          if (x & mask) continue;
          const y = x | mask;
          const axr = re[x], axi = im[x];
          const ayr = re[y], ayi = im[y];
          r00 += axr * axr + axi * axi;
          r11 += ayr * ayr + ayi * ayi;
          r01r += axr * ayr + axi * ayi;
          r01i += axi * ayr - axr * ayi;
        }
        const rx = 2 * r01r;
        const ry = -2 * r01i;
        const rz = r00 - r11;
        const r = Math.min(1, Math.hypot(rx, ry, rz));
        const lp = Math.max(0, 0.5 * (1 + r));
        const lm = Math.max(0, 0.5 * (1 - r));
        const S = (lp > 1e-12 ? -lp * Math.log2(lp) : 0) + (lm > 1e-12 ? -lm * Math.log2(lm) : 0);
        const purity = 0.5 * (1 + r * r);
        const coh = Math.hypot(rx, ry);
        const phase = Math.atan2(ry, rx);
        sumS += S;
        bloch[i] = { rx, ry, rz, r, p1: r11, S, purity, coh, phase };
      }
      state.bloch = bloch;
      state.meanLocalS = sumS / N;

      // 3. All pairwise Mutual Information I(i:j) & Wootters Concurrence C_ij
      const links = [];
      let maxMI = 0;
      for (let i = 0; i < N; i++) {
        const mi = 1 << (N - 1 - i);
        const Si = bloch[i].S;
        for (let j = i + 1; j < N; j++) {
          const mj = 1 << (N - 1 - j);
          const Sj = bloch[j].S;
          // Quick skip if both qubits are completely pure (cannot be correlated!)
          if (Si < 1e-6 && Sj < 1e-6) continue;

          _rhoR.fill(0);
          _rhoI.fill(0);
          for (let x = 0; x < dim; x++) {
            if ((x & mi) || (x & mj)) continue;
            const i0 = x;
            const i1 = x | mj;
            const i2 = x | mi;
            const i3 = i2 | mj;
            const r0 = re[i0], q0 = im[i0];
            const r1 = re[i1], q1 = im[i1];
            const r2 = re[i2], q2 = im[i2];
            const r3 = re[i3], q3 = im[i3];

            _rhoR[0] += r0 * r0 + q0 * q0;
            _rhoR[5] += r1 * r1 + q1 * q1;
            _rhoR[10] += r2 * r2 + q2 * q2;
            _rhoR[15] += r3 * r3 + q3 * q3;

            const r01 = r0 * r1 + q0 * q1, i01 = q0 * r1 - r0 * q1;
            const r02 = r0 * r2 + q0 * q2, i02 = q0 * r2 - r0 * q2;
            const r03 = r0 * r3 + q0 * q3, i03 = q0 * r3 - r0 * q3;
            const r12 = r1 * r2 + q1 * q2, i12 = q1 * r2 - r1 * q2;
            const r13 = r1 * r3 + q1 * q3, i13 = q1 * r3 - r1 * q3;
            const r23 = r2 * r3 + q2 * q3, i23 = q2 * r3 - r2 * q3;

            _rhoR[1] += r01; _rhoI[1] += i01;
            _rhoR[2] += r02; _rhoI[2] += i02;
            _rhoR[3] += r03; _rhoI[3] += i03;
            _rhoR[6] += r12; _rhoI[6] += i12;
            _rhoR[7] += r13; _rhoI[7] += i13;
            _rhoR[11] += r23; _rhoI[11] += i23;
          }
          // Symmetrize Hermitian lower triangle
          _rhoR[4] = _rhoR[1]; _rhoI[4] = -_rhoI[1];
          _rhoR[8] = _rhoR[2]; _rhoI[8] = -_rhoI[2];
          _rhoR[12] = _rhoR[3]; _rhoI[12] = -_rhoI[3];
          _rhoR[9] = _rhoR[6]; _rhoI[9] = -_rhoI[6];
          _rhoR[13] = _rhoR[7]; _rhoI[13] = -_rhoI[7];
          _rhoR[14] = _rhoR[11]; _rhoI[14] = -_rhoI[11];

          const { S2, concurrence } = analyzeTwoQubitRDM();
          const mutInfo = Math.max(0, Si + Sj - S2);
          if (mutInfo > maxMI) maxMI = mutInfo;
          if (mutInfo > 0.015 || concurrence > 0.015) {
            const linDist = j - i;
            const ringDist = state.bc === 'ring' ? Math.min(linDist, N - linDist) : linDist;
            links.push({ i, j, mi: mutInfo, conc: concurrence, dist: ringDist, wrap: state.bc === 'ring' && (N - linDist) < linDist });
          }
        }
      }
      state.links = links;
      state.maxMI = maxMI;

      // 4. Exact bipartition cuts S(0..k)
      if (includeAllCuts || state.N <= 10 || state.cuts.length !== N - 1) {
        const cuts = new Float64Array(N - 1);
        for (let k = 1; k < N; k++) {
          cuts[k - 1] = computeBipartiteEntropy(k);
        }
        state.cuts = cuts;
        state.halfS = cuts[Math.floor(N / 2) - 1];
      } else {
        // For N=12 mid-interpolation frames, update half-cut smoothly and keep outer cuts fresh
        state.halfS = computeBipartiteEntropy(N >> 1);
        state.cuts[(N >> 1) - 1] = state.halfS;
      }

      updateMetricReadouts();
    }

    function recordHistoryRow(measuredHere = false) {
      const row = {
        t: state.stepCount * 0.5,
        halfS: state.halfS,
        measuredHere,
        cells: state.bloch.map(b => ({
          p1: b.p1,
          rz: b.rz,
          S: b.S,
          coh: b.coh,
          phase: b.phase
        }))
      };
      state.history.push(row);
      if (state.history.length > state.maxHistory) {
        state.history.shift();
      }
    }

    // =========================================================================
    // 6. INTERACTIVE MEASUREMENT COLLAPSE, UNDO & LOCAL GATES
    // =========================================================================

    function interactWithOrb(orbIdx) {
      const N = state.N, dim = state.dim;
      const mask = 1 << (N - 1 - orbIdx);

      // Commit current live interpolated state as the new base before applying interaction
      updateLiveInterpolatedState();
      state.baseRe.set(state.liveRe);
      state.baseIm.set(state.liveIm);
      state.subProgress = 0;

      if (state.clickMode === 'measure') {
        // Save pre-collapse snapshot for instant undo experiment!
        state.preCollapseSnapshot = {
          baseRe: new Float64Array(state.baseRe),
          baseIm: new Float64Array(state.baseIm),
          bloch: state.bloch.map(b => ({ ...b })),
          wasMeasured: state.wasMeasured
        };

        const p1 = state.bloch[orbIdx].p1;
        const outcome = Math.random() < p1 ? 1 : 0;
        const prob = outcome === 1 ? p1 : (1 - p1);
        const invSqrtP = prob > 1e-12 ? 1 / Math.sqrt(prob) : 1;

        // Capture ghost stars of incompatible basis states that just vanished!
        const now = performance.now();
        const ghosts = [];
        for (let x = 0; x < dim; x++) {
          const bit = (x & mask) ? 1 : 0;
          if (bit !== outcome) {
            const p = state.baseRe[x] * state.baseRe[x] + state.baseIm[x] * state.baseIm[x];
            if (p > 0.001) {
              ghosts.push({
                idx: x,
                p,
                phase: Math.atan2(state.baseIm[x], state.baseRe[x]),
                t0: now
              });
            }
            state.baseRe[x] = 0;
            state.baseIm[x] = 0;
          } else {
            state.baseRe[x] *= invSqrtP;
            state.baseIm[x] *= invSqrtP;
          }
        }
        state.ghostStars = ghosts.slice(0, 140);

        const prevBloch = state.bloch.map(b => ({ ...b }));
        state.liveRe.set(state.baseRe);
        state.liveIm.set(state.baseIm);
        state.wasMeasured = true;
        computeObservables(true);

        // Identify entangled partners whose Bloch vectors jumped due to spooky action!
        const partners = [];
        for (let i = 0; i < N; i++) {
          if (i === orbIdx) continue;
          const d = Math.hypot(
            state.bloch[i].rx - prevBloch[i].rx,
            state.bloch[i].ry - prevBloch[i].ry,
            state.bloch[i].rz - prevBloch[i].rz
          );
          if (d > 0.04) partners.push({ i, delta: d });
        }

        state.ripples.push({
          orb: orbIdx,
          label: outcome === 1 ? '|1⟩' : '|0⟩',
          kind: 'measure',
          t0: now,
          partners
        });
        recordHistoryRow(true);
        updateUndoButton();
        updateStatusBadge();

      } else if (state.clickMode === 'flip') {
        // Exact local Pauli X
        for (let x = 0; x < dim; x++) {
          if (x & mask) continue;
          const y = x | mask;
          const tr = state.baseRe[x], ti = state.baseIm[x];
          state.baseRe[x] = state.baseRe[y]; state.baseIm[x] = state.baseIm[y];
          state.baseRe[y] = tr; state.baseIm[y] = ti;
        }
        state.liveRe.set(state.baseRe);
        state.liveIm.set(state.baseIm);
        state.ripples.push({ orb: orbIdx, label: 'X', kind: 'gate', t0: performance.now(), partners: [] });
        computeObservables(true);
        recordHistoryRow();

      } else if (state.clickMode === 'hadamard') {
        applySingleQubitUnconditional(state.baseRe, state.baseIm, orbIdx, 1, GATE_H);
        state.liveRe.set(state.baseRe);
        state.liveIm.set(state.baseIm);
        state.ripples.push({ orb: orbIdx, label: 'H', kind: 'gate', t0: performance.now(), partners: [] });
        computeObservables(true);
        recordHistoryRow();
      }
    }

    function undoCollapse() {
      if (!state.preCollapseSnapshot) return;
      state.baseRe.set(state.preCollapseSnapshot.baseRe);
      state.baseIm.set(state.preCollapseSnapshot.baseIm);
      state.liveRe.set(state.baseRe);
      state.liveIm.set(state.baseIm);
      state.subProgress = 0;
      state.wasMeasured = state.preCollapseSnapshot.wasMeasured;
      state.preCollapseSnapshot = null;
      state.ghostStars = [];
      computeObservables(true);
      updateUndoButton();
      updateStatusBadge();
    }

    // =========================================================================
    // 7. MULTI-THEME SCIENTIFIC & ARTISTIC PALETTES
    // =========================================================================

    const THEME_ORDER = ['system', 'scientific', 'vertigo', 'phosphor', 'kintsugi'];
    const THEME_META = {
      system:     { caption: 'Adaptive host palette · Press T to cycle' },
      scientific: { caption: 'PRX Quantum monograph plate · colorblind-safe ink & drafting vectors · Press T' },
      vertigo:    { caption: 'Superpowered bright-white cleanroom · levitating optics & chromatic split · Press T' },
      phosphor:   { caption: '1978 Tektronix P31/P11 vector oscilloscope · phosphor bloom & CRT graticule · Press T' },
      kintsugi:   { caption: 'Washi paper, sumi-e indigo wash & 24k gold-leaf entanglement veins · Press T' }
    };

    state.themeKey = 'system';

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
      const tk = state.themeKey || 'system';
      const shell = document.getElementById('app-shell');

      if (tk === 'scientific') {
        return {
          key: 'scientific',
          light: true,
          fg: '#141923',
          muted: '#525d70',
          border: '#cfc9ba',
          canvasBg: '#fcfbf7',
          canvasSubtle: '#f2efe6',
          gridLine: 'rgba(20, 25, 35, 0.10)',
          orbShell: 'rgba(20, 25, 35, 0.45)',
          orbInner: 'rgba(252, 251, 247, 0.96)',
          orbGuide: 'rgba(20, 25, 35, 0.18)',
          gold: [194, 65, 12],      // Burnt vermilion-ochre (|1> & Concurrence)
          cyan: [12, 74, 110],      // Prussian blue (Entropy & Mutual Info)
          slate: [71, 85, 105],     // Graphite |0>
          coral: [185, 28, 28],     // Crimson collapse
          emerald: [15, 118, 110],  // Deep viridis teal
          phaseStops: [[12, 74, 110], [15, 118, 110], [180, 110, 12], [194, 65, 12], [29, 78, 216], [12, 74, 110]]
        };
      }

      if (tk === 'vertigo') {
        return {
          key: 'vertigo',
          light: true,
          fg: '#050811',
          muted: '#465672',
          border: '#c5d4ea',
          canvasBg: '#ffffff',
          canvasSubtle: '#f4f8ff',
          gridLine: 'rgba(0, 85, 255, 0.09)',
          orbShell: 'rgba(5, 8, 17, 0.34)',
          orbInner: 'rgba(255, 255, 255, 0.94)',
          orbGuide: 'rgba(0, 85, 255, 0.14)',
          gold: [255, 61, 0],       // Hyper-solar orange (|1> & Concurrence)
          cyan: [0, 85, 255],       // Laser cobalt (Entropy & Mutual Info)
          chroma: [0, 194, 224],    // Ice-cyan optical chromatic split
          slate: [24, 34, 54],      // Obsidian titanium |0>
          coral: [255, 20, 82],     // Laser crimson collapse
          emerald: [0, 184, 148],   // High-energy mint
          phaseStops: [[0, 184, 217], [0, 85, 255], [255, 61, 0], [255, 159, 0], [0, 184, 148], [0, 184, 217]]
        };
      }

      if (tk === 'phosphor') {
        return {
          key: 'phosphor',
          light: false,
          fg: '#c4ffe0',
          muted: '#58a07c',
          border: '#1a4430',
          canvasBg: '#020705',
          canvasSubtle: '#06130d',
          gridLine: 'rgba(45, 255, 155, 0.13)',
          orbShell: 'rgba(45, 255, 155, 0.44)',
          orbInner: 'rgba(3, 14, 9, 0.86)',
          orbGuide: 'rgba(45, 255, 155, 0.20)',
          gold: [255, 184, 48],     // P11 Amber Phosphor (|1> & Concurrence)
          cyan: [45, 255, 155],     // P31 Emerald Phosphor (Entropy & Mutual Info)
          slate: [84, 170, 128],    // Dim green trace |0>
          coral: [255, 92, 92],     // Hot phosphor spike collapse
          emerald: [150, 255, 205], // Hot white-green beam
          phaseStops: [[45, 255, 155], [160, 255, 96], [255, 184, 48], [255, 112, 67], [48, 224, 208], [45, 255, 155]]
        };
      }

      if (tk === 'kintsugi') {
        return {
          key: 'kintsugi',
          light: true,
          fg: '#1d1916',
          muted: '#665a4e',
          border: '#cbbca3',
          canvasBg: '#f6efe2',
          canvasSubtle: '#ece2cf',
          gridLine: 'rgba(55, 42, 28, 0.10)',
          orbShell: 'rgba(29, 25, 22, 0.42)',
          orbInner: 'rgba(250, 245, 236, 0.90)',
          orbGuide: 'rgba(29, 25, 22, 0.14)',
          gold: [188, 134, 14],     // Burnished 24k gold leaf (|1> & Concurrence)
          goldSheen: [242, 201, 76],// Metallic gold highlight
          cyan: [30, 58, 95],       // Sumi-e indigo ink wash (Entropy & Mutual Info)
          slate: [58, 52, 46],      // Sumi charcoal |0>
          coral: [180, 35, 24],     // Vermilion hanko lacquer seal
          emerald: [47, 111, 88],   // Celadon glaze
          phaseStops: [[30, 58, 95], [47, 111, 88], [188, 134, 14], [180, 35, 24], [82, 96, 122], [30, 58, 95]]
        };
      }

      // Default: adaptive host system palette
      const light = detectHostTheme() === 'light';
      const cs = getComputedStyle(shell || document.documentElement);
      const fg = cs.getPropertyValue('--foreground').trim() || (light ? '#0f172a' : '#f1f5f9');
      const muted = cs.getPropertyValue('--muted-foreground').trim() || (light ? '#64748b' : '#94a3b8');
      const border = cs.getPropertyValue('--border').trim() || (light ? '#e2e8f0' : '#334155');
      return {
        key: 'system',
        light,
        fg,
        muted,
        border,
        canvasBg: light ? '#f8fafc' : '#0b0f17',
        canvasSubtle: light ? '#eef2f6' : '#121926',
        gridLine: light ? 'rgba(15, 23, 42, 0.08)' : 'rgba(226, 232, 240, 0.08)',
        orbShell: light ? 'rgba(15, 23, 42, 0.22)' : 'rgba(226, 232, 240, 0.24)',
        orbInner: light ? 'rgba(255, 255, 255, 0.85)' : 'rgba(15, 23, 42, 0.72)',
        orbGuide: light ? 'rgba(15, 23, 42, 0.13)' : 'rgba(226, 232, 240, 0.13)',
        gold: light ? [217, 119, 6] : [251, 191, 36],      // |1> & direct concurrence
        cyan: light ? [8, 145, 178] : [34, 211, 238],      // Entropy mist & multipartite MI
        slate: light ? [71, 85, 105] : [148, 163, 184],    // |0> ground
        coral: light ? [225, 29, 72] : [251, 113, 133],    // Collapse shockwave
        emerald: light ? [5, 150, 105] : [52, 211, 153],   // Unitary / gate pulse
        phaseStops: light
          ? [[8, 145, 178], [5, 150, 105], [202, 138, 4], [220, 38, 38], [2, 132, 199], [8, 145, 178]]
          : [[34, 211, 238], [52, 211, 153], [251, 191, 36], [249, 115, 22], [56, 189, 248], [34, 211, 238]]
      };
    }

    function phaseToRGB(angle, pal) {
      let t = ((angle + Math.PI) / (2 * Math.PI)) % 1;
      if (t < 0) t += 1;
      const stops = pal.phaseStops;
      const seg = t * 5;
      const idx = Math.floor(seg);
      const frac = seg - idx;
      const a = stops[idx], b = stops[idx + 1];
      return [
        Math.round(a[0] + (b[0] - a[0]) * frac),
        Math.round(a[1] + (b[1] - a[1]) * frac),
        Math.round(a[2] + (b[2] - a[2]) * frac)
      ];
    }

    function rgba(rgb, a) {
      return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
    }

    // Lightweight cached offscreen patterns (CRT scanlines & Washi fiber grain)
    let _scanlinePat = null;
    let _washiPat = null;
    function getScanlinePattern(ctx) {
      if (_scanlinePat) return _scanlinePat;
      if (typeof document.createElement !== 'function') return null;
      const c = document.createElement('canvas');
      c.width = 4; c.height = 4;
      const g = c.getContext('2d');
      if (!g) return null;
      g.fillStyle = 'rgba(0, 0, 0, 0.24)';
      g.fillRect(0, 2, 4, 2);
      _scanlinePat = ctx.createPattern(c, 'repeat');
      return _scanlinePat;
    }
    function getWashiPattern(ctx) {
      if (_washiPat) return _washiPat;
      if (typeof document.createElement !== 'function') return null;
      const c = document.createElement('canvas');
      c.width = 96; c.height = 96;
      const g = c.getContext('2d');
      if (!g) return null;
      g.fillStyle = 'rgba(130, 100, 62, 0.032)';
      for (let i = 0; i < 42; i++) {
        const x = (i * 37) % 96, y = (i * 53) % 96;
        g.fillRect(x, y, 8 + (i % 14), 1);
      }
      g.fillStyle = 'rgba(255, 252, 244, 0.22)';
      for (let i = 0; i < 28; i++) {
        const x = (i * 29 + 11) % 96, y = (i * 41 + 7) % 96;
        g.fillRect(x, y, 1, 7 + (i % 10));
      }
      _washiPat = ctx.createPattern(c, 'repeat');
      return _washiPat;
    }

    function drawThemeCanvasBackdrop(ctx, w, h, pal, mode) {
      ctx.fillStyle = pal.canvasBg;
      ctx.fillRect(0, 0, w, h);

      if (pal.key === 'vertigo') {
        // High-key blinding white radiance + subtle receding cleanroom depth deck (Hero)
        const sheen = ctx.createRadialGradient(w * 0.5, h * 0.12, 10, w * 0.5, h * 0.55, Math.max(w, h) * 0.78);
        sheen.addColorStop(0, '#ffffff');
        sheen.addColorStop(0.62, '#fbfdff');
        sheen.addColorStop(1, '#edf4ff');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, w, h);

        if (mode === 'hero') {
          // Receding architectural vertigo perspective lines converging toward high horizon
          const horizonY = h * 0.40;
          const deckY = h * 0.82;
          ctx.strokeStyle = 'rgba(0, 85, 255, 0.065)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, horizonY); ctx.lineTo(w, horizonY);
          ctx.moveTo(0, deckY); ctx.lineTo(w, deckY);
          ctx.stroke();

          // Subtle converging optical depth rays from horizon center down onto bright floor
          const vanishX = w * 0.5;
          ctx.strokeStyle = 'rgba(0, 85, 255, 0.05)';
          for (let k = -6; k <= 6; k++) {
            ctx.beginPath();
            ctx.moveTo(vanishX + k * (w * 0.035), horizonY);
            ctx.lineTo(vanishX + k * (w * 0.145), h);
            ctx.stroke();
          }
          // Subtle atmospheric white mist band right on the horizon line
          const hGrad = ctx.createLinearGradient(0, horizonY - 18, 0, horizonY + 26);
          hGrad.addColorStop(0, 'rgba(255,255,255,0)');
          hGrad.addColorStop(0.45, 'rgba(255,255,255,0.92)');
          hGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = hGrad;
          ctx.fillRect(0, horizonY - 18, w, 44);
        }
      } else if (pal.key === 'phosphor') {
        // Subtle Tektronix CRT phosphor tube curvature illumination + etched graticule ticks
        const tube = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
        tube.addColorStop(0, 'rgba(18, 62, 42, 0.24)');
        tube.addColorStop(1, 'rgba(1, 5, 3, 0.0)');
        ctx.fillStyle = tube;
        ctx.fillRect(0, 0, w, h);

        if (mode === 'hero') {
          ctx.strokeStyle = 'rgba(45, 255, 155, 0.10)';
          ctx.lineWidth = 1;
          // Center oscilloscope crosshair with fine millimeter subdivision ticks
          ctx.beginPath();
          ctx.moveTo(w * 0.5, 10); ctx.lineTo(w * 0.5, h - 10);
          for (let y = 20; y < h - 10; y += 16) {
            ctx.moveTo(w * 0.5 - 4, y); ctx.lineTo(w * 0.5 + 4, y);
          }
          ctx.stroke();
        }
      } else if (pal.key === 'scientific') {
        // Publication plate hairline drafting frame & scale ticks
        ctx.strokeStyle = 'rgba(20, 25, 35, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(5.5, 5.5, w - 11, h - 11);
        if (mode === 'hero') {
          ctx.beginPath();
          for (let x = 36; x < w - 36; x += 28) {
            ctx.moveTo(x, 6); ctx.lineTo(x, 11);
            ctx.moveTo(x, h - 6); ctx.lineTo(x, h - 11);
          }
          ctx.stroke();
        }
      } else if (pal.key === 'kintsugi') {
        // Warm handmade washi paper grain wash
        const pat = getWashiPattern(ctx);
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
        }
        // Soft warm deckle edge vignette
        const vGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vGrad.addColorStop(0, 'rgba(255, 250, 240, 0)');
        vGrad.addColorStop(1, 'rgba(135, 102, 60, 0.08)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, w, h);
      }
    }

    function drawThemeCanvasOverlay(ctx, w, h, pal) {
      if (pal.key === 'phosphor') {
        const pat = getScanlinePattern(ctx);
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
        }
        const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.38, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // =========================================================================
    // 8. CANVAS RENDERERS (HiDPI Crisp Drawing)
    // =========================================================================

    const canvasHero = document.getElementById('canvas-hero');
    const ctxHero = canvasHero.getContext('2d');
    const canvasST = document.getElementById('canvas-spacetime');
    const ctxST = canvasST.getContext('2d');
    const canvasHilb = document.getElementById('canvas-hilbert');
    const ctxHilb = canvasHilb.getContext('2d');

    function fitCanvas(canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, Math.round(rect.width));
      const h = Math.max(100, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      return { w, h, dpr };
    }

    // Cache orb positions for hit-testing
    let orbLayout = [];

    function renderHero(now) {
      const { w, h, dpr } = fitCanvas(canvasHero);
      const ctx = ctxHero;
      const pal = getPalette();

      ctx.save();
      ctx.scale(dpr, dpr);
      drawThemeCanvasBackdrop(ctx, w, h, pal, 'hero');

      const N = state.N;
      const padX = Math.max(36, Math.min(64, w * 0.065));
      const spanX = w - padX * 2;
      const spacing = N > 1 ? spanX / (N - 1) : 0;
      const orbY = h * 0.67;
      const orbR = Math.max(15, Math.min(29, spacing * 0.36, h * 0.11));

      orbLayout = new Array(N);
      for (let i = 0; i < N; i++) {
        orbLayout[i] = { x: padX + i * spacing, y: orbY, r: orbR };
      }

      // Helper: clip cleanly OUTSIDE all soap bubbles so no rail or entanglement filament ever stabs into a transparent bubble
      const clipOutsideBubbles = (padR) => {
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        for (let i = 0; i < N; i++) {
          const ob = orbLayout[i];
          ctx.moveTo(ob.x + ob.r + padR, ob.y);
          ctx.arc(ob.x, ob.y, ob.r + padR, 0, Math.PI * 2);
        }
        ctx.clip('evenodd');
      };

      // Subtle baseline rail connecting only the open gaps between bubbles
      ctx.save();
      clipOutsideBubbles(4.5);
      ctx.strokeStyle = pal.gridLine;
      ctx.lineWidth = pal.key === 'scientific' ? 0.9 : 1.1;
      ctx.beginPath();
      ctx.moveTo(orbLayout[0].x, orbY);
      ctx.lineTo(orbLayout[N - 1].x, orbY);
      ctx.stroke();
      ctx.restore();

      // A. Luminous Bipartition Cut Bars between adjacent orbs
      const maxCutRef = Math.max(1.5, state.pageLimit);
      for (let k = 0; k < N - 1; k++) {
        const S_cut = state.cuts[k] || 0;
        if (S_cut < 0.01) continue;
        const cx = 0.5 * (orbLayout[k].x + orbLayout[k + 1].x);
        const normCut = Math.min(1, S_cut / maxCutRef);
        const barH = 10 + normCut * (orbR * 1.55);
        if (!pal.light) {
          const cg = ctx.createRadialGradient(cx, orbY, 1, cx, orbY, barH * 0.6);
          cg.addColorStop(0, rgba(pal.cyan, 0.24 * normCut));
          cg.addColorStop(1, rgba(pal.cyan, 0));
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(cx, orbY, barH * 0.6, 0, Math.PI * 2); ctx.fill();
        }
        const lg = ctx.createLinearGradient(cx, orbY - barH * 0.5, cx, orbY + barH * 0.5);
        lg.addColorStop(0, rgba(pal.cyan, 0));
        lg.addColorStop(0.5, rgba(pal.cyan, 0.34 + normCut * 0.56));
        lg.addColorStop(1, rgba(pal.cyan, 0));
        ctx.strokeStyle = lg;
        ctx.lineWidth = (pal.key === 'scientific' ? 1.6 : 1.8) + normCut * 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, orbY - barH * 0.5);
        ctx.lineTo(cx, orbY + barH * 0.5);
        ctx.stroke();
      }

      // B. Feathered Luminous Entanglement Harp (fanned radially around soap-bubble shoulders, clipped cleanly outside every bubble)
      const hover = state.hoveredOrb;
      const maxArcH = orbY - orbR - 22;
      const sortedLinks = state.links.slice().sort((a, b) => (a.mi + a.conc * 2) - (b.mi + b.conc * 2));

      // Helper: creates a smooth mist-feathered gradient along an arc so endpoints dissolve into the bubble aura
      const arcFadeGrad = (x1, y1, x2, y2, rgb, alpha) => {
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0.00, rgba(rgb, 0));
        g.addColorStop(0.11, rgba(rgb, alpha));
        g.addColorStop(0.89, rgba(rgb, alpha));
        g.addColorStop(1.00, rgba(rgb, 0));
        return g;
      };

      ctx.save();
      clipOutsideBubbles(4.2);
      if (!pal.light) ctx.globalCompositeOperation = 'lighter';
      for (let idx = 0; idx < sortedLinks.length; idx++) {
        const lk = sortedLinks[idx];
        const p1 = orbLayout[lk.i];
        const p2 = orbLayout[lk.j];
        const involved = hover === -1 || hover === lk.i || hover === lk.j;
        const dimFactor = involved ? 1.0 : 0.14;

        const linDist = lk.j - lk.i;
        const distFrac = linDist / Math.max(1, N - 1);
        const attachR = orbR + 4.5;

        // Fan attachment angles cleanly across each bubble's shoulder based on span so arcs never pinch into a dark smudge!
        let sx1, sy1, sx2, sy2, midX, ctrlY;
        if (lk.wrap) {
          const spread = 0.28 + 0.22 * (1 - distFrac);
          const a1 = Math.PI * 0.5 - spread;
          const a2 = Math.PI * 0.5 + spread;
          sx1 = p1.x + Math.cos(a1) * attachR;
          sy1 = p1.y + Math.sin(a1) * attachR;
          sx2 = p2.x + Math.cos(a2) * attachR;
          sy2 = p2.y + Math.sin(a2) * attachR;
          midX = 0.5 * (sx1 + sx2);
          // Route wrap arcs smoothly underneath the q0/q1 labels
          const underH = Math.min(h - orbY - orbR - 12, 34 + lk.dist * 12);
          ctrlY = orbY + orbR + underH * 1.38;
        } else {
          const spread = 0.12 + 0.42 * (1 - distFrac);
          const a1 = -Math.PI * 0.5 + spread;
          const a2 = -Math.PI * 0.5 - spread;
          sx1 = p1.x + Math.cos(a1) * attachR;
          sy1 = p1.y + Math.sin(a1) * attachR;
          sx2 = p2.x + Math.cos(a2) * attachR;
          sy2 = p2.y + Math.sin(a2) * attachR;
          midX = 0.5 * (sx1 + sx2);
          const arcH = Math.min(maxArcH, 24 + Math.pow(distFrac, 0.78) * (maxArcH - 18));
          ctrlY = orbY - orbR - arcH * 1.70;
        }

        const quadPt = (u) => {
          const inv = 1 - u;
          return [
            inv * inv * sx1 + 2 * inv * u * midX + u * u * sx2,
            inv * inv * sy1 + 2 * inv * u * ctrlY + u * u * sy2
          ];
        };

        // 1. Multipartite Mutual Information gossamer filament + traveling phase photon
        const miStrength = Math.min(1, lk.mi / 1.5);
        if (miStrength > 0.015) {
          ctx.save();
          const lw = (0.85 + miStrength * 2.4) * (involved && hover !== -1 ? 1.2 : 1);
          if (pal.key !== 'scientific') {
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.quadraticCurveTo(midX, ctrlY, sx2, sy2);
            const bloomA = (pal.light ? (0.04 + miStrength * 0.07) : (0.12 + miStrength * 0.22)) * dimFactor;
            ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.cyan, bloomA);
            ctx.lineWidth = lw * (pal.light ? 2.2 : 3.2);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.quadraticCurveTo(midX, ctrlY, sx2, sy2);
          ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.cyan, (0.18 + miStrength * 0.62) * dimFactor);
          ctx.lineWidth = pal.key === 'scientific' ? Math.max(0.85, lw * 0.78) : lw;
          ctx.stroke();

          // Glowing photon comet traveling along strong MI arcs (faded cleanly near endpoints)
          if (involved && miStrength > 0.16 && pal.key !== 'scientific') {
            const uHead = 0.08 + ((state.animPhase * (0.28 + 0.18 * miStrength) + idx * 0.19) % 1) * 0.84;
            const env = Math.sin(((uHead - 0.08) / 0.84) * Math.PI);
            const [hx, hy] = quadPt(uHead);
            const [tx, ty] = quadPt(Math.max(0.05, uHead - 0.065));
            const tg = ctx.createLinearGradient(tx, ty, hx, hy);
            tg.addColorStop(0, rgba(pal.cyan, 0));
            tg.addColorStop(1, rgba(pal.cyan, 0.82 * miStrength * env));
            ctx.strokeStyle = tg;
            ctx.lineWidth = 1.4 + miStrength * 1.1;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();

            ctx.fillStyle = pal.light ? rgba(pal.cyan, 0.88 * env) : `rgba(255,255,255,${(0.95 * env).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(hx, hy, 1.5 + miStrength * 1.1, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 2. Direct Pairwise Entanglement (Wootters Concurrence) golden harmonic filament
        if (lk.conc > 0.02) {
          const cStrength = Math.min(1, lk.conc);
          const lw = (1.1 + cStrength * 2.4) * (involved && hover !== -1 ? 1.25 : 1);
          ctx.save();

          if (pal.key === 'vertigo' && pal.chroma) {
            ctx.beginPath();
            ctx.moveTo(sx1 + 1.5, sy1);
            ctx.quadraticCurveTo(midX + 1.5, ctrlY - 2.2, sx2 + 1.5, sy2);
            ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.chroma, (0.26 + cStrength * 0.50) * dimFactor);
            ctx.lineWidth = lw * 0.85;
            ctx.stroke();
          } else if (pal.key !== 'scientific') {
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.quadraticCurveTo(midX, ctrlY, sx2, sy2);
            const gBloom = (pal.light ? (0.06 + cStrength * 0.09) : (0.14 + cStrength * 0.28)) * dimFactor;
            ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.gold, gBloom);
            ctx.lineWidth = lw * (pal.light ? 2.4 : 3.6);
            ctx.stroke();
          }

          // Subtle harmonic twin-strand shimmer on high-concurrence Bell bonds
          if (cStrength > 0.22 && pal.key !== 'scientific') {
            const vib = Math.sin(state.animPhase * 4.5 + idx * 1.3) * (3.2 * cStrength);
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.quadraticCurveTo(midX, ctrlY + vib, sx2, sy2);
            ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.goldSheen || pal.gold, (0.20 + cStrength * 0.32) * dimFactor);
            ctx.lineWidth = Math.max(0.75, lw * 0.42);
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.quadraticCurveTo(midX, ctrlY, sx2, sy2);
          ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, pal.gold, (0.34 + cStrength * 0.64) * dimFactor);
          ctx.lineWidth = pal.key === 'scientific' ? Math.max(1.1, lw * 0.82) : lw;
          ctx.stroke();

          if (!pal.light || (pal.key === 'kintsugi' && pal.goldSheen)) {
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.quadraticCurveTo(midX, ctrlY, sx2, sy2);
            const coreCol = pal.key === 'kintsugi' ? pal.goldSheen : [255, 252, 232];
            ctx.strokeStyle = arcFadeGrad(sx1, sy1, sx2, sy2, coreCol, (0.28 + cStrength * 0.52) * dimFactor);
            ctx.lineWidth = Math.max(0.75, lw * 0.32);
            ctx.stroke();
          }

          // Dual counter-propagating Bell-pair photons with feathered fade near bubble rim
          if (involved && cStrength > 0.08) {
            for (const dirSign of [1, -1]) {
              const rawU = (state.animPhase * 0.52 + idx * 0.27) % 1;
              const uNorm = dirSign > 0 ? rawU : 1 - rawU;
              const u = 0.08 + uNorm * 0.84;
              const env = Math.sin(uNorm * Math.PI);
              const uTail = Math.max(0.04, Math.min(0.96, u - dirSign * 0.08));
              const [bx, by] = quadPt(u);
              const [tx, ty] = quadPt(uTail);
              const tg = ctx.createLinearGradient(tx, ty, bx, by);
              tg.addColorStop(0, rgba(pal.gold, 0));
              tg.addColorStop(1, pal.light ? rgba(pal.goldSheen || pal.gold, 0.92 * env) : `rgba(255, 250, 220, ${(0.95 * env).toFixed(3)})`);
              ctx.strokeStyle = tg;
              ctx.lineWidth = 1.8 + cStrength * 1.4;
              ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();

              ctx.fillStyle = pal.light ? rgba(pal.goldSheen || pal.gold, 0.96 * env) : `rgba(255,255,255,${(0.98 * env).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(bx, by, 1.9 + cStrength * 1.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }
      ctx.restore();

      // C. Measurement Collapse Shockwaves & Instantaneous Partner-Jump Arcs
      state.ripples = state.ripples.filter(rp => now - rp.t0 < 1100);
      for (const rp of state.ripples) {
        const age = (now - rp.t0) / 1100;
        const p = orbLayout[rp.orb];
        if (!p) continue;
        const col = rp.kind === 'measure' ? pal.coral : pal.emerald;
        const rad = orbR * (1.05 + age * 2.75);

        if (pal.key === 'vertigo' && pal.chroma) {
          ctx.strokeStyle = rgba(pal.chroma, (1 - age) * 0.7);
          ctx.lineWidth = 2.2 * (1 - age);
          ctx.beginPath(); ctx.arc(p.x + 2, p.y, rad * 1.05, 0, Math.PI * 2); ctx.stroke();
        }

        // Dual concentric shockwave rings
        ctx.strokeStyle = rgba(col, (1 - age) * 0.92);
        ctx.lineWidth = (pal.key === 'kintsugi' ? 3.5 : 2.8) * (1 - age);
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = pal.light ? rgba(pal.gold, (1 - age) * 0.55) : `rgba(255,255,255,${((1 - age) * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1.4 * (1 - age);
        ctx.beginPath(); ctx.arc(p.x, p.y, rad * 0.68, 0, Math.PI * 2); ctx.stroke();

        // Instantaneous correlation-jump arcs shooting to entangled partners!
        for (const pt of rp.partners) {
          const q = orbLayout[pt.i];
          if (!q) continue;
          const jumpStrength = Math.min(1, pt.delta * 1.6);
          const pr = orbR * (1.05 + age * 1.65);
          ctx.strokeStyle = rgba(pal.gold, (1 - age) * jumpStrength);
          ctx.lineWidth = 2.2 * (1 - age);
          ctx.beginPath(); ctx.arc(q.x, q.y, pr, 0, Math.PI * 2); ctx.stroke();

          if (age < 0.65) {
            const flashA = (1 - age / 0.65) * jumpStrength;
            const mx = 0.5 * (p.x + q.x);
            const my = orbY - orbR - 26 - Math.abs(q.x - p.x) * 0.24;
            ctx.strokeStyle = rgba(pal.gold, flashA * 0.85);
            ctx.lineWidth = 2.0 * flashA + 0.6;
            ctx.beginPath(); ctx.moveTo(p.x, p.y - orbR * 0.7); ctx.quadraticCurveTo(mx, my, q.x, q.y - orbR * 0.7); ctx.stroke();
          }
        }

        ctx.fillStyle = rgba(col, Math.min(1, (1 - age) * 1.6));
        ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(rp.label, p.x, p.y - orbR - 10 - age * 16);
      }

      // D. Render the N 3D-Lit Studio-Glass Bloch-Purity Orbs
      for (let i = 0; i < N; i++) {
        const b = state.bloch[i];
        const { x, y, r } = orbLayout[i];
        const isHovered = hover === i;
        const isSTCol = state.hoveredSTCell && state.hoveredSTCell.col === i;

        if (pal.key === 'vertigo') {
          const shY = y + r + 24;
          const shGrad = ctx.createRadialGradient(x, shY, 1, x, shY, r * 0.95);
          shGrad.addColorStop(0, 'rgba(0, 45, 130, 0.16)');
          shGrad.addColorStop(1, 'rgba(0, 45, 130, 0)');
          ctx.fillStyle = shGrad;
          ctx.beginPath(); ctx.ellipse(x, shY, r * 0.9, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
        }

        // 1. Breathing Outer Entropy & Coherence Aura
        const auraLevel = Math.max(b.S, b.coh * 0.55);
        if (auraLevel > 0.02 && pal.key !== 'scientific') {
          const pulse = 1 + 0.06 * Math.sin(state.animPhase * 2.8 + i * 0.85);
          const haloR = r * (1.25 + auraLevel * (pal.key === 'phosphor' ? 0.72 : 0.58)) * pulse;
          const auraRGB = b.S >= b.coh * 0.4 ? pal.cyan : phaseToRGB(b.phase, pal);
          const grad = ctx.createRadialGradient(x, y, r * 0.32, x, y, haloR);
          grad.addColorStop(0, rgba(auraRGB, auraLevel * (pal.light ? 0.22 : 0.44)));
          grad.addColorStop(0.55, rgba(auraRGB, auraLevel * (pal.light ? 0.08 : 0.16)));
          grad.addColorStop(1, rgba(auraRGB, 0));
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(x, y, haloR, 0, Math.PI * 2); ctx.fill();
        }

        // 2. Razor-Thin Transparent Soap-Bubble Film (grazing Fresnel only at r > 0.84 + delicate Marangoni thin-film interference)
        const bubT = now * 0.00055 + i * 1.27;
        const fresGrad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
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
        ctx.fillStyle = fresGrad;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

        // Delicate refracted optical contact caustic floating beneath the bubble
        if (pal.key !== 'scientific') {
          const causY = y + r + 9;
          const causCol = b.p1 > 0.25 ? pal.gold : pal.cyan;
          const causG = ctx.createRadialGradient(x, causY, 1, x, causY, r * 0.92);
          const ca = (pal.light ? 0.13 : 0.20) * (0.65 + 0.5 * b.p1 + 0.35 * b.S);
          causG.addColorStop(0, rgba(causCol, ca));
          causG.addColorStop(0.55, rgba(causCol, ca * 0.32));
          causG.addColorStop(1, rgba(causCol, 0));
          ctx.fillStyle = causG;
          ctx.beginPath();
          ctx.ellipse(x, causY, r * 0.92, r * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle shifting soap-film Newton interference shimmer (clipped inside membrane)
        if (pal.key !== 'scientific') {
          ctx.save();
          ctx.beginPath(); ctx.arc(x, y, r - 0.3, 0, Math.PI * 2); ctx.clip();

          // Drifting thin-film interference contour A
          const fx1 = x + Math.cos(bubT * 1.05 + b.phase * 0.3) * r * 0.56;
          const fy1 = y + Math.sin(bubT * 0.78) * r * 0.54;
          const fg1 = ctx.createRadialGradient(fx1, fy1, r * 0.08, fx1, fy1, r * 0.85);
          const fAlpha1 = pal.light ? 0.14 : 0.17;
          fg1.addColorStop(0, `rgba(92, 238, 255, ${fAlpha1})`);
          fg1.addColorStop(0.38, `rgba(248, 138, 230, ${(fAlpha1 * 0.72).toFixed(3)})`);
          fg1.addColorStop(0.68, `rgba(255, 224, 126, ${(fAlpha1 * 0.45).toFixed(3)})`);
          fg1.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = fg1;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);

          // Counter-drifting thin-film interference contour B
          const fx2 = x - Math.cos(bubT * 0.67 + 1.4) * r * 0.58;
          const fy2 = y + Math.sin(bubT * 0.93 + 2.1) * r * 0.55;
          const fg2 = ctx.createRadialGradient(fx2, fy2, r * 0.08, fx2, fy2, r * 0.78);
          const fAlpha2 = pal.light ? 0.11 : 0.14;
          fg2.addColorStop(0, `rgba(255, 218, 124, ${fAlpha2})`);
          fg2.addColorStop(0.45, `rgba(125, 175, 255, ${(fAlpha2 * 0.70).toFixed(3)})`);
          fg2.addColorStop(1, 'rgba(105, 255, 212, 0)');
          ctx.fillStyle = fg2;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);

          // Hairline rotating iridescent meniscus right on the thin outer edge (1.25px)
          if (typeof ctx.createConicGradient === 'function') {
            const cg = ctx.createConicGradient(bubT * 0.55, x, y);
            const ra = pal.light ? 0.42 : 0.46;
            cg.addColorStop(0.00, `rgba(92, 240, 255, ${ra})`);
            cg.addColorStop(0.24, `rgba(250, 145, 232, ${ra})`);
            cg.addColorStop(0.48, `rgba(255, 224, 128, ${ra})`);
            cg.addColorStop(0.74, `rgba(120, 252, 208, ${ra})`);
            cg.addColorStop(1.00, `rgba(92, 240, 255, ${ra})`);
            ctx.strokeStyle = cg;
            ctx.lineWidth = 1.25;
            ctx.beginPath(); ctx.arc(x, y, r - 0.8, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }

        // 3. Interior Entanglement Plasma Mist / Sumi Ink Wash (softly visible inside hollow bubble)
        if (b.S > 0.02) {
          const mistGrad = ctx.createRadialGradient(x, y, 0, x, y, r);
          const coreA = pal.key === 'scientific' ? 0.28 : (pal.light ? 0.34 : 0.54);
          mistGrad.addColorStop(0, rgba(pal.cyan, b.S * coreA));
          mistGrad.addColorStop(0.72, rgba(pal.cyan, b.S * (coreA * 0.30)));
          mistGrad.addColorStop(1, rgba(pal.cyan, 0.02));
          ctx.fillStyle = mistGrad;
          ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.fill();
        }

        // 4. Equator & Meridian Guides + Luminous Equatorial Phase Arc
        ctx.strokeStyle = pal.orbGuide;
        ctx.lineWidth = 0.85;
        if (pal.key === 'scientific') ctx.setLineDash([2, 2]);
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.33, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
        if (pal.key === 'scientific') {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y);
          ctx.moveTo(x, y - 3); ctx.lineTo(x, y + 3);
          ctx.stroke();
        }
        if (b.coh > 0.12 && pal.key !== 'scientific') {
          ctx.strokeStyle = rgba(phaseToRGB(b.phase, pal), 0.36 + b.coh * 0.54);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.97, r * 0.33, 0, b.phase - 0.7, b.phase + 0.7);
          ctx.stroke();
        }

        // Delicate razor-thin soap-film window catchlights (tiny crisp glint + hairline bounce)
        if (pal.key !== 'scientific') {
          const wx = x - r * 0.44, wy = y - r * 0.44;
          const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, r * 0.20);
          wg.addColorStop(0, pal.light ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 255, 0.32)');
          wg.addColorStop(0.6, pal.light ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)');
          wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath(); ctx.arc(wx, wy, r * 0.20, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = pal.light ? 'rgba(255, 255, 255, 0.50)' : 'rgba(255, 255, 255, 0.24)';
          ctx.lineWidth = 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.90, Math.PI * 1.16, Math.PI * 1.34);
          ctx.stroke();

          ctx.strokeStyle = pal.light ? 'rgba(255, 255, 255, 0.24)' : 'rgba(210, 240, 255, 0.12)';
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.arc(x, y, r * 0.91, Math.PI * 0.20, Math.PI * 0.32);
          ctx.stroke();
        }

        // 5. Population P(|1>) Rim Gauge along outer shell
        if (b.p1 > 0.01) {
          ctx.strokeStyle = rgba(pal.gold, 0.50 + b.p1 * 0.46);
          ctx.lineWidth = pal.key === 'scientific' ? 1.8 : 2.0;
          ctx.beginPath();
          ctx.arc(x, y, r + 2.4, Math.PI * 0.5 - b.p1 * Math.PI, Math.PI * 0.5 + b.p1 * Math.PI);
          ctx.stroke();
        }

        // 6. Gossamer Hairline Bubble Rim
        ctx.strokeStyle = (isHovered || isSTCol) ? rgba(pal.gold, 0.98) : pal.orbShell;
        ctx.lineWidth = (isHovered || isSTCol) ? 2.0 : (pal.key === 'scientific' ? 1.15 : 0.75);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();

        // 7. Bloomed 3D-Projected Bloch Vector Arrow
        const px = x + (b.rx * 0.92 + b.ry * 0.34) * (r * 0.84);
        const py = y + (-b.rz + b.ry * 0.28) * (r * 0.84);

        if (b.coh > 0.08) {
          const eqY = y + (b.ry * 0.28) * (r * 0.84);
          ctx.strokeStyle = rgba(phaseToRGB(b.phase, pal), 0.38);
          ctx.setLineDash([2, 2]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py); ctx.lineTo(px, eqY); ctx.lineTo(x, y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        let vecRGB;
        if (pal.key === 'kintsugi') {
          vecRGB = (b.p1 > 0.25 || b.coh > 0.2) ? pal.coral : pal.slate;
        } else if (b.coh > 0.25) {
          vecRGB = phaseToRGB(b.phase, pal);
        } else if (b.p1 > 0.5) {
          vecRGB = pal.gold;
        } else {
          vecRGB = pal.slate;
        }

        if (b.r > 0.05) {
          if (!pal.light) {
            ctx.strokeStyle = rgba(vecRGB, pal.key === 'phosphor' ? 0.36 : 0.28);
            ctx.lineWidth = 6.2;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke();
          }

          ctx.strokeStyle = rgba(vecRGB, 0.98);
          ctx.lineWidth = pal.key === 'scientific' ? 2.0 : 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py); ctx.stroke();

          if (pal.key === 'scientific') {
            const ang = Math.atan2(py - y, px - x);
            const ah = 6.5;
            ctx.fillStyle = rgba(vecRGB, 1);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - ah * Math.cos(ang - 0.45), py - ah * Math.sin(ang - 0.45));
            ctx.lineTo(px - ah * Math.cos(ang + 0.45), py - ah * Math.sin(ang + 0.45));
            ctx.closePath(); ctx.fill();
          } else {
            ctx.fillStyle = pal.light ? rgba(vecRGB, 1) : '#ffffff';
            ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
            if (!pal.light) {
              ctx.strokeStyle = rgba(vecRGB, 0.95);
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }
        } else {
          ctx.fillStyle = rgba(pal.cyan, 0.95);
          ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
        }

        // 8. Qubit index label with subtle pill backdrop
        ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        const qLabel = 'q' + i;
        const lw = ctx.measureText(qLabel).width + 8;
        ctx.fillStyle = pal.canvasBg;
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.roundRect(x - lw * 0.5, y + r + 5, lw, 16, 4);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = isHovered ? pal.fg : pal.muted;
        ctx.fillText(qLabel, x, y + r + 17);

        // Cross-highlight ket bit from Hilbert Constellation hover!
        if (state.hoveredKet >= 0) {
          const bit = (state.hoveredKet >> (N - 1 - i)) & 1;
          const bw = 20, bh = 18;
          const bx = x - bw / 2, by = y - r - 24;
          ctx.fillStyle = bit === 1 ? rgba(pal.gold, 0.96) : pal.canvasSubtle;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 4);
          ctx.fill();
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = bit === 1 ? (pal.key === 'phosphor' ? '#021209' : '#ffffff') : pal.fg;
          ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillText(String(bit), x, by + 13);
        }
      }

      // Subtle pole key at left margin
      ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.muted;
      ctx.fillText('|0⟩ ↑', 12, orbY - orbR + 6);
      ctx.fillStyle = rgba(pal.gold, 0.95);
      ctx.fillText('|1⟩ ↓', 12, orbY + orbR + 2);

      // Subtle empty-entanglement cue when state is a pure product state
      if (state.links.length === 0) {
        ctx.font = '500 11px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.muted;
        ctx.globalAlpha = 0.72;
        ctx.fillText('Product state · S = 0', w * 0.5, Math.max(24, orbY - orbR - 28));
        ctx.globalAlpha = 1;
      }

      drawThemeCanvasOverlay(ctx, w, h, pal);
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // ACT II LEFT: QUANTUM SPACETIME WORLDSHEET + LIVE HALF-CHAIN PAGE SPARKLINE
    // -------------------------------------------------------------------------
    let stGeom = null;

    function renderSpacetime() {
      const { w, h, dpr } = fitCanvas(canvasST);
      const ctx = ctxST;
      const pal = getPalette();

      ctx.save();
      ctx.scale(dpr, dpr);
      drawThemeCanvasBackdrop(ctx, w, h, pal, 'spacetime');

      const N = state.N;
      const rows = state.history;
      const padL = 34, padT = 22, padB = 10;
      const sparkW = Math.max(66, Math.min(96, w * 0.19));
      const gapW = 10;
      const gridW = w - padL - sparkW - gapW - 10;
      const gridH = h - padT - padB;
      const maxR = state.maxHistory;
      const cellW = gridW / N;
      const cellH = gridH / maxR;

      stGeom = { padL, padT, gridW, gridH, cellW, cellH, maxR, N };

      // Column headers (q0..qN-1)
      ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = (state.hoveredOrb === i) ? rgba(pal.gold, 1) : pal.muted;
        ctx.fillText('q' + i, padL + (i + 0.5) * cellW, 15);
      }

      // Sparkline header
      const sparkX = padL + gridW + gapW;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'center';
      ctx.fillText('S(t)', sparkX + sparkW * 0.5, 15);

      // Draw each spacetime row (newest at bottom of filled region)
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const y = padT + r * cellH;

        // Measurement collapse event marker on left edge of spacetime row
        if (row.measuredHere) {
          ctx.fillStyle = rgba(pal.coral, 0.9);
          ctx.fillRect(padL - 4, y, 3, Math.max(3, cellH));
        }

        // Time axis tick every 10 rows
        if (r % 10 === 0 || r === rows.length - 1) {
          ctx.fillStyle = row.measuredHere ? rgba(pal.coral, 0.95) : pal.muted;
          ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(row.t.toFixed(0), padL - 6, y + Math.max(9, cellH));
        }

        for (let i = 0; i < N; i++) {
          const c = row.cells[i];
          const x = padL + i * cellW;

          if (state.spacetimeLens === 'unified') {
            // Layer 1: Entanglement entropy S(rho_i) aura / ink wash
            if (c.S > 0.01) {
              const sAlpha = pal.key === 'scientific' ? 0.36 : (pal.light ? 0.44 : 0.52);
              ctx.fillStyle = rgba(pal.cyan, c.S * sAlpha);
              ctx.fillRect(x + 0.5, y, cellW - 1, cellH + 0.4);
            }
            // Layer 2: Excitation population P(|1>) core
            if (c.p1 > 0.02) {
              const inset = Math.max(1, (1 - c.p1) * cellW * 0.34);
              ctx.fillStyle = rgba(pal.gold, 0.25 + c.p1 * 0.72);
              ctx.fillRect(x + inset, y + 0.4, Math.max(2, cellW - 2 * inset), Math.max(1.8, cellH - 0.5));
            }
            // Layer 3: Coherent phase micro-needle when equatorial coherence is strong
            if (c.coh > 0.22 && cellH >= 4) {
              const pCol = pal.key === 'kintsugi' ? pal.coral : phaseToRGB(c.phase, pal);
              ctx.strokeStyle = rgba(pCol, 0.9);
              ctx.lineWidth = 1.4;
              const cx = x + cellW * 0.5, cy = y + cellH * 0.5;
              const len = Math.min(cellW * 0.34, cellH * 0.45);
              ctx.beginPath();
              ctx.moveTo(cx - Math.cos(c.phase) * len, cy - Math.sin(c.phase) * len);
              ctx.lineTo(cx + Math.cos(c.phase) * len, cy + Math.sin(c.phase) * len);
              ctx.stroke();
            }
          } else if (state.spacetimeLens === 'entropy') {
            const sVal = Math.min(1, c.S);
            const alpha = sVal * (pal.light ? 0.85 : 0.92);
            ctx.fillStyle = rgba(pal.cyan, alpha);
            ctx.fillRect(x + 0.5, y, cellW - 1, cellH + 0.4);
            if (sVal > 0.75) {
              ctx.fillStyle = pal.light
                ? `rgba(15, 23, 42, ${((sVal - 0.75) * 1.4).toFixed(3)})`
                : `rgba(240, 253, 250, ${((sVal - 0.75) * 1.8).toFixed(3)})`;
              ctx.fillRect(x + cellW * 0.25, y + 0.5, cellW * 0.5, Math.max(1.5, cellH - 1));
            }
          } else {
            const pCol = phaseToRGB(c.phase, pal);
            if (c.coh > 0.08) {
              ctx.fillStyle = rgba(pCol, 0.2 + c.coh * 0.78);
              ctx.fillRect(x + 0.5, y, cellW - 1, cellH + 0.4);
            } else {
              const zCol = c.p1 >= 0.5 ? pal.gold : pal.slate;
              ctx.fillStyle = rgba(zCol, 0.14 + Math.abs(c.rz) * 0.65);
              ctx.fillRect(x + 0.5, y, cellW - 1, cellH + 0.4);
            }
          }
        }
      }

      // Glowing present-time scanline along the newest spacetime row
      if (rows.length > 0 && pal.key !== 'scientific') {
        const curY = padT + (rows.length - 0.5) * cellH;
        const sg = ctx.createLinearGradient(padL, curY - 4, padL, curY + 4);
        sg.addColorStop(0, rgba(pal.cyan, 0));
        sg.addColorStop(0.5, rgba(pal.cyan, pal.light ? 0.22 : 0.35));
        sg.addColorStop(1, rgba(pal.cyan, 0));
        ctx.fillStyle = sg;
        ctx.fillRect(padL, curY - 4, gridW, 8);
      }

      // Highlight hovered orb column or hovered spacetime cell
      if (state.hoveredOrb >= 0) {
        const hx = padL + state.hoveredOrb * cellW;
        ctx.strokeStyle = rgba(pal.gold, 0.65);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(hx, padT, cellW, gridH);
      }
      if (state.hoveredSTCell) {
        const { row, col } = state.hoveredSTCell;
        if (row >= 0 && row < rows.length) {
          ctx.strokeStyle = pal.fg;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(padL + col * cellW, padT + row * cellH, cellW, Math.max(4, cellH));
        }
      }

      // Outer grid frame
      ctx.strokeStyle = pal.gridLine;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, padT, gridW, gridH);

      // Right Margin: Vertical Half-Chain Entanglement S_{N/2}(t) Sparkline + Page Limit
      ctx.fillStyle = pal.canvasSubtle;
      ctx.fillRect(sparkX, padT, sparkW, gridH);
      ctx.strokeStyle = pal.gridLine;
      ctx.strokeRect(sparkX, padT, sparkW, gridH);

      const maxS = Math.max(state.N * 0.5, state.pageLimit + 0.2);
      const pageX = sparkX + (state.pageLimit / maxS) * (sparkW - 6) + 3;
      ctx.strokeStyle = rgba(pal.coral, 0.55);
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pageX, padT);
      ctx.lineTo(pageX, padT + gridH);
      ctx.stroke();
      ctx.setLineDash([]);

      if (rows.length > 0) {
        // Area fill
        ctx.beginPath();
        ctx.moveTo(sparkX + 2, padT);
        for (let r = 0; r < rows.length; r++) {
          const sx = sparkX + 2 + (rows[r].halfS / maxS) * (sparkW - 6);
          const sy = padT + (r + 0.5) * cellH;
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(sparkX + 2, padT + (rows.length - 0.5) * cellH);
        ctx.closePath();
        ctx.fillStyle = rgba(pal.cyan, pal.light ? 0.20 : 0.28);
        ctx.fill();

        if (!pal.light) {
          ctx.beginPath();
          for (let r = 0; r < rows.length; r++) {
            const sx = sparkX + 2 + (rows[r].halfS / maxS) * (sparkW - 6);
            const sy = padT + (r + 0.5) * cellH;
            if (r === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = rgba(pal.cyan, pal.key === 'phosphor' ? 0.34 : 0.26);
          ctx.lineWidth = 5.5;
          ctx.stroke();
        }

        // Crisp curve
        ctx.beginPath();
        for (let r = 0; r < rows.length; r++) {
          const sx = sparkX + 2 + (rows[r].halfS / maxS) * (sparkW - 6);
          const sy = padT + (r + 0.5) * cellH;
          if (r === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = rgba(pal.cyan, 0.96);
        ctx.lineWidth = pal.key === 'scientific' ? 1.5 : 2.1;
        ctx.stroke();

        // Live endpoint dot + luminous aura
        const last = rows[rows.length - 1];
        const lx = sparkX + 2 + (last.halfS / maxS) * (sparkW - 6);
        const ly = padT + (rows.length - 0.5) * cellH;
        if (!pal.light) {
          const eg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 10);
          eg.addColorStop(0, rgba(pal.gold, 0.65));
          eg.addColorStop(1, rgba(pal.gold, 0));
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.arc(lx, ly, 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = pal.light ? rgba(pal.gold, 1) : '#ffffff';
        ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
      }

      drawThemeCanvasOverlay(ctx, w, h, pal);
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // ACT II RIGHT: 2^N HILBERT-SPACE INTERFERENCE CONSTELLATION
    // -------------------------------------------------------------------------
    let renderedStars = [];

    function renderHilbert(now) {
      const { w, h, dpr } = fitCanvas(canvasHilb);
      const ctx = ctxHilb;
      const pal = getPalette();

      ctx.save();
      ctx.scale(dpr, dpr);
      drawThemeCanvasBackdrop(ctx, w, h, pal, 'hilbert');

      const N = state.N, dim = state.dim;
      const re = state.liveRe, im = state.liveIm;
      renderedStars = [];

      if (state.hilbertView === 'constellation') {
        const padL = 36, padR = 14, padT = 20, padB = 22;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;

        // Horizontal Hamming-weight strata guides (k = 0 .. N excitations)
        ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        for (let k = 0; k <= N; k++) {
          const y = padT + plotH - (k / N) * plotH;
          ctx.strokeStyle = pal.gridLine;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(padL + plotW, y);
          ctx.stroke();
          if (k % 2 === 0 || k === N) {
            ctx.fillStyle = pal.muted;
            ctx.fillText(k + '×1', padL - 5, y + 4);
          }
        }

        // Bottom axis label
        ctx.fillStyle = pal.muted;
        ctx.textAlign = 'center';
        ctx.fillText('← Left-weighted kets · Spatial Center of Mass · Right-weighted kets →', padL + plotW * 0.5, h - 6);

        // Draw vanishing ghost echoes from recent measurement collapse
        state.ghostStars = state.ghostStars.filter(g => now - g.t0 < 950);
        for (const g of state.ghostStars) {
          const age = (now - g.t0) / 950;
          const sc = state.starCoords[g.idx];
          const gx = padL + sc.nx * plotW;
          const gy = padT + plotH - (sc.wy / N) * plotH;
          const rad = Math.max(2, Math.sqrt(g.p) * 24) * (1 - age * 0.4);
          ctx.strokeStyle = rgba(pal.coral, (1 - age) * 0.7);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(gx, gy, rad + age * 6, 0, Math.PI * 2); ctx.stroke();
        }

        // Collect active basis states first so we can draw constellation filaments between top stars
        const active = [];
        for (let x = 0; x < dim; x++) {
          const ar = re[x], ai = im[x];
          const p = ar * ar + ai * ai;
          if (p < 0.00035) continue;
          const phase = Math.atan2(ai, ar);
          const sc = state.starCoords[x];
          const sx = padL + sc.nx * plotW;
          const sy = padT + plotH - (Math.max(0, Math.min(N, sc.wy)) / N) * plotH;
          const rad = Math.max(2.2, Math.min(18, Math.sqrt(p) * 24));
          active.push({ x, p, phase, sx, sy, rad, col: phaseToRGB(phase, pal) });
        }

        // Subtle luminous constellation web linking top 12 brightest basis states!
        if (active.length > 1 && pal.key !== 'scientific') {
          const topStars = active.slice().sort((a, b) => b.p - a.p).slice(0, 12);
          ctx.save();
          if (!pal.light) ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < topStars.length; i++) {
            for (let j = i + 1; j < topStars.length; j++) {
              const s1 = topStars[i], s2 = topStars[j];
              const d = Math.hypot(s1.sx - s2.sx, s1.sy - s2.sy);
              if (d > plotW * 0.42) continue;
              const strength = Math.sqrt(s1.p * s2.p) * (1 - d / (plotW * 0.42));
              if (strength < 0.006) continue;
              ctx.strokeStyle = rgba(s1.col, Math.min(0.45, strength * (pal.light ? 2.0 : 3.2)));
              ctx.lineWidth = 0.8 + Math.min(1.6, strength * 8);
              ctx.beginPath(); ctx.moveTo(s1.sx, s1.sy); ctx.lineTo(s2.sx, s2.sy); ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Render active stars with additive bloom & diffraction glints
        for (const st of active) {
          const { x, p, phase, sx, sy, rad, col } = st;
          const isHov = state.hoveredKet === x;

          // Optical starlight bloom for significant branches
          if ((p > 0.015 || isHov) && pal.key !== 'scientific') {
            ctx.save();
            if (!pal.light) ctx.globalCompositeOperation = 'lighter';
            const gRad = rad * (isHov ? 3.2 : 2.8);
            const gGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, gRad);
            gGrad.addColorStop(0, rgba(col, isHov ? 0.65 : (pal.light ? 0.30 : 0.52)));
            gGrad.addColorStop(0.5, rgba(col, isHov ? 0.22 : (pal.light ? 0.10 : 0.18)));
            gGrad.addColorStop(1, rgba(col, 0));
            ctx.fillStyle = gGrad;
            ctx.beginPath(); ctx.arc(sx, sy, gRad, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // 4-point diffraction star-cross glint on bright kets
          if (pal.key !== 'scientific' && p > 0.03) {
            const gl = rad * (pal.key === 'vertigo' ? 2.4 : 2.1);
            ctx.strokeStyle = pal.key === 'vertigo' ? rgba(pal.chroma || col, 0.6) : (pal.light ? rgba(col, 0.45) : `rgba(255,255,255,${Math.min(0.75, 0.25 + p * 1.4).toFixed(3)})`);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sx - gl, sy); ctx.lineTo(sx + gl, sy);
            ctx.moveTo(sx, sy - gl); ctx.lineTo(sx, sy + gl);
            ctx.stroke();
          }

          // Star core + incandescent center
          ctx.fillStyle = rgba(col, Math.min(1, 0.42 + Math.sqrt(p) * 1.12));
          ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();

          if (!pal.light && p > 0.025) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.2, rad * 0.36), 0, Math.PI * 2); ctx.fill();
          }

          if (pal.key === 'scientific') {
            ctx.strokeStyle = 'rgba(20, 25, 35, 0.35)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Phase orientation needle on prominent stars
          if (rad >= 4.2) {
            ctx.strokeStyle = pal.light ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.92)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + Math.cos(phase) * (rad + 3.5), sy + Math.sin(phase) * (rad + 3.5));
            ctx.stroke();
          }

          if (isHov) {
            ctx.strokeStyle = pal.fg;
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(sx, sy, rad + 4, 0, Math.PI * 2); ctx.stroke();
          }

          renderedStars.push({ idx: x, x: sx, y: sy, r: Math.max(6, rad + 3), p, phase });
        }

      } else {
        // "Top Kets" Ranked Complex Amplitude Bars
        const top = [];
        for (let x = 0; x < dim; x++) {
          const p = re[x] * re[x] + im[x] * im[x];
          if (p > 0.0005) top.push({ idx: x, p, phase: Math.atan2(im[x], re[x]) });
        }
        top.sort((a, b) => b.p - a.p);
        const maxShow = Math.min(14, top.length);
        const padL = 94, padR = 54, padT = 14, padB = 12;
        const rowH = Math.min(22, (h - padT - padB) / Math.max(1, maxShow));
        const maxBarW = w - padL - padR;

        ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        for (let k = 0; k < maxShow; k++) {
          const item = top[k];
          const y = padT + k * rowH;
          const ketStr = '|' + item.idx.toString(2).padStart(N, '0') + '⟩';
          const barW = Math.max(2, item.p * maxBarW);
          const col = phaseToRGB(item.phase, pal);
          const isHov = state.hoveredKet === item.idx;

          if (isHov) {
            ctx.fillStyle = pal.canvasSubtle;
            ctx.fillRect(4, y - 1, w - 8, rowH - 1);
          }

          ctx.fillStyle = isHov ? pal.fg : pal.muted;
          ctx.textAlign = 'right';
          ctx.fillText(ketStr, padL - 8, y + rowH * 0.68);

          ctx.fillStyle = rgba(col, 0.88);
          ctx.beginPath();
          ctx.roundRect(padL, y + 3, barW, Math.max(6, rowH - 8), pal.key === 'scientific' ? 1 : 3);
          ctx.fill();

          ctx.fillStyle = pal.fg;
          ctx.textAlign = 'left';
          ctx.fillText((item.p * 100).toFixed(1) + '%', padL + barW + 6, y + rowH * 0.68);

          renderedStars.push({
            idx: item.idx,
            x: padL + barW * 0.5,
            y: y + rowH * 0.5,
            r: rowH * 0.5,
            barRect: { x: 0, y, w, h: rowH },
            p: item.p,
            phase: item.phase
          });
        }
      }

      drawThemeCanvasOverlay(ctx, w, h, pal);
      ctx.restore();
    }

    // =========================================================================
    // 9. DOM TELEMETRY & CONTROLS SYNC
    // =========================================================================

    function updateMetricReadouts() {
      document.getElementById('metric-half-s').textContent = state.halfS.toFixed(2);
      document.getElementById('metric-local-s').textContent = state.meanLocalS.toFixed(2);
      document.getElementById('metric-ipr').textContent = state.ipr < 10 ? state.ipr.toFixed(1) : Math.round(state.ipr).toString();
      document.getElementById('metric-max-mi').textContent = state.maxMI.toFixed(2);
      document.getElementById('metric-norm').textContent = '‖Ψ‖ = ' + state.norm.toFixed(4);
      const tVal = (state.stepCount + (state.reversed ? -state.subProgress : state.subProgress)) * 0.5;
      document.getElementById('time-readout').textContent = tVal.toFixed(2);
    }

    function updateStatusBadge() {
      const el = document.getElementById('unitary-status');
      const sup = state.N === 8 ? '⁸' : state.N === 10 ? '¹⁰' : '¹²';
      if (state.wasMeasured) {
        el.textContent = `Collapsed · 2${sup} states`;
      } else if (state.reversed) {
        el.textContent = `Reversing U† · 2${sup} states`;
      } else {
        el.textContent = `Unitary · 2${sup} states`;
      }
    }

    function updateUndoButton() {
      const btn = document.getElementById('btn-undo-collapse');
      btn.classList.toggle('hidden', !state.preCollapseSnapshot);
    }

    function syncThemeSwatches() {
      const pal = getPalette();
      const sConc = document.getElementById('swatch-conc');
      const sMi = document.getElementById('swatch-mi');
      const sMist = document.getElementById('swatch-mist');
      if (sConc) sConc.style.backgroundColor = rgba(pal.gold, 1);
      if (sMi) sMi.style.backgroundColor = rgba(pal.cyan, 1);
      if (sMist) {
        sMist.style.backgroundColor = rgba(pal.cyan, 0.35);
        sMist.style.borderColor = rgba(pal.cyan, 1);
      }
      const cap = document.getElementById('theme-caption');
      if (cap && THEME_META[state.themeKey]) {
        cap.textContent = THEME_META[state.themeKey].caption;
      }
    }

    function setTheme(themeKey) {
      if (!THEME_META[themeKey]) return;
      state.themeKey = themeKey;
      try { /* theme managed by SPA core/theme.js */ } catch (_) {}
      const shell = document.getElementById('app-shell');
      if (shell) shell/* data-theme owned by SPA */.getAttribute("data-theme");
      syncSegmentedStyles();
      syncThemeSwatches();
      const now = performance.now();
      renderHero(now);
      renderSpacetime();
      renderHilbert(now);
    }

    function syncSegmentedStyles() {
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === state.themeKey;
        btn.className = 'theme-btn qca-pill-sm shrink-0 ' + (
          active
            ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
            : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        );
      });
      document.querySelectorAll('.rule-btn').forEach(btn => {
        const active = btn.dataset.rule === state.ruleKey;
        btn.className = 'rule-btn qca-pill-sm shrink-0';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      document.querySelectorAll('.lens-btn').forEach(btn => {
        const active = btn.dataset.lens === state.spacetimeLens;
        btn.className = 'lens-btn qca-pill-sm';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      document.querySelectorAll('.hview-btn').forEach(btn => {
        const active = btn.dataset.hview === state.hilbertView;
        btn.className = 'hview-btn qca-pill-sm';
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });
      const descEl = document.getElementById('rule-description');
      if (descEl) descEl.textContent = RULES[state.ruleKey].desc;
      const customEl = document.getElementById('custom-controls');
      if (customEl) customEl.classList.toggle('hidden', state.ruleKey !== 'custom');
    }

    function syncPlayUI() {
      document.getElementById('play-icon').textContent = state.playing ? '❚❚' : '▶';
      document.getElementById('play-label').textContent = state.playing ? 'Pause' : 'Play';
      document.getElementById('rev-label').textContent = state.reversed ? '← Reverse' : 'Forward';
      const revBtn = document.getElementById('btn-reverse');
      revBtn.classList.toggle('!bg-[var(--secondary)]', state.reversed);
      updateStatusBadge();
    }

    function setTuneDrawerOpen(open) {
      const drawer = document.getElementById('tune-drawer');
      const lbl = document.getElementById('tune-label');
      if (!drawer) return;
      drawer.classList.toggle('hidden', !open);
      if (lbl) lbl.textContent = open ? 'Configure ▴' : 'Configure ▾';
    }

    // =========================================================================
    // 10. EVENT HANDLERS & INTERACTION
    // =========================================================================

    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => setTheme(btn.dataset.themeChoice));
    });

    document.getElementById('btn-play').addEventListener('click', () => {
      state.playing = !state.playing;
      syncPlayUI();
    });

    document.getElementById('btn-step-fwd').addEventListener('click', () => {
      state.playing = false;
      state.reversed = false;
      stepDiscreteFull(1);
      syncPlayUI();
    });

    document.getElementById('btn-step-back').addEventListener('click', () => {
      state.playing = false;
      stepDiscreteFull(-1);
      syncPlayUI();
    });

    function toggleReverse() {
      const oldP = state.subProgress;
      if (oldP > 1e-4) {
        commitHalfStep(state.reversed ? -1 : 1);
        state.subProgress = Math.max(0, Math.min(1, 1 - oldP));
      }
      state.reversed = !state.reversed;
      updateLiveInterpolatedState();
      computeObservables(false);
      syncPlayUI();
    }

    document.getElementById('btn-reverse').addEventListener('click', toggleReverse);

    document.getElementById('btn-reset').addEventListener('click', () => {
      if (state.experimentTimer) { clearTimeout(state.experimentTimer); state.experimentTimer = null; }
      state.reversed = false;
      setInitialState();
      syncPlayUI();
    });

    document.getElementById('btn-undo-collapse').addEventListener('click', undoCollapse);

    document.getElementById('btn-tune-toggle').addEventListener('click', () => {
      const drawer = document.getElementById('tune-drawer');
      setTuneDrawerOpen(drawer.classList.contains('hidden'));
    });

    document.querySelectorAll('.rule-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.ruleKey = btn.dataset.rule;
        state.reversed = false;
        syncSegmentedStyles();
        if (state.ruleKey === 'custom') setTuneDrawerOpen(true);
        setInitialState();
        syncPlayUI();
      });
    });

    document.querySelectorAll('.lens-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.spacetimeLens = btn.dataset.lens;
        syncSegmentedStyles();
      });
    });

    document.querySelectorAll('.hview-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.hilbertView = btn.dataset.hview;
        syncSegmentedStyles();
      });
    });

    document.getElementById('select-init').addEventListener('change', e => {
      state.initKey = e.target.value;
      state.reversed = false;
      setInitialState();
      syncPlayUI();
    });

    document.getElementById('select-n').addEventListener('change', e => {
      allocBuffers(parseInt(e.target.value, 10));
      state.reversed = false;
      setInitialState();
      syncPlayUI();
    });

    document.getElementById('select-bc').addEventListener('change', e => {
      state.bc = e.target.value;
      setInitialState();
    });

    document.getElementById('select-click').addEventListener('change', e => {
      state.clickMode = e.target.value;
    });

    document.getElementById('slider-speed').addEventListener('input', e => {
      state.speed = parseFloat(e.target.value);
    });

    function updateCustomRule() {
      const t0 = document.getElementById('trig-0').checked;
      const t1 = document.getElementById('trig-1').checked;
      const t2 = document.getElementById('trig-2').checked;
      const theta = parseFloat(document.getElementById('custom-theta').value);
      const phi = parseFloat(document.getElementById('custom-phi').value);
      document.getElementById('custom-theta-val').textContent = (theta / Math.PI).toFixed(2) + 'π';
      document.getElementById('custom-phi-val').textContent = (phi / Math.PI).toFixed(2) + 'π';
      RULES.custom.triggers = [t0, t1, t2];
      RULES.custom.gate = makeRyRz(theta, phi);
    }
    ['trig-0', 'trig-1', 'trig-2', 'custom-theta', 'custom-phi'].forEach(id => {
      document.getElementById(id).addEventListener('input', updateCustomRule);
    });

    // Hero Canvas Hover & Click
    function hitTestOrb(clientX, clientY) {
      const rect = canvasHero.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      for (let i = 0; i < orbLayout.length; i++) {
        const o = orbLayout[i];
        if (Math.hypot(mx - o.x, my - o.y) <= o.r + 10) return i;
      }
      return -1;
    }

    canvasHero.addEventListener('mousemove', e => {
      const hit = hitTestOrb(e.clientX, e.clientY);
      state.hoveredOrb = hit;
      const tel = document.getElementById('orb-telemetry');
      if (hit >= 0) {
        const b = state.bloch[hit];
        let bestLk = null;
        for (const lk of state.links) {
          if (lk.i === hit || lk.j === hit) {
            if (!bestLk || lk.mi > bestLk.mi) bestLk = lk;
          }
        }
        const partnerStr = bestLk
          ? ` · I(${bestLk.i}:${bestLk.j})=${bestLk.mi.toFixed(2)}`
          : ' · pure';
        tel.textContent = `q${hit} · P(|1⟩)=${b.p1.toFixed(2)} · S=${b.S.toFixed(2)}b${partnerStr}`;
      } else {
        tel.textContent = 'Click any qubit to measure';
      }
    });

    canvasHero.addEventListener('mouseleave', () => {
      state.hoveredOrb = -1;
      document.getElementById('orb-telemetry').textContent = 'Click any qubit to measure';
    });

    canvasHero.addEventListener('click', e => {
      const hit = hitTestOrb(e.clientX, e.clientY);
      if (hit >= 0) interactWithOrb(hit);
    });

    // Spacetime Canvas Hover
    canvasST.addEventListener('mousemove', e => {
      if (!stGeom) return;
      const rect = canvasST.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const { padL, padT, gridW, gridH, cellW, cellH, N } = stGeom;
      if (mx >= padL && mx <= padL + gridW && my >= padT && my <= padT + gridH) {
        const col = Math.min(N - 1, Math.max(0, Math.floor((mx - padL) / cellW)));
        const row = Math.floor((my - padT) / cellH);
        if (row >= 0 && row < state.history.length) {
          state.hoveredSTCell = { row, col };
          const rObj = state.history[row];
          const c = rObj.cells[col];
          document.getElementById('spacetime-telemetry').textContent =
            `t=${rObj.t.toFixed(1)} · q${col} · P(|1⟩)=${c.p1.toFixed(2)} · S=${c.S.toFixed(2)}b`;
          return;
        }
      }
      state.hoveredSTCell = null;
      document.getElementById('spacetime-telemetry').textContent =
        'Space horizontal · Time downward · Right: S(t)';
    });

    canvasST.addEventListener('mouseleave', () => {
      state.hoveredSTCell = null;
      document.getElementById('spacetime-telemetry').textContent =
        'Space horizontal · Time downward · Right: S(t)';
    });

    // Hilbert Canvas Hover -> Cross-highlights exact ket bits on top Bloch orbs!
    canvasHilb.addEventListener('mousemove', e => {
      const rect = canvasHilb.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = null, bestDist = 18;
      for (const st of renderedStars) {
        if (st.barRect) {
          if (my >= st.barRect.y && my <= st.barRect.y + st.barRect.h) { best = st; break; }
        } else {
          const d = Math.hypot(mx - st.x, my - st.y);
          if (d <= st.r && d < bestDist) { bestDist = d; best = st; }
        }
      }
      if (best) {
        state.hoveredKet = best.idx;
        const ketStr = '|' + best.idx.toString(2).padStart(state.N, '0') + '⟩';
        document.getElementById('hilbert-telemetry').textContent =
          `${ketStr} · ${(best.p * 100).toFixed(2)}% · φ=${best.phase >= 0 ? '+' : ''}${best.phase.toFixed(2)}`;
      } else {
        state.hoveredKet = -1;
        document.getElementById('hilbert-telemetry').textContent =
          'Hover a star to project |x⟩ onto the chain';
      }
    });

    canvasHilb.addEventListener('mouseleave', () => {
      state.hoveredKet = -1;
      document.getElementById('hilbert-telemetry').textContent =
        'Hover a star to project |x⟩ onto the chain';
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); state.playing = !state.playing; syncPlayUI(); }
      else if (e.code === 'ArrowRight') { state.playing = false; state.reversed = false; stepDiscreteFull(1); syncPlayUI(); }
      else if (e.code === 'ArrowLeft') { state.playing = false; stepDiscreteFull(-1); syncPlayUI(); }
      else if (e.key === 'r' || e.key === 'R') { state.reversed = false; setInitialState(); syncPlayUI(); }
      else if (e.key === 'v' || e.key === 'V') { toggleReverse(); }
      else if (e.key === 't' || e.key === 'T') {
        const nextIdx = (THEME_ORDER.indexOf(state.themeKey) + 1) % THEME_ORDER.length;
        setTheme(THEME_ORDER[nextIdx]);
      }
    });

    // Collapsible Field Guide & Guided Experiments
    document.getElementById('btn-guide-toggle').addEventListener('click', () => {
      const body = document.getElementById('guide-body');
      const hidden = body.classList.toggle('hidden');
      document.getElementById('guide-chevron').textContent = hidden ? '▾' : '▴';
    });

    document.getElementById('exp-rewind').addEventListener('click', () => {
      if (state.experimentTimer) clearTimeout(state.experimentTimer);
      state.ruleKey = 'scrambler';
      state.initKey = 'single';
      document.getElementById('select-init').value = 'single';
      state.reversed = false;
      state.playing = true;
      state.speed = 1.4;
      document.getElementById('slider-speed').value = '1.4';
      syncSegmentedStyles();
      setInitialState();
      syncPlayUI();
      // Auto-reverse after scrambling to high entanglement!
      state.experimentTimer = setTimeout(() => {
        if (!state.reversed) toggleReverse();
      }, 4200);
    });

    document.getElementById('exp-spooky').addEventListener('click', () => {
      if (state.experimentTimer) clearTimeout(state.experimentTimer);
      state.ruleKey = 'goldilocks';
      state.initKey = 'single';
      state.clickMode = 'measure';
      document.getElementById('select-init').value = 'single';
      document.getElementById('select-click').value = 'measure';
      state.reversed = false;
      state.playing = false;
      syncSegmentedStyles();
      setInitialState();
      // Evolve 4 full steps into a crisp, richly entangled web & pause for clicking!
      for (let s = 0; s < 4; s++) stepDiscreteFull(1);
      syncPlayUI();
      document.getElementById('orb-telemetry').textContent = 'Paused at t=4.0 — click any glowing orb to collapse';
    });

    document.getElementById('exp-soliton').addEventListener('click', () => {
      if (state.experimentTimer) clearTimeout(state.experimentTimer);
      state.ruleKey = 'walk';
      state.initKey = 'two';
      document.getElementById('select-init').value = 'two';
      state.reversed = false;
      state.playing = true;
      state.speed = 1.0;
      document.getElementById('slider-speed').value = '1.0';
      syncSegmentedStyles();
      setInitialState();
      syncPlayUI();
    });

    // Live theme sync without resetting simulation
    window.addEventListener('themechange', () => {
      syncThemeSwatches();
      const now = performance.now();
      renderHero(now);
      renderSpacetime();
      renderHilbert(now);
    });

    // =========================================================================
    // 11. MAIN ANIMATION LOOP
    // =========================================================================

    function tick(now) {
      if (!state.lastFrameTime) state.lastFrameTime = now;
      const dt = Math.min(0.05, (now - state.lastFrameTime) / 1000);
      state.lastFrameTime = now;
      state.animPhase += dt;

      if (state.playing) {
        // 1 full QCA step = 2 half-layers; speed = full steps per second
        state.subProgress += dt * state.speed * 2;
        if (state.subProgress >= 1) {
          const carry = state.subProgress - 1;
          commitHalfStep(state.reversed ? -1 : 1);
          state.subProgress = Math.min(0.95, carry);
          // Stop cleanly at t=0 when auto-reversing back to initial state
          if (state.reversed && state.stepCount === 0 && !state.wasMeasured) {
            state.subProgress = 0;
            state.playing = false;
            state.reversed = false;
            syncPlayUI();
          }
        }
        updateLiveInterpolatedState();
        computeObservables(false);
      }

      renderHero(now);
      renderSpacetime();
      renderHilbert(now);
      requestAnimationFrame(tick);
    }

    // Boot (restore saved theme if present & listen for OS appearance changes)
    try {
      const savedTheme = localStorage.getItem('qca-theme');
      if (savedTheme && THEME_META[savedTheme]) {
        state.themeKey = savedTheme;
        const sh = document.getElementById('app-shell');
        if (sh) sh/* data-theme owned by SPA */.getAttribute("data-theme");
      }
    } catch (_) {}
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (state.themeKey === 'system') {
          syncThemeSwatches();
          const now = performance.now();
          renderHero(now);
          renderSpacetime();
          renderHilbert(now);
        }
      });
    }
    allocBuffers(10);
    syncSegmentedStyles();
    syncThemeSwatches();
    setInitialState();
    syncPlayUI();
    requestAnimationFrame(tick);
  

    // Wire SPA global theme sync into this lab instance
    window.addEventListener('themechange', (ev) => { const t = ev?.detail?.theme || document.getElementById('app-shell')?.getAttribute('data-theme') || 'system'; if (typeof setTheme === 'function') setTheme(t); });

    // Sync initial theme from SPA shell immediately on mount
    const __initT = document.getElementById('app-shell')?.getAttribute('data-theme') || 'system';
    window.addEventListener('themechange', () => {});
    host.notifyTheme(__initT);

    // Expose deep-link / ⌘K preset parameter handler
    __applyParams = function (params) {
      if (!params) return;
      
      if (params.rule) {
        const b = document.querySelector('.rule-btn[data-rule="' + params.rule + '"]');
        if (b) b.click();
      }
      if (params.lens) {
        const b = document.querySelector('.lens-btn[data-lens="' + params.lens + '"]');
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
