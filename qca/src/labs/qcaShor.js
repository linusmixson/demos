// Auto-modularized SPA Lab Module: qcaShor.js (Zero-Build Native ES Module)
const TEMPLATE = "<!-- HERO STAGE -->\n    <section class=\"qca-panel overflow-hidden\">\n      <!-- Top Control Bar: QCA Compilation Target + Playback Dock -->\n      <div class=\"flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-b border-[var(--card-border)]\">\n        <div class=\"flex flex-wrap items-center gap-2\">\n          <!-- Register Width selector -->\n          <div class=\"qca-track\" role=\"radiogroup\" aria-label=\"Qubit Register Width\">\n            <button data-nc=\"4\" class=\"nc-btn qca-pill-sm\">8q (4c+4w)</button>\n            <button data-nc=\"6\" class=\"nc-btn qca-pill-sm\">10q (6c+4w)</button>\n          </div>\n\n          <label class=\"inline-flex items-center gap-1.5 text-[11.5px] text-[var(--muted-foreground)] pl-1\">\n            <span>Base a</span>\n            <select data-id=\"sel-base\" class=\"qca-select font-mono tabular-nums\"></select>\n          </label>\n\n          <div class=\"qca-track\" role=\"radiogroup\" aria-label=\"Tick Speed\">\n            <button data-speed=\"2.5\" class=\"spd-btn qca-pill-sm\">1&times;</button>\n            <button data-speed=\"6\" class=\"spd-btn qca-pill-sm\">2&times;</button>\n            <button data-speed=\"14\" class=\"spd-btn qca-pill-sm\">4&times;</button>\n          </div>\n        </div>\n\n        <!-- Playback & Readout Dock -->\n        <div class=\"flex flex-wrap items-center gap-1.5\">\n          <button data-id=\"btn-play\" class=\"qca-icon-btn !bg-[var(--primary)] !text-[var(--primary-foreground)] !border-transparent px-3\" title=\"Run / Pause QCA Evolution (Space)\">\n            <span data-id=\"play-icon\">&#9646;&#9646;</span>\n            <span data-id=\"play-label\">Pause</span>\n          </button>\n          <button data-id=\"btn-step-back\" class=\"qca-icon-btn\" title=\"Step Backward &tau;&dagger; (Left Arrow)\">&#9666;</button>\n          <button data-id=\"btn-step-fwd\" class=\"qca-icon-btn\" title=\"Step Forward &tau; (Right Arrow)\">&#9656;</button>\n          <button data-id=\"btn-jump-end\" class=\"qca-icon-btn px-2.5\" title=\"Evolve all Margolus ticks through QFT&dagger; immediately\">Run to T</button>\n          <button data-id=\"btn-reset\" class=\"qca-icon-btn\" title=\"Reset QCA Lattice to t = 0 (R)\">&#8635;</button>\n\n          <span class=\"qca-divider mx-0.5\"></span>\n\n          <button data-id=\"btn-sample\" class=\"qca-icon-btn !border-[var(--primary)] px-3\" title=\"Measure counting qubits of the QCA data column &amp; factor N=15 via continued fractions\">\n            Sample Shot\n          </button>\n          <button data-id=\"btn-sample100\" class=\"qca-icon-btn px-2.5\" title=\"Fire 100 Born-rule shots from the live QCA data column\">\n            100&times;\n          </button>\n        </div>\n      </div>\n\n      <!-- Subtle Status Strip -->\n      <div class=\"px-4 sm:px-5 py-2 border-b border-[var(--card-border)] bg-[var(--content)] flex flex-wrap items-center justify-between gap-2 text-xs\">\n        <div class=\"flex items-center gap-2 min-w-0\">\n          <span data-id=\"stage-pill\" class=\"px-2 py-0.5 rounded-md font-mono text-[11px] bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--card-border)] shrink-0\">Stage 1</span>\n          <span data-id=\"tick-label\" class=\"font-mono text-[11.5px] text-[var(--foreground)] truncate\">Data col x = 0 colliding with program col 0</span>\n        </div>\n        <div class=\"flex items-center gap-3 font-mono text-[11px] tabular-nums text-[var(--muted-foreground)] shrink-0\">\n          <span data-id=\"tick-progress\">Tick 0 / 101</span>\n          <span data-id=\"parity-badge\">Even (0,1)(2,3)</span>\n          <span data-id=\"hilbert-badge\">256 amp</span>\n        </div>\n      </div>\n\n      <!-- Main Visualization Canvas -->\n      <div class=\"relative bg-[var(--content)]\">\n        <canvas data-id=\"qca-canvas\" class=\"w-full h-[470px] sm:h-[510px] cursor-pointer\"></canvas>\n        <!-- Subtle Hover Inspector Badge -->\n        <div data-id=\"hover-pill\" class=\"hidden pointer-events-none absolute top-3 right-3 max-w-xs px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-xs shadow-sm font-mono\"></div>\n      </div>\n\n      <!-- Hero Footer: Recessed View Switcher + Live Telemetry -->\n      <div class=\"qca-dock-bar px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3\">\n        <div class=\"flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full\">\n          <span class=\"text-[11.5px] text-[var(--muted-foreground)] shrink-0\">View</span>\n          <div class=\"qca-track shrink-0\" role=\"radiogroup\" aria-label=\"Visualization View\">\n            <button data-view=\"lattice\" class=\"view-btn qca-pill-sm\">2D Margolus Lattice</button>\n            <button data-view=\"worldsheet\" class=\"view-btn qca-pill-sm\">Spacetime Worldsheet</button>\n            <button data-view=\"spectrum\" class=\"view-btn qca-pill-sm\">QFT &amp; Entanglement</button>\n          </div>\n        </div>\n\n        <div class=\"flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-mono tabular-nums text-[var(--muted-foreground)]\">\n          <span>||&Psi;||&sup2; <strong data-id=\"tel-norm\" class=\"text-[var(--foreground)] font-medium\">1.000000</strong></span>\n          <span>S<sub>cut</sub> <strong data-id=\"tel-ent\" class=\"text-[var(--foreground)] font-medium\">0.000</strong></span>\n          <span>Data x <strong data-id=\"tel-xdata\" class=\"text-[var(--foreground)] font-medium\">0</strong></span>\n          <span>Exact Shor Fid <strong data-id=\"tel-shorfid\" class=\"text-[var(--foreground)] font-medium\">&mdash;</strong></span>\n        </div>\n      </div>\n    </section>\n\n    <!-- TWO-CARD ROW: Factoring Readout & Fixed 2x2 Margolus Rule Inspector -->\n    <section class=\"grid grid-cols-1 lg:grid-cols-2 gap-4\">\n\n      <!-- Card 1: Born-Rule Readout & Continued-Fractions Factoring -->\n      <div class=\"qca-panel p-5 space-y-3.5\">\n        <div class=\"flex items-center justify-between gap-2\">\n          <div>\n            <h2 class=\"text-[13px] font-semibold tracking-[-0.01em] text-[var(--foreground)]\">QCA Readout &amp; Continued-Fractions Factoring</h2>\n            <p class=\"text-[11.5px] text-[var(--muted-foreground)] mt-0.5\">Born-rule measurement on the emerged counting register &rarr; period r &rarr; prime factors of 15</p>\n          </div>\n          <span data-id=\"factor-status\" class=\"px-2.5 py-0.5 rounded-md text-[11px] font-mono bg-[var(--secondary)] text-[var(--foreground)] border border-[var(--card-border)] shrink-0\">Ready</span>\n        </div>\n\n        <!-- Factoring Result Hero Banner -->\n        <div data-id=\"factor-banner\" class=\"rounded-lg border border-[var(--card-border)] bg-[var(--content)] p-3.5 space-y-1.5\">\n          <div class=\"flex flex-wrap items-baseline justify-between gap-2\">\n            <span data-id=\"factor-equation\" class=\"text-[15px] font-mono font-medium text-[var(--foreground)]\">15 = ? &times; ?</span>\n            <span data-id=\"factor-shot-meta\" class=\"text-[11px] font-mono text-[var(--muted-foreground)]\">Run to T, then click Sample Shot</span>\n          </div>\n          <p data-id=\"factor-trace\" class=\"text-[11.5px] font-mono text-[var(--muted-foreground)] leading-relaxed\">\n            No measurement taken yet. Measuring after tick T collapses the QCA counting qubits onto a QFT&dagger; harmonic peak y &approx; k&middot;Q/r.\n          </p>\n        </div>\n\n        <!-- Compact Shot Summary + Recent Shots -->\n        <div class=\"grid grid-cols-3 gap-2.5 text-xs\">\n          <div class=\"rounded-lg border border-[var(--card-border)] bg-[var(--content)] px-3 py-2\">\n            <div class=\"text-[11px] text-[var(--muted-foreground)]\">Shots</div>\n            <div data-id=\"stat-shots\" class=\"font-mono text-sm font-medium text-[var(--foreground)] tabular-nums mt-0.5\">0</div>\n          </div>\n          <div class=\"rounded-lg border border-[var(--card-border)] bg-[var(--content)] px-3 py-2\">\n            <div class=\"text-[11px] text-[var(--muted-foreground)]\">Factored 3&times;5</div>\n            <div data-id=\"stat-rate\" class=\"font-mono text-sm font-medium text-[var(--foreground)] tabular-nums mt-0.5\">&mdash;</div>\n          </div>\n          <div class=\"rounded-lg border border-[var(--card-border)] bg-[var(--content)] px-3 py-2\">\n            <div class=\"text-[11px] text-[var(--muted-foreground)]\">True Order r</div>\n            <div data-id=\"stat-order\" class=\"font-mono text-sm font-medium text-[var(--foreground)] tabular-nums mt-0.5\">r = 4</div>\n          </div>\n        </div>\n\n        <div data-id=\"recent-shots\" class=\"flex flex-wrap gap-1.5 min-h-[26px] items-center text-[11px] font-mono\">\n          <span class=\"text-[var(--muted-foreground)]\">Shot log will appear here.</span>\n        </div>\n      </div>\n\n      <!-- Card 2: Fixed 2x2 Margolus Unitary Rule tau & Reversibility Proof -->\n      <div class=\"qca-panel p-5 space-y-3.5\">\n        <div class=\"flex items-center justify-between gap-2\">\n          <div>\n            <h2 class=\"text-[13px] font-semibold tracking-[-0.01em] text-[var(--foreground)]\">Single Fixed 2&times;2 Margolus Rule &tau;</h2>\n            <p class=\"text-[11.5px] text-[var(--muted-foreground)] mt-0.5\">Identical local unitary everywhere &mdash; zero external gate control during evolution</p>\n          </div>\n          <button data-id=\"btn-verify-rewind\" class=\"qca-icon-btn px-3 shrink-0\" title=\"Run full forward tau^T then exact adjoint (tau†)^T to prove unitarity and Shor fidelity\">\n            Verify &tau;&dagger; Rewind\n          </button>\n        </div>\n\n        <!-- Exact Formal Rule Equation -->\n        <div class=\"rounded-lg border border-[var(--card-border)] bg-[var(--content)] p-3.5 space-y-1.5 text-[11.5px] font-mono\">\n          <div class=\"text-[var(--foreground)] font-medium\">\n            &tau;(D<sub>top</sub>, D<sub>bot</sub>, P<sub>top</sub>, P<sub>bot</sub>) = H-SWAP<sub>2&times;2</sub> &compfn; U<sub>ctrl</sub>(P<sub>top</sub>, P<sub>bot</sub>)\n          </div>\n          <div class=\"text-[var(--muted-foreground)] leading-relaxed\">\n            On every 2&times;2 plaquette (shifted +1,+1 each tick): left cells (D &rarr;) receive local gate U<sub>ctrl</sub> selected by classical right cells (&larr; P), then columns horizontally counter-propagate.\n          </div>\n        </div>\n\n        <!-- Active Colliding Plaquettes Right Now -->\n        <div class=\"space-y-1.5\">\n          <div class=\"flex items-center justify-between text-[11.5px]\">\n            <span class=\"text-[var(--muted-foreground)]\">Active 2&times;2 collisions at current tick</span>\n            <span data-id=\"active-tick-badge\" class=\"font-mono text-[var(--foreground)] tabular-nums\">t = 0</span>\n          </div>\n          <div data-id=\"active-plaquettes\" class=\"flex flex-wrap gap-1.5 min-h-[26px] items-center text-[11px] font-mono\"></div>\n        </div>\n\n        <!-- Compiled Primitive Gate Census & Rewind Proof Output -->\n        <div data-id=\"gate-census\" class=\"flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--muted-foreground)] pt-2 border-t border-[var(--card-border)]\"></div>\n        <div data-id=\"verify-output\" class=\"hidden rounded-lg border border-[var(--card-border)] bg-[var(--content)] px-3 py-2 text-[11.5px] font-mono text-[var(--foreground)]\"></div>\n      </div>\n\n    </section>\n\n    <!-- Collapsible Architecture & Literature Notes -->\n    <details class=\"qca-panel px-5 py-3.5 text-xs\">\n      <summary class=\"cursor-pointer font-medium text-[var(--foreground)] select-none flex items-center justify-between\">\n        <span>How Raussendorf&rsquo;s 2D Margolus QCA Compiles &amp; Runs Shor&rsquo;s Algorithm</span>\n        <span class=\"text-[var(--muted-foreground)] font-normal\">Click to expand</span>\n      </summary>\n      <div class=\"mt-3 pt-3 border-t border-[var(--card-border)] grid grid-cols-1 md:grid-cols-3 gap-4 text-[var(--muted-foreground)] leading-relaxed\">\n        <div>\n          <strong class=\"text-[var(--foreground)] block mb-1\">1. Translation-Invariant Universality</strong>\n          Following Raussendorf (<em>Phys. Rev. A</em> 72, 022301, 2005), no targeted gates are fired in time. One identical 2&times;2 Margolus unitary &tau; tiles the entire 2D grid every tick. The entire Shor circuit is encoded solely into the initial positions of classical program columns marching left through the right-moving quantum data column.\n        </div>\n        <div>\n          <strong class=\"text-[var(--foreground)] block mb-1\">2. Zero-Ancilla Exact Modular Arithmetic</strong>\n          For N = 15 on 4 work qubits, multiplying by 2, 4, or 8 mod 15 is an exact cyclic bit-shift (decomposed into 2&ndash;3 Fredkin <code>CSWAP</code> gates via 7-gate nearest-neighbor <code>CV/CNOT</code> Toffolis), while multiplying by 14 (&equiv; &minus;1) is 4 bitwise <code>CNOT</code>s. Together they synthesize exact <code>C-U<sub>a</sub></code> for every coprime base a &isin; {2, 4, 7, 8, 11, 13}.\n        </div>\n        <div>\n          <strong class=\"text-[var(--foreground)] block mb-1\">3. Why Full 2<sup>N</sup> Simulation Is Exact</strong>\n          Because program cells stay in classical computational basis states (never superposed), quantum entanglement never leaks into the program stream&mdash;it stays strictly inside the moving n-qubit data column. Every forward tick &tau; and backward tick &tau;&dagger; is simulated exactly on all 2<sup>n</sup> complex amplitudes, matching textbook Shor to 12+ decimal digits.\n        </div>\n      </div>\n    </details>";

export function mountLab(rootEl, host) {
  rootEl.innerHTML = TEMPLATE;
  const document = host.doc;
  const window = host.win;
  const requestAnimationFrame = host.raf;

  let __applyParams = null;

  (function () {

    'use strict';

    // =========================================================================
    // 1. NUMBER THEORY & CONTINUED FRACTIONS
    // =========================================================================
    const N_TARGET = 15;
    const BASE_OPTIONS = [
      { a: 7,  r: 4, label: 'a = 7  (r = 4)' },
      { a: 2,  r: 4, label: 'a = 2  (r = 4)' },
      { a: 8,  r: 4, label: 'a = 8  (r = 4)' },
      { a: 13, r: 4, label: 'a = 13 (r = 4)' },
      { a: 11, r: 2, label: 'a = 11 (r = 2)' },
      { a: 4,  r: 2, label: 'a = 4  (r = 2)' },
    ];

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
        e >>= 1;
      }
      return res;
    }

    // Exact Continued-Fractions Convergents of y / Q
    function continuedFractionConvergents(num, den, maxDen) {
      const convs = [];
      let a = num, b = den;
      let pPrev = 0, pCurr = 1;
      let qPrev = 1, qCurr = 0;
      while (b !== 0) {
        const q = Math.floor(a / b);
        const r = a % b;
        const pNext = q * pCurr + pPrev;
        const qNext = q * qCurr + qPrev;
        if (qNext > maxDen) break;
        convs.push({ p: pNext, q: qNext });
        pPrev = pCurr; pCurr = pNext;
        qPrev = qCurr; qCurr = qNext;
        a = b; b = r;
      }
      return convs;
    }

    function decodeShorShot(y, Q, a, N = N_TARGET) {
      if (y === 0) {
        return { ok: false, y, r: null, p: null, q: null, trace: `Measured y = 0 (trivial harmonic 0/Q) — retry shot.` };
      }
      const convs = continuedFractionConvergents(y, Q, N);
      const candidates = [];
      for (const c of convs) {
        if (c.q > 1 && c.q <= N) {
          candidates.push(c.q);
          if (c.q * 2 <= N) candidates.push(c.q * 2);
        }
      }
      const seen = new Set();
      for (const r of candidates) {
        if (seen.has(r)) continue;
        seen.add(r);
        if (modPow(a, r, N) !== 1) continue;
        if (r % 2 !== 0) {
          return { ok: false, y, r, p: null, q: null, trace: `y/${Q} = ${y}/${Q} → r = ${r} (odd, cannot halve) — retry.` };
        }
        const half = modPow(a, r / 2, N);
        if (half === N - 1 || half === 1) {
          return { ok: false, y, r, p: null, q: null, trace: `y/${Q} → r = ${r}, but ${a}^${r/2} ≡ ${half} (mod ${N}) is trivial — retry.` };
        }
        const f1 = gcd(half - 1, N);
        const f2 = gcd(half + 1, N);
        if (f1 > 1 && f1 < N && f2 > 1 && f2 < N) {
          const p = Math.min(f1, f2), q = Math.max(f1, f2);
          return {
            ok: true, y, r, p, q,
            trace: `y/${Q} = ${y}/${Q} → CF denominator r = ${r} (${a}^${r} ≡ 1) → gcd(${a}^${r/2}±1, 15) = gcd(${half-1},15), gcd(${half+1},15) → ${p} × ${q} = 15!`
          };
        }
      }
      return {
        ok: false, y, r: null, p: null, q: null,
        trace: `Measured y = ${y} (y/${Q} = ${(y / Q).toFixed(4)}): no valid even order r ≤ ${N} extracted (try after tick T).`
      };
    }

    // =========================================================================
    // 2. LINEAR-NEAREST-NEIGHBOR (LNN) MARGOLUS QCA COMPILER FOR SHOR (N=15)
    // =========================================================================
    const OP_META = {
      'H':    { short: 'H',   name: 'Hadamard',           formula: '(X + Z)/√2 on row',                  kind: 'single' },
      'X':    { short: 'X',   name: 'Pauli-X',            formula: 'Bit-flip on row',                    kind: 'single' },
      'SW':   { short: 'SW',  name: 'SWAP',               formula: '|ab⟩ → |ba⟩ on (y, y+1)',            kind: 'swap'   },
      'CXd':  { short: 'CX↓', name: 'CNOT (↓)',           formula: 'ctrl=y, tgt=y+1',                    kind: 'cnot'   },
      'CXu':  { short: 'CX↑', name: 'CNOT (↑)',           formula: 'ctrl=y+1, tgt=y',                    kind: 'cnot'   },
      'CVd':  { short: 'CV↓', name: 'Ctrl-√X (↓)',        formula: 'V = (1+i)/2·I + (1−i)/2·X',          kind: 'cv'     },
      'CVu':  { short: 'CV↑', name: 'Ctrl-√X (↑)',        formula: 'V = (1+i)/2·I + (1−i)/2·X',          kind: 'cv'     },
      'CVdg': { short: 'V†↓', name: 'Ctrl-√X† (↓)',       formula: 'V† = (1−i)/2·I + (1+i)/2·X',         kind: 'cv'     },
      'CVug': { short: 'V†↑', name: 'Ctrl-√X† (↑)',       formula: 'V† = (1−i)/2·I + (1+i)/2·X',         kind: 'cv'     },
      'CP2':  { short: 'R₂',  name: 'Ctrl-Phase −π/2',    formula: 'diag(1, 1, 1, −i)',                  kind: 'cp'     },
      'CP3':  { short: 'R₃',  name: 'Ctrl-Phase −π/4',    formula: 'diag(1, 1, 1, e^(−iπ/4))',           kind: 'cp'     },
      'CP4':  { short: 'R₄',  name: 'Ctrl-Phase −π/8',    formula: 'diag(1, 1, 1, e^(−iπ/8))',           kind: 'cp'     },
      'CP5':  { short: 'R₅',  name: 'Ctrl-Phase −π/16',   formula: 'diag(1, 1, 1, e^(−iπ/16))',          kind: 'cp'     },
      'CP6':  { short: 'R₆',  name: 'Ctrl-Phase −π/32',   formula: 'diag(1, 1, 1, e^(−iπ/32))',          kind: 'cp'     },
    };

    function wireName(w, nc) {
      if (w < nc) return 'c' + (nc - 1 - w);
      return 'w' + (3 - (w - nc));
    }

    function compileRaussendorfShor(a, nc = 4) {
      const nw = 4;
      const n = nc + nw;

      const wireAtRow = Array.from({ length: n }, (_, i) => i);
      const rowOfWire = Array.from({ length: n }, (_, i) => i);

      const columns = [];
      let currentStage = 1;
      let currentStageLabel = 'Stage 1 · Hadamard Superposition';
      const rowReady = new Int32Array(n);

      function ensureColumn(t) {
        while (columns.length <= t) {
          columns.push({
            t: columns.length,
            stage: currentStage,
            stageLabel: currentStageLabel,
            singleOps: new Array(n).fill(null),
            pairOps: new Array(n).fill(null),
          });
        }
      }

      function scheduleSingle(row, op, minTick = 0) {
        let t = Math.max(rowReady[row], minTick);
        ensureColumn(t);
        while (columns[t].singleOps[row] !== null || columns[t].pairOps[row] !== null) {
          t++;
          ensureColumn(t);
        }
        columns[t].singleOps[row] = op;
        columns[t].stage = currentStage;
        columns[t].stageLabel = currentStageLabel;
        rowReady[row] = t + 1;
        return t;
      }

      function schedulePair(y, op, minTick = 0) {
        let t = Math.max(rowReady[y], rowReady[y + 1], minTick);
        if ((t & 1) !== (y & 1)) t++;
        ensureColumn(t);
        while (
          columns[t].singleOps[y] !== null || columns[t].singleOps[y + 1] !== null ||
          columns[t].pairOps[y] !== null || columns[t].pairOps[y + 1] !== null
        ) {
          t += 2;
          ensureColumn(t);
        }
        columns[t].pairOps[y] = op;
        columns[t].pairOps[y + 1] = 'PAIR_BOT';
        columns[t].stage = currentStage;
        columns[t].stageLabel = currentStageLabel;
        rowReady[y] = t + 1;
        rowReady[y + 1] = t + 1;

        if (op === 'SW') {
          const w0 = wireAtRow[y];
          const w1 = wireAtRow[y + 1];
          wireAtRow[y] = w1;
          wireAtRow[y + 1] = w0;
          rowOfWire[w1] = y;
          rowOfWire[w0] = y + 1;
        }
        return t;
      }

      function barrier() {
        const m = Math.max(...rowReady);
        for (let i = 0; i < n; i++) rowReady[i] = m;
        return m;
      }

      function moveWireTo(w, targetRow) {
        while (rowOfWire[w] < targetRow) schedulePair(rowOfWire[w], 'SW');
        while (rowOfWire[w] > targetRow) schedulePair(rowOfWire[w] - 1, 'SW');
      }

      function bringAdjacent(wA, wB) {
        let rA = rowOfWire[wA], rB = rowOfWire[wB];
        while (Math.abs(rA - rB) > 1) {
          if (rA < rB) schedulePair(rA, 'SW');
          else schedulePair(rA - 1, 'SW');
          rA = rowOfWire[wA];
          rB = rowOfWire[wB];
        }
      }

      function apply2Q(ctrlW, tgtW, kind) {
        bringAdjacent(ctrlW, tgtW);
        const rc = rowOfWire[ctrlW], rt = rowOfWire[tgtW];
        const top = Math.min(rc, rt);
        const ctrlIsTop = rc < rt;
        let op;
        if (kind === 'CX') op = ctrlIsTop ? 'CXd' : 'CXu';
        else if (kind === 'CV') op = ctrlIsTop ? 'CVd' : 'CVu';
        else if (kind === 'CVg') op = ctrlIsTop ? 'CVdg' : 'CVug';
        else op = kind;
        schedulePair(top, op);
      }

      function applyCSWAP(ctrlW, aW, bW) {
        apply2Q(bW, aW, 'CX');
        apply2Q(aW, bW, 'CV');
        apply2Q(ctrlW, aW, 'CX');
        apply2Q(aW, bW, 'CVg');
        apply2Q(ctrlW, aW, 'CX');
        apply2Q(ctrlW, bW, 'CV');
        apply2Q(bW, aW, 'CX');
      }

      const w3 = nc + 0, w2 = nc + 1, w1 = nc + 2, w0 = nc + 3;
      function applyCtrlModMul15(ctrlW, mul) {
        const m = ((mul % 15) + 15) % 15;
        if (m === 1) return;
        if (m === 2) {
          applyCSWAP(ctrlW, w3, w2);
          applyCSWAP(ctrlW, w2, w1);
          applyCSWAP(ctrlW, w1, w0);
        } else if (m === 4) {
          applyCSWAP(ctrlW, w3, w1);
          applyCSWAP(ctrlW, w2, w0);
        } else if (m === 8) {
          applyCSWAP(ctrlW, w1, w0);
          applyCSWAP(ctrlW, w2, w1);
          applyCSWAP(ctrlW, w3, w2);
        } else if (m === 14) {
          apply2Q(ctrlW, w3, 'CX');
          apply2Q(ctrlW, w2, 'CX');
          apply2Q(ctrlW, w1, 'CX');
          apply2Q(ctrlW, w0, 'CX');
        } else if (m === 7) {
          applyCtrlModMul15(ctrlW, 8);
          applyCtrlModMul15(ctrlW, 14);
        } else if (m === 13) {
          applyCtrlModMul15(ctrlW, 2);
          applyCtrlModMul15(ctrlW, 14);
        } else if (m === 11) {
          applyCtrlModMul15(ctrlW, 4);
          applyCtrlModMul15(ctrlW, 14);
        }
      }

      // Stage 1: Hadamard Superposition
      currentStage = 1;
      currentStageLabel = 'Stage 1 · Hadamard Superposition';
      for (let i = 0; i < nc; i++) scheduleSingle(rowOfWire[i], 'H');
      barrier();

      // Stage 2: Controlled Modular Exponentiation a^x mod 15
      for (let j = 0; j < nc; j++) {
        const pow = modPow(a, 1 << j, 15);
        if (pow === 1) continue;
        const ctrlW = nc - 1 - j;
        currentStage = 2;
        currentStageLabel = `Stage 2 · C-U(${a}^${1 << j} ≡ ${pow} mod 15)`;
        applyCtrlModMul15(ctrlW, pow);
        barrier();
      }

      // Stage 3: Nearest-Neighbor Inverse QFT†
      currentStage = 3;
      currentStageLabel = 'Stage 3 · Inverse QFT† (Nearest-Neighbor)';
      for (let i = 0; i < n; i++) moveWireTo(i, i);
      barrier();

      for (let k = 0; k < nc; k++) {
        for (let j = 0; j < k; j++) {
          apply2Q(j, k, 'CP' + (k - j + 1));
        }
        scheduleSingle(rowOfWire[k], 'H');
      }

      // Bit-reverse counting qubits to canonical MSB..LSB on rows 0..nc-1
      for (let k = 0; k < nc; k++) moveWireTo(nc - 1 - k, k);
      for (let w = 0; w < nw; w++) moveWireTo(nc + w, nc + w);

      // Reconstruct exact wireAtRowHistory[0..T] and primitive gate census
      const T = columns.length;
      const wireHistory = new Array(T + 1);
      const curWires = Array.from({ length: n }, (_, i) => i);
      wireHistory[0] = [...curWires];

      const counts = { H: 0, SW: 0, CX: 0, CV: 0, CP: 0 };
      let stage2Start = T, stage3Start = T;
      for (let t = 0; t < T; t++) {
        const col = columns[t];
        if (col.stage === 2 && stage2Start === T) stage2Start = t;
        if (col.stage === 3 && stage3Start === T) stage3Start = t;
        for (let y = 0; y < n; y++) {
          if (col.singleOps[y] === 'H') counts.H++;
          const op = col.pairOps[y];
          if (op && op !== 'PAIR_BOT') {
            if (op === 'SW') {
              counts.SW++;
              const tmp = curWires[y];
              curWires[y] = curWires[y + 1];
              curWires[y + 1] = tmp;
            } else if (op.startsWith('CX')) counts.CX++;
            else if (op.startsWith('CV')) counts.CV++;
            else if (op.startsWith('CP')) counts.CP++;
          }
        }
        wireHistory[t + 1] = [...curWires];
      }

      return { a, nc, nw, n, T, columns, wireHistory, counts, stage2Start, stage3Start };
    }

    // =========================================================================
    // 3. EXACT 2x2 MARGOLUS PLAQUETTE UNITARY ENGINE (tau & tau†)
    // =========================================================================
    function applySingleGate(re, im, n, row, op) {
      const dim = 1 << n;
      const bit = 1 << (n - 1 - row);
      const invS2 = Math.SQRT1_2;
      if (op === 'H') {
        for (let i = 0; i < dim; i += (bit << 1)) {
          for (let j = 0; j < bit; j++) {
            const i0 = i + j, i1 = i0 + bit;
            const r0 = re[i0], m0 = im[i0], r1 = re[i1], m1 = im[i1];
            re[i0] = (r0 + r1) * invS2; im[i0] = (m0 + m1) * invS2;
            re[i1] = (r0 - r1) * invS2; im[i1] = (m0 - m1) * invS2;
          }
        }
      } else if (op === 'X') {
        for (let i = 0; i < dim; i += (bit << 1)) {
          for (let j = 0; j < bit; j++) {
            const i0 = i + j, i1 = i0 + bit;
            let t = re[i0]; re[i0] = re[i1]; re[i1] = t;
            t = im[i0]; im[i0] = im[i1]; im[i1] = t;
          }
        }
      }
    }

    function applyPairGate(re, im, n, topRow, op, dagger = false) {
      const dim = 1 << n;
      const bTop = 1 << (n - 1 - topRow);
      const bBot = 1 << (n - 2 - topRow);
      let cCos = 1, cSin = 0;
      const isCP = op.startsWith('CP');
      if (isCP) {
        const m = parseInt(op.slice(2), 10);
        const angle = (dagger ? 1 : -1) * (2 * Math.PI) / (1 << m);
        cCos = Math.cos(angle); cSin = Math.sin(angle);
      }

      for (let s = 0; s < dim; s++) {
        if ((s & bTop) || (s & bBot)) continue;
        const i01 = s | bBot;
        const i10 = s | bTop;
        const i11 = s | bTop | bBot;

        if (op === 'SW') {
          let t = re[i01]; re[i01] = re[i10]; re[i10] = t;
          t = im[i01]; im[i01] = im[i10]; im[i10] = t;
        } else if (op === 'CXd') {
          let t = re[i10]; re[i10] = re[i11]; re[i11] = t;
          t = im[i10]; im[i10] = im[i11]; im[i11] = t;
        } else if (op === 'CXu') {
          let t = re[i01]; re[i01] = re[i11]; re[i11] = t;
          t = im[i01]; im[i01] = im[i11]; im[i11] = t;
        } else if (isCP) {
          const r = re[i11], mm = im[i11];
          re[i11] = r * cCos - mm * cSin;
          im[i11] = r * cSin + mm * cCos;
        } else {
          // CVd, CVdg, CVu, CVug
          const isDag = (op === 'CVdg' || op === 'CVug') !== dagger;
          const a0 = (op === 'CVd' || op === 'CVdg') ? i10 : i01;
          const a1 = i11;
          const r0 = re[a0], m0 = im[a0], r1 = re[a1], m1 = im[a1];
          if (!isDag) {
            re[a0] = 0.5 * ((r0 - m0) + (r1 + m1));
            im[a0] = 0.5 * ((r0 + m0) + (m1 - r1));
            re[a1] = 0.5 * ((r0 + m0) + (r1 - m1));
            im[a1] = 0.5 * ((m0 - r0) + (r1 + m1));
          } else {
            re[a0] = 0.5 * ((r0 + m0) + (r1 - m1));
            im[a0] = 0.5 * ((m0 - r0) + (r1 + m1));
            re[a1] = 0.5 * ((r0 - m0) + (r1 + m1));
            im[a1] = 0.5 * ((r0 + m0) + (m1 - r1));
          }
        }
      }
    }

    function applyMargolusTick(re, im, n, col, dagger = false) {
      for (let y = 0; y < n; y++) {
        const op = col.pairOps[y];
        if (op && op !== 'PAIR_BOT') applyPairGate(re, im, n, y, op, dagger);
        const sop = col.singleOps[y];
        if (sop) applySingleGate(re, im, n, y, sop);
      }
    }

    function referenceShorState(a, nc) {
      const nw = 4, n = nc + nw;
      const Q = 1 << nc, dim = 1 << n;
      const re = new Float64Array(dim), im = new Float64Array(dim);
      const invQ = 1 / Q;
      for (let x = 0; x < Q; x++) {
        const w = modPow(a, x, 15);
        for (let y = 0; y < Q; y++) {
          const idx = (y << nw) | w;
          const ang = -2 * Math.PI * x * y / Q;
          re[idx] += Math.cos(ang) * invQ;
          im[idx] += Math.sin(ang) * invQ;
        }
      }
      return { re, im };
    }

    function stateFidelity(re1, im1, re2, im2) {
      let ovR = 0, ovI = 0;
      for (let i = 0; i < re1.length; i++) {
        ovR += re1[i] * re2[i] + im1[i] * im2[i];
        ovI += re1[i] * im2[i] - im1[i] * re2[i];
      }
      return ovR * ovR + ovI * ovI;
    }

    function stateNorm(re, im) {
      let s = 0;
      for (let i = 0; i < re.length; i++) s += re[i] * re[i] + im[i] * im[i];
      return s;
    }

    // =========================================================================
    // 4. EXACT QUANTUM OBSERVABLES (Bloch, Purity, Pairwise Mutual Info, Cut S)
    // =========================================================================
    function computeSingleQubitObservables(re, im, n) {
      const dim = 1 << n;
      const bx = new Float64Array(n), by = new Float64Array(n), bz = new Float64Array(n);
      const purity = new Float64Array(n), ent = new Float64Array(n);
      for (let q = 0; q < n; q++) {
        const bit = 1 << (n - 1 - q);
        let p0 = 0, p1 = 0, offR = 0, offI = 0;
        for (let i = 0; i < dim; i += (bit << 1)) {
          for (let j = 0; j < bit; j++) {
            const i0 = i + j, i1 = i0 + bit;
            const r0 = re[i0], m0 = im[i0], r1 = re[i1], m1 = im[i1];
            p0 += r0 * r0 + m0 * m0;
            p1 += r1 * r1 + m1 * m1;
            // rho_01 = sum c0 * conj(c1)
            offR += r0 * r1 + m0 * m1;
            offI += m0 * r1 - r0 * m1;
          }
        }
        bx[q] = 2 * offR;
        by[q] = -2 * offI;
        bz[q] = p0 - p1;
        const r = Math.min(1, Math.hypot(bx[q], by[q], bz[q]));
        purity[q] = r;
        const l1 = Math.max(1e-12, 0.5 * (1 + r));
        const l2 = Math.max(1e-12, 0.5 * (1 - r));
        ent[q] = -(l1 * Math.log2(l1) + l2 * Math.log2(l2));
      }
      return { bx, by, bz, purity, ent };
    }

    // Exact 2-qubit reduced density matrix entropy S(i,j) via 4x4 Hermitian Jacobi eigensolver
    function entropy4x4(Hre, Him) {
      // Real symmetric 8x8 block [[Re, -Im], [Im, Re]] has duplicated eigenvalues
      // Fast Jacobi on 8x8 symmetric matrix (~30 us)
      const M = new Float64Array(64);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          const r = Hre[i * 4 + j], im = Him[i * 4 + j];
          M[i * 8 + j] = r;
          M[(i + 4) * 8 + (j + 4)] = r;
          M[i * 8 + (j + 4)] = -im;
          M[(i + 4) * 8 + j] = im;
        }
      }
      for (let iter = 0; iter < 40; iter++) {
        let p = 0, q = 1, maxv = 0;
        for (let i = 0; i < 8; i++) {
          for (let j = i + 1; j < 8; j++) {
            const v = Math.abs(M[i * 8 + j]);
            if (v > maxv) { maxv = v; p = i; q = j; }
          }
        }
        if (maxv < 1e-10) break;
        const app = M[p * 8 + p], aqq = M[q * 8 + q], apq = M[p * 8 + q];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t), s = t * c;
        for (let k = 0; k < 8; k++) {
          if (k === p || k === q) continue;
          const mkp = M[k * 8 + p], mkq = M[k * 8 + q];
          M[k * 8 + p] = M[p * 8 + k] = c * mkp - s * mkq;
          M[k * 8 + q] = M[q * 8 + k] = s * mkp + c * mkq;
        }
        M[p * 8 + p] = app - t * apq;
        M[q * 8 + q] = aqq + t * apq;
        M[p * 8 + q] = M[q * 8 + p] = 0;
      }
      const evs = [];
      for (let i = 0; i < 8; i++) evs.push(M[i * 8 + i]);
      evs.sort((a, b) => b - a);
      let S = 0;
      // Each eigenvalue of 4x4 Hermitian appears twice
      for (let i = 0; i < 8; i += 2) {
        const l = Math.max(0, 0.5 * (evs[i] + evs[i + 1]));
        if (l > 1e-11) S -= l * Math.log2(l);
      }
      return S;
    }

    function computeMutualInfoMatrix(re, im, n, singleEnt) {
      const dim = 1 << n;
      const MI = new Float64Array(n * n);
      const Hre = new Float64Array(16), Him = new Float64Array(16);
      for (let a = 0; a < n; a++) {
        const bA = 1 << (n - 1 - a);
        for (let b = a + 1; b < n; b++) {
          const bB = 1 << (n - 1 - b);
          Hre.fill(0); Him.fill(0);
          for (let s = 0; s < dim; s++) {
            if ((s & bA) || (s & bB)) continue;
            const idx = [s, s | bB, s | bA, s | bA | bB];
            for (let u = 0; u < 4; u++) {
              const ru = re[idx[u]], mu = im[idx[u]];
              for (let v = u; v < 4; v++) {
                const rv = re[idx[v]], mv = im[idx[v]];
                const pr = ru * rv + mu * mv;
                const pi = mu * rv - ru * mv;
                Hre[u * 4 + v] += pr;
                Him[u * 4 + v] += pi;
              }
            }
          }
          for (let u = 0; u < 4; u++) {
            for (let v = 0; v < u; v++) {
              Hre[u * 4 + v] = Hre[v * 4 + u];
              Him[u * 4 + v] = -Him[v * 4 + u];
            }
          }
          const Sab = entropy4x4(Hre, Him);
          const mi = Math.max(0, singleEnt[a] + singleEnt[b] - Sab);
          MI[a * n + b] = MI[b * n + a] = mi;
        }
      }
      return MI;
    }

    // Exact counting-vs-work bipartite Von Neumann entanglement entropy S_cut via 16x16 work RDM
    function computeBipartiteEntropy(re, im, nc, nw) {
      // Work register has 16 states (2^4) — build 16x16 rho_W = Tr_C(|Psi><Psi|)
      const W = 1 << nw; // 16
      const Q = 1 << nc;
      const Rre = new Float64Array(W * W), Rim = new Float64Array(W * W);
      // Fast check: compute Tr(rho_W^2) first; if pure, S=0
      for (let w1 = 0; w1 < W; w1++) {
        for (let w2 = w1; w2 < W; w2++) {
          let sr = 0, si = 0;
          for (let y = 0; y < Q; y++) {
            const i1 = (y << nw) | w1;
            const i2 = (y << nw) | w2;
            sr += re[i1] * re[i2] + im[i1] * im[i2];
            si += im[i1] * re[i2] - re[i1] * im[i2];
          }
          Rre[w1 * W + w2] = sr; Rim[w1 * W + w2] = si;
          Rre[w2 * W + w1] = sr; Rim[w2 * W + w1] = -si;
        }
      }
      // Identify non-zero rows to reduce matrix size (at most 4-8 active states for N=15!)
      const active = [];
      for (let w = 0; w < W; w++) {
        if (Rre[w * W + w] > 1e-11) active.push(w);
      }
      const m = active.length;
      if (m <= 1) return 0;
      const N2 = 2 * m;
      const M = new Float64Array(N2 * N2);
      for (let i = 0; i < m; i++) {
        const wi = active[i];
        for (let j = 0; j < m; j++) {
          const wj = active[j];
          const r = Rre[wi * W + wj], imv = Rim[wi * W + wj];
          M[i * N2 + j] = r;
          M[(i + m) * N2 + (j + m)] = r;
          M[i * N2 + (j + m)] = -imv;
          M[(i + m) * N2 + j] = imv;
        }
      }
      for (let iter = 0; iter < 120; iter++) {
        let p = 0, q = 1, maxv = 0;
        for (let i = 0; i < N2; i++) {
          for (let j = i + 1; j < N2; j++) {
            const v = Math.abs(M[i * N2 + j]);
            if (v > maxv) { maxv = v; p = i; q = j; }
          }
        }
        if (maxv < 1e-10) break;
        const app = M[p * N2 + p], aqq = M[q * N2 + q], apq = M[p * N2 + q];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t), s = t * c;
        for (let k = 0; k < N2; k++) {
          if (k === p || k === q) continue;
          const mkp = M[k * N2 + p], mkq = M[k * N2 + q];
          M[k * N2 + p] = M[p * N2 + k] = c * mkp - s * mkq;
          M[k * N2 + q] = M[q * N2 + k] = s * mkp + c * mkq;
        }
        M[p * N2 + p] = app - t * apq;
        M[q * N2 + q] = aqq + t * apq;
        M[p * N2 + q] = M[q * N2 + p] = 0;
      }
      const evs = [];
      for (let i = 0; i < N2; i++) evs.push(M[i * N2 + i]);
      evs.sort((a, b) => b - a);
      let S = 0;
      for (let i = 0; i < N2; i += 2) {
        const l = Math.max(0, 0.5 * (evs[i] + evs[i + 1]));
        if (l > 1e-11) S -= l * Math.log2(l);
      }
      return S;
    }

    // Marginal distributions (counting physical rows 0..nc-1, logical work bits w3..w0)
    function computeRegisterMarginals(re, im, prog, tick) {
      const { nc, nw, n } = prog;
      const Q = 1 << nc, W = 1 << nw, dim = 1 << n;
      const countP = new Float64Array(Q);
      const countPhase = new Float64Array(Q);
      const countRe = new Float64Array(Q), countIm = new Float64Array(Q);
      const workP = new Float64Array(W);
      const jointP = new Float64Array(Q * W);

      // Map logical work wires nc..n-1 to their current physical rows at tick
      const wires = prog.wireHistory[tick];
      const workBitPos = new Int32Array(nw);
      for (let row = 0; row < n; row++) {
        const lw = wires[row];
        if (lw >= nc) {
          workBitPos[lw - nc] = n - 1 - row;
        }
      }

      for (let s = 0; s < dim; s++) {
        const r = re[s], m = im[s];
        const p = r * r + m * m;
        if (p < 1e-15) continue;
        const yPhys = s >> nw;
        countP[yPhys] += p;
        countRe[yPhys] += r;
        countIm[yPhys] += m;

        // Logical work value w
        let wVal = 0;
        if ((s >> workBitPos[0]) & 1) wVal |= 8;
        if ((s >> workBitPos[1]) & 1) wVal |= 4;
        if ((s >> workBitPos[2]) & 1) wVal |= 2;
        if ((s >> workBitPos[3]) & 1) wVal |= 1;
        workP[wVal] += p;
        jointP[yPhys * W + wVal] += p;
      }
      for (let y = 0; y < Q; y++) {
        countPhase[y] = Math.atan2(countIm[y], countRe[y]);
      }
      return { countP, countPhase, workP, jointP };
    }

    // =========================================================================
    // 5. APPLICATION STATE & PRECOMPUTED WORLDLINES
    // =========================================================================
    const state = {
      a: 7,
      nc: 4,
      speed: 6, // ticks per second
      view: 'lattice', // 'lattice' | 'worldsheet' | 'spectrum'
      playing: true,
      tick: 0,
      subTick: 0, // [0, 1) smooth animation phase between tick and tick+1
      prog: null,
      re: null,
      im: null,
      refShor: null,
      obs: null,
      mi: null,
      entCut: 0,
      marginals: null,
      // Lightweight spacetime history for Worldsheet view (precomputed in <3ms)
      historyEnt: null,  // Float32Array((T+1) * n)
      historyBz: null,   // Float32Array((T+1) * n)
      // Shots
      shots: [],
      totalShots: 0,
      factoredShots: 0,
      lastShot: null,
      // Hover / Scrub state
      hoverInfo: null,
      draggingScrub: false,
      lastTime: 0,
      // Layout rects for hit-testing
      hitZones: { minimap: null, grid: null, worldsheet: null },
    };

    function initSimulation(keepPlaying = true) {
      state.prog = compileRaussendorfShor(state.a, state.nc);
      const { n, T, nc, nw } = state.prog;
      const dim = 1 << n;
      state.re = new Float64Array(dim);
      state.im = new Float64Array(dim);
      state.re[1] = 1; // |0...0>_c |0001>_w
      state.refShor = referenceShorState(state.a, state.nc);

      state.tick = 0;
      state.subTick = 0;
      state.playing = keepPlaying;
      state.shots = [];
      state.totalShots = 0;
      state.factoredShots = 0;
      state.lastShot = null;

      // Precompute spacetime worldsheet history (Bloch Z & per-qubit entanglement) in ~2ms
      const tmpRe = new Float64Array(dim);
      const tmpIm = new Float64Array(dim);
      tmpRe[1] = 1;
      state.historyEnt = new Float32Array((T + 1) * n);
      state.historyBz = new Float32Array((T + 1) * n);

      for (let t = 0; t <= T; t++) {
        const ob = computeSingleQubitObservables(tmpRe, tmpIm, n);
        for (let y = 0; y < n; y++) {
          state.historyEnt[t * n + y] = ob.ent[y];
          state.historyBz[t * n + y] = ob.bz[y];
        }
        if (t < T) applyMargolusTick(tmpRe, tmpIm, n, state.prog.columns[t], false);
      }

      document.getElementById('verify-output').classList.add('hidden');
      refreshObservables();
      updateStaticUI();
      updateDynamicUI();
    }

    function refreshObservables() {
      const { n, nc, nw } = state.prog;
      state.obs = computeSingleQubitObservables(state.re, state.im, n);
      state.mi = computeMutualInfoMatrix(state.re, state.im, n, state.obs.ent);
      state.entCut = computeBipartiteEntropy(state.re, state.im, nc, nw);
      state.marginals = computeRegisterMarginals(state.re, state.im, state.prog, state.tick);
    }

    function stepForward() {
      if (state.tick >= state.prog.T) {
        state.playing = false;
        state.subTick = 0;
        updatePlayButton();
        return false;
      }
      applyMargolusTick(state.re, state.im, state.prog.n, state.prog.columns[state.tick], false);
      state.tick++;
      state.subTick = 0;
      refreshObservables();
      updateDynamicUI();
      return true;
    }

    function stepBackward() {
      if (state.tick <= 0) {
        state.subTick = 0;
        return false;
      }
      state.tick--;
      applyMargolusTick(state.re, state.im, state.prog.n, state.prog.columns[state.tick], true);
      state.subTick = 0;
      refreshObservables();
      updateDynamicUI();
      return true;
    }

    function seekToTick(targetTick) {
      targetTick = Math.max(0, Math.min(state.prog.T, Math.round(targetTick)));
      while (state.tick < targetTick) {
        applyMargolusTick(state.re, state.im, state.prog.n, state.prog.columns[state.tick], false);
        state.tick++;
      }
      while (state.tick > targetTick) {
        state.tick--;
        applyMargolusTick(state.re, state.im, state.prog.n, state.prog.columns[state.tick], true);
      }
      state.subTick = 0;
      refreshObservables();
      updateDynamicUI();
    }

    function sampleShots(count) {
      const Q = 1 << state.prog.nc;
      const P = state.marginals.countP;
      let lastRes = null;
      for (let k = 0; k < count; k++) {
        const u = Math.random();
        let acc = 0, y = Q - 1;
        for (let i = 0; i < Q; i++) {
          acc += P[i];
          if (u <= acc) { y = i; break; }
        }
        const res = decodeShorShot(y, Q, state.a, N_TARGET);
        state.totalShots++;
        if (res.ok) state.factoredShots++;
        state.shots.unshift(res);
        if (state.shots.length > 18) state.shots.pop();
        lastRes = res;
      }
      state.lastShot = lastRes;
      updateShotUI();
    }

    function verifyTauDaggerRewind() {
      const { n, T, columns } = state.prog;
      const dim = 1 << n;
      const rRe = new Float64Array(dim), rIm = new Float64Array(dim);
      rRe[1] = 1;
      const t0 = performance.now();
      let maxNormErr = 0;
      for (let t = 0; t < T; t++) {
        applyMargolusTick(rRe, rIm, n, columns[t], false);
        const ne = Math.abs(stateNorm(rRe, rIm) - 1);
        if (ne > maxNormErr) maxNormErr = ne;
      }
      const exactFid = stateFidelity(rRe, rIm, state.refShor.re, state.refShor.im);
      for (let t = T - 1; t >= 0; t--) {
        applyMargolusTick(rRe, rIm, n, columns[t], true);
      }
      const initRe = new Float64Array(dim); initRe[1] = 1;
      const rewindFid = stateFidelity(rRe, rIm, initRe, new Float64Array(dim));
      const dt = (performance.now() - t0).toFixed(1);

      const el = document.getElementById('verify-output');
      el.classList.remove('hidden');
      el.textContent = `✓ Verified ${T} ticks (${dt} ms): Exact Shor Fid = ${exactFid.toFixed(9)} · (τ†)^T τ^T Rewind = ${rewindFid.toFixed(9)} · max|‖Ψ‖²−1| = ${maxNormErr.toExponential(1)}`;
    }

    // =========================================================================
    // 6. THEME PALETTE ENGINE (5 Standardized Themes + Live Canvas Sync)
    // =========================================================================
    const THEMES = ['system', 'scientific', 'vertigo', 'phosphor', 'kintsugi'];
    let currentTheme = 'system';

    function getThemePalette() {
      const shell = document.getElementById('app-shell');
      const cs = getComputedStyle(shell);
      const bg = cs.getPropertyValue('--content').trim() || '#0d1320';
      const card = cs.getPropertyValue('--card').trim() || '#111827';
      const border = cs.getPropertyValue('--border').trim() || '#263348';
      const cardBorder = cs.getPropertyValue('--card-border').trim() || '#1e293b';
      const fg = cs.getPropertyValue('--foreground').trim() || '#f1f5f9';
      const muted = cs.getPropertyValue('--muted-foreground').trim() || '#94a3b8';
      const primary = cs.getPropertyValue('--primary').trim() || '#38bdf8';
      const accent = cs.getPropertyValue('--accent').trim() || '#a78bfa';

      // Detect light vs dark cleanly
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isLight = currentTheme === 'scientific' || currentTheme === 'vertigo' || currentTheme === 'kintsugi' ||
        (currentTheme === 'system' && !prefersDark);

      // Harmonized stage & opcode palette per theme
      if (currentTheme === 'scientific') {
        return {
          isLight: true, bg, card, border, cardBorder, fg, muted, primary, accent,
          stage1: '#0c4a6e', stage2: '#c2410c', stage3: '#6d28d9',
          dataGlow: '#0284c7', swap: '#475569', cnot: '#c2410c', cv: '#b45309', cp: '#6d28d9', h: '#0c4a6e',
          gridLine: 'rgba(20, 25, 35, 0.09)', plaqStroke: 'rgba(12, 74, 110, 0.28)',
          plaqActive: 'rgba(194, 65, 12, 0.16)', plaqActiveStroke: '#c2410c',
          spentAlpha: 0.28, orbBg: '#ffffff', chordA: '#0c4a6e', chordB: '#c2410c',
        };
      }
      if (currentTheme === 'vertigo') {
        return {
          isLight: true, bg, card, border, cardBorder, fg, muted, primary, accent,
          stage1: '#0055ff', stage2: '#ff3d00', stage3: '#7c3aed',
          dataGlow: '#0055ff', swap: '#334155', cnot: '#ff3d00', cv: '#ea580c', cp: '#7c3aed', h: '#0055ff',
          gridLine: 'rgba(0, 85, 255, 0.09)', plaqStroke: 'rgba(0, 85, 255, 0.28)',
          plaqActive: 'rgba(255, 61, 0, 0.13)', plaqActiveStroke: '#ff3d00',
          spentAlpha: 0.28, orbBg: '#ffffff', chordA: '#0055ff', chordB: '#ff3d00',
        };
      }
      if (currentTheme === 'phosphor') {
        return {
          isLight: false, bg, card, border, cardBorder, fg, muted, primary, accent,
          stage1: '#22e58b', stage2: '#ffb830', stage3: '#38f9d7',
          dataGlow: '#22e58b', swap: '#4d9f78', cnot: '#ffb830', cv: '#ff8a00', cp: '#38f9d7', h: '#22e58b',
          gridLine: 'rgba(34, 229, 139, 0.10)', plaqStroke: 'rgba(34, 229, 139, 0.30)',
          plaqActive: 'rgba(255, 184, 48, 0.18)', plaqActiveStroke: '#ffb830',
          spentAlpha: 0.26, orbBg: '#04120b', chordA: '#22e58b', chordB: '#ffb830',
        };
      }
      if (currentTheme === 'kintsugi') {
        return {
          isLight: true, bg, card, border, cardBorder, fg, muted, primary, accent,
          stage1: '#1e4e5f', stage2: '#b42318', stage3: '#b8860b',
          dataGlow: '#b8860b', swap: '#6b5f53', cnot: '#b42318', cv: '#a16207', cp: '#1e4e5f', h: '#b8860b',
          gridLine: 'rgba(29, 25, 22, 0.09)', plaqStroke: 'rgba(184, 134, 11, 0.35)',
          plaqActive: 'rgba(180, 35, 24, 0.14)', plaqActiveStroke: '#b42318',
          spentAlpha: 0.28, orbBg: '#faf5ec', chordA: '#b8860b', chordB: '#b42318',
        };
      }
      // System (dark or light host)
      return isLight ? {
        isLight: true, bg, card, border, cardBorder, fg, muted, primary, accent,
        stage1: '#0284c7', stage2: '#ea580c', stage3: '#7c3aed',
        dataGlow: '#0284c7', swap: '#475569', cnot: '#ea580c', cv: '#d97706', cp: '#7c3aed', h: '#0284c7',
        gridLine: 'rgba(15, 23, 42, 0.08)', plaqStroke: 'rgba(2, 132, 199, 0.28)',
        plaqActive: 'rgba(234, 88, 12, 0.14)', plaqActiveStroke: '#ea580c',
        spentAlpha: 0.28, orbBg: '#ffffff', chordA: '#0284c7', chordB: '#7c3aed',
      } : {
        isLight: false, bg, card, border, cardBorder, fg, muted, primary, accent,
        stage1: '#38bdf8', stage2: '#fb923c', stage3: '#a78bfa',
        dataGlow: '#38bdf8', swap: '#64748b', cnot: '#fb923c', cv: '#fbbf24', cp: '#a78bfa', h: '#38bdf8',
        gridLine: 'rgba(148, 163, 184, 0.10)', plaqStroke: 'rgba(56, 189, 248, 0.28)',
        plaqActive: 'rgba(251, 146, 60, 0.18)', plaqActiveStroke: '#fb923c',
        spentAlpha: 0.27, orbBg: '#090f1d', chordA: '#38bdf8', chordB: '#a78bfa',
      };
    }

    function setTheme(theme) {
      if (!THEMES.includes(theme)) theme = 'system';
      currentTheme = theme;
      document.getElementById('app-shell')/* data-theme owned by SPA */.getAttribute("data-theme");
      try { /* theme managed by SPA core/theme.js */ } catch (_) {}
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === theme;
        btn.style.backgroundColor = active ? 'var(--card)' : 'transparent';
        btn.style.color = active ? 'var(--foreground)' : 'var(--muted-foreground)';
        btn.style.borderColor = active ? 'var(--border)' : 'transparent';
      });
      draw();
    }

    // =========================================================================
    // 7. CANVAS RENDERING (3 SYNCHRONIZED HERO VIEWS)
    // =========================================================================
    const canvas = document.getElementById('qca-canvas');
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.round(rect.width * dpr));
      const h = Math.max(300, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { W: rect.width, H: rect.height, dpr };
    }

    function opColor(op, pal) {
      if (!op || op === 'PAIR_BOT') return pal.muted;
      if (op === 'H' || op === 'X') return pal.h;
      if (op === 'SW') return pal.swap;
      if (op.startsWith('CX')) return pal.cnot;
      if (op.startsWith('CV')) return pal.cv;
      if (op.startsWith('CP')) return pal.cp;
      return pal.primary;
    }

    function stageColor(stage, pal) {
      if (stage === 1) return pal.stage1;
      if (stage === 2) return pal.stage2;
      return pal.stage3;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    // -------------------------------------------------------------------------
    // VIEW 1: 2D RAUSSENDORF MARGOLUS LATTICE (Counter-Propagating Streams!)
    // -------------------------------------------------------------------------
    function drawLatticeView(W, H, pal) {
      const { prog, tick, subTick, obs, mi, marginals } = state;
      const { n, nc, T, columns, wireHistory } = prog;

      // Vertical zones:
      //  Top header legend (30px)
      //  Main 2D Margolus Grid (~66% height)
      //  Bottom split: Left = Full-Lattice Mini-Map Scrubber, Right = Live QFT Spectrum Mini-Bars
      const padX = 18;
      const topY = 34;
      const bottomBandH = 112;
      const gridH = H - topY - bottomBandH - 18;
      const gridW = W - padX * 2;
      const gridX = padX;
      const gridY = topY;

      state.hitZones.grid = { x: gridX, y: gridY, w: gridW, h: gridH };

      // Lattice coordinate geometry:
      // Data column is at lattice xD(t) = t + subTick (moving RIGHT +1/tick!)
      // Program column k is at lattice xP(k, t) = 1 + 2*k - (t + subTick) (moving LEFT -1/tick!)
      // At integer tick t, data col xD = t collides with program col k = t at xP = t + 1!
      const tFloat = Math.min(T, tick + subTick);
      const xData = tFloat;

      const rowH = Math.min(44, Math.floor(gridH / n));
      const actualGridH = rowH * n;
      const gy0 = gridY + Math.floor((gridH - actualGridH) / 2);

      // Visible columns window centered slightly left of center so incoming program wave has runway
      const cellW = Math.max(26, Math.min(40, Math.floor(rowH * 0.92)));
      const labelW = 54; // Left wire-id margin
      const viewX = gridX + labelW;
      const viewW = gridW - labelW;
      const visCols = Math.floor(viewW / cellW);
      const dataScreenSlot = Math.floor(visCols * 0.34);
      const camLeft = xData - dataScreenSlot; // lattice x at left edge of viewport

      const latToX = (lx) => viewX + (lx - camLeft) * cellW;

      // Top stream direction captions
      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.dataGlow;
      ctx.fillText('DATA COLUMN →  |Ψ(t)⟩', gridX, 17);

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.muted;
      const parityText = (tick & 1) === 0 ? '2×2 MARGOLUS EVEN PHASE' : '2×2 MARGOLUS ODD PHASE (+1,+1 SHIFT)';
      ctx.fillText(parityText, W * 0.5, 17);

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.stage2;
      ctx.fillText('← CLASSICAL SHOR PROGRAM WAVE', W - padX, 17);

      // Draw left row labels (physical row + current logical qubit sitting in data column)
      const curWires = wireHistory[tick];
      for (let y = 0; y < n; y++) {
        const cy = gy0 + y * rowH + rowH * 0.5;
        const lw = curWires[y];
        const isCount = lw < nc;
        ctx.textAlign = 'right';
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = isCount ? pal.stage1 : pal.stage2;
        ctx.fillText(wireName(lw, nc), viewX - 10, cy - 5);
        ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = pal.muted;
        ctx.fillText(`y=${y}`, viewX - 10, cy + 7);
      }

      // Clip lattice viewport
      ctx.save();
      roundRectPath(ctx, viewX, gy0 - 4, viewW, actualGridH + 8, 10);
      ctx.clip();

      // Subtle row track backgrounds
      for (let y = 0; y < n; y++) {
        const ry = gy0 + y * rowH;
        if (y % 2 === 1) {
          ctx.fillStyle = pal.isLight ? 'rgba(0,0,0,0.018)' : 'rgba(255,255,255,0.016)';
          ctx.fillRect(viewX, ry, viewW, rowH);
        }
        ctx.strokeStyle = pal.gridLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(viewX, ry);
        ctx.lineTo(viewX + viewW, ry);
        ctx.stroke();
      }
      // Subtle register boundary separator between row nc-1 and nc
      const sepY = gy0 + nc * rowH;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(viewX, sepY);
      ctx.lineTo(viewX + viewW, sepY);
      ctx.stroke();
      ctx.restore();

      // Vertical lattice gridlines (fixed in lab frame so you literally SEE both streams moving!)
      const minLatX = Math.floor(camLeft) - 2;
      const maxLatX = Math.ceil(camLeft + visCols) + 2;
      ctx.strokeStyle = pal.gridLine;
      ctx.lineWidth = 1;
      for (let lx = minLatX; lx <= maxLatX; lx++) {
        const sx = latToX(lx);
        ctx.beginPath();
        ctx.moveTo(sx, gy0);
        ctx.lineTo(sx, gy0 + actualGridH);
        ctx.stroke();
      }

      // Draw checkerboard 2x2 Margolus plaquette frames across visible lattice!
      // At tick t, plaquettes are anchored at lx ≡ tick (mod 2), ly ≡ tick (mod 2)
      const pMod = tick & 1;
      for (let lx = minLatX - 1; lx <= maxLatX; lx++) {
        if (((lx & 1) + 2) % 2 !== pMod) continue;
        const sx = latToX(lx);
        const isCollisionCol = (lx === tick && tick < T);
        for (let ly = pMod; ly < n - 1; ly += 2) {
          const sy = gy0 + ly * rowH;
          const colObj = isCollisionCol ? columns[tick] : null;
          const hasActiveOp = colObj && (
            colObj.pairOps[ly] !== null || colObj.singleOps[ly] !== null || colObj.singleOps[ly + 1] !== null
          );

          roundRectPath(ctx, sx + 2, sy + 2, cellW * 2 - 4, rowH * 2 - 4, 8);
          if (isCollisionCol && hasActiveOp) {
            ctx.fillStyle = pal.plaqActive;
            ctx.fill();
            ctx.strokeStyle = pal.plaqActiveStroke;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          } else if (isCollisionCol) {
            ctx.strokeStyle = pal.plaqStroke;
            ctx.lineWidth = 1.25;
            ctx.stroke();
          } else {
            ctx.save();
            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = pal.isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
          }
        }
        // Boundary half-plaquettes on odd ticks (row 0 and row n-1)
        if (pMod === 1 && isCollisionCol) {
          const colObj = columns[tick];
          for (const by of [0, n - 1]) {
            const sy = gy0 + by * rowH;
            const hasOp = colObj && colObj.singleOps[by] !== null;
            roundRectPath(ctx, sx + 2, sy + 2, cellW * 2 - 4, rowH - 4, 6);
            if (hasOp) {
              ctx.fillStyle = pal.plaqActive;
              ctx.fill();
              ctx.strokeStyle = pal.plaqActiveStroke;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            } else {
              ctx.strokeStyle = pal.plaqStroke;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }
      }

      // Draw LEFT-MOVING Classical Program Columns k = 0 .. T-1
      for (let k = 0; k < T; k++) {
        const lx = 1 + 2 * k - tFloat;
        if (lx < camLeft - 2 || lx > camLeft + visCols + 2) continue;
        const sx = latToX(lx);
        const col = columns[k];
        const isSpent = k < tick;
        const isColliding = (k === tick && tick < T);

        ctx.save();
        if (isSpent) ctx.globalAlpha = pal.spentAlpha;

        // Subtle column stage tint strip at top
        const sc = stageColor(col.stage, pal);
        ctx.fillStyle = sc;
        ctx.fillRect(sx + 4, gy0 - 3, cellW - 8, 2.5);

        for (let y = 0; y < n; y++) {
          const sop = col.singleOps[y];
          const pop = col.pairOps[y];
          const sy = gy0 + y * rowH;

          if (sop) {
            const colr = opColor(sop, pal);
            roundRectPath(ctx, sx + 4, sy + 5, cellW - 8, rowH - 10, 6);
            ctx.fillStyle = isColliding ? colr : (pal.isLight ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.85)');
            ctx.fill();
            ctx.strokeStyle = colr;
            ctx.lineWidth = isColliding ? 1.8 : 1.25;
            ctx.stroke();

            ctx.fillStyle = isColliding ? '#ffffff' : colr;
            ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(OP_META[sop].short, sx + cellW * 0.5, sy + rowH * 0.5 + 0.5);
          } else if (pop && pop !== 'PAIR_BOT') {
            const colr = opColor(pop, pal);
            const bh = rowH * 2 - 10;
            roundRectPath(ctx, sx + 4, sy + 5, cellW - 8, bh, 7);
            ctx.fillStyle = isColliding ? colr : (pal.isLight ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.88)');
            ctx.fill();
            ctx.strokeStyle = colr;
            ctx.lineWidth = isColliding ? 1.9 : 1.3;
            ctx.stroke();

            // Vertical connector dot markers for top/bot
            ctx.fillStyle = isColliding ? 'rgba(255,255,255,0.85)' : colr;
            ctx.beginPath();
            ctx.arc(sx + cellW * 0.5, sy + 13, 2.3, 0, Math.PI * 2);
            ctx.arc(sx + cellW * 0.5, sy + bh - 3, 2.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isColliding ? '#ffffff' : colr;
            ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(OP_META[pop].short, sx + cellW * 0.5, sy + rowH);
          } else if (pop !== 'PAIR_BOT') {
            // Identity / idle program cell dot
            ctx.fillStyle = pal.isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)';
            ctx.beginPath();
            ctx.arc(sx + cellW * 0.5, sy + rowH * 0.5, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Draw RIGHT-MOVING Quantum Data Column |Ψ(t)⟩ at xData
      const dataX = latToX(xData);
      const dataCX = dataX + cellW * 0.5;

      // Soft vertical luminous ribbon behind the quantum data column
      const grad = ctx.createLinearGradient(dataX - 8, 0, dataX + cellW + 8, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, pal.isLight ? 'rgba(2,132,199,0.12)' : 'rgba(56,189,248,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(dataX - 8, gy0, cellW + 16, actualGridH);

      // Pairwise Entanglement Arcs hugging the left side of the data column!
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const mval = mi[i * n + j];
          if (mval < 0.04) continue;
          const y1 = gy0 + i * rowH + rowH * 0.5;
          const y2 = gy0 + j * rowH + rowH * 0.5;
          const span = Math.abs(y2 - y1);
          const ctrlX = dataCX - 16 - Math.min(90, span * 0.42);
          ctx.beginPath();
          ctx.moveTo(dataCX - 6, y1);
          ctx.quadraticCurveTo(ctrlX, (y1 + y2) * 0.5, dataCX - 6, y2);
          ctx.strokeStyle = (i < nc && j >= nc) ? pal.chordB : pal.chordA;
          ctx.globalAlpha = Math.min(0.85, 0.15 + mval * 0.45);
          ctx.lineWidth = 1 + Math.min(2.6, mval * 1.4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Quantum Data Qubit Bloch-Purity Orbs inside the data column
      for (let y = 0; y < n; y++) {
        const cy = gy0 + y * rowH + rowH * 0.5;
        const rBloch = obs.purity[y];
        const entQ = obs.ent[y]; // [0, 1]
        const bz = obs.bz[y];    // [-1, 1]
        const bx = obs.bx[y];
        const orbR = Math.min(13.5, rowH * 0.34);

        // Entanglement halo
        if (entQ > 0.04) {
          ctx.beginPath();
          ctx.arc(dataCX, cy, orbR + 4 + entQ * 4.5, 0, Math.PI * 2);
          ctx.fillStyle = pal.dataGlow;
          ctx.globalAlpha = 0.08 + entQ * 0.22;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Orb body with subtle glass/bubble Fresnel depth
        ctx.beginPath();
        ctx.arc(dataCX, cy, orbR, 0, Math.PI * 2);
        ctx.fillStyle = pal.orbBg;
        ctx.fill();
        if (typeof ctx.createConicGradient === 'function') {
          const cg = ctx.createConicGradient(tick * 0.18 + y * 0.85, dataCX, cy);
          cg.addColorStop(0.0, 'rgba(92,240,255,0.34)');
          cg.addColorStop(0.35, 'rgba(255,216,120,0.28)');
          cg.addColorStop(0.7, 'rgba(248,145,228,0.28)');
          cg.addColorStop(1.0, 'rgba(92,240,255,0.34)');
          ctx.strokeStyle = cg;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(dataCX, cy, orbR - 1.1, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(dataCX, cy, orbR, 0, Math.PI * 2);
        ctx.strokeStyle = curWires[y] < nc ? pal.stage1 : pal.stage2;
        ctx.lineWidth = 1.65;
        ctx.stroke();

        // Inner Bloch vector needle (up = |0⟩, down = |1⟩, right = |+⟩)
        const vx = bx * (orbR - 3.2);
        const vy = -bz * (orbR - 3.2);
        const vLen = Math.hypot(vx, vy);
        if (vLen > 1.2) {
          ctx.strokeStyle = curWires[y] < nc ? pal.stage1 : pal.stage2;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(dataCX, cy);
          ctx.lineTo(dataCX + vx, cy + vy);
          ctx.stroke();
          ctx.fillStyle = curWires[y] < nc ? pal.stage1 : pal.stage2;
          ctx.beginPath();
          ctx.arc(dataCX + vx, cy + vy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Maximally mixed / entangled center core
          ctx.fillStyle = pal.stage2;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(dataCX, cy, 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Crisp micro-specular catchlight
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.ellipse(dataCX - orbR * 0.36, cy - orbR * 0.36, orbR * 0.17, orbR * 0.08, -0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle "Data Emerged!" badge when tick === T
      if (tick === T) {
        const badgeW = 148, badgeH = 24;
        const bx0 = Math.min(viewX + viewW - badgeW - 8, dataCX + cellW * 0.75);
        roundRectPath(ctx, bx0, gy0 + actualGridH * 0.5 - badgeH * 0.5, badgeW, badgeH, 999);
        ctx.fillStyle = pal.stage1;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('READOUT READY · t=T', bx0 + badgeW * 0.5, gy0 + actualGridH * 0.5 + 0.5);
      }

      ctx.restore(); // end grid clip

      // Subtle viewport frame
      roundRectPath(ctx, viewX, gy0 - 4, viewW, actualGridH + 8, 10);
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      // -----------------------------------------------------------------------
      // BOTTOM BAND: Left = Full-Lattice Scrubber Mini-Map, Right = Live QFT Bars
      // -----------------------------------------------------------------------
      const bandY = H - bottomBandH - 6;
      const gap = 14;
      const mapW = Math.floor((W - padX * 2 - gap) * 0.54);
      const specW = W - padX * 2 - gap - mapW;
      const mapX = padX;
      const specX = mapX + mapW + gap;

      // 1) Full-Lattice Counter-Propagation Mini-Map (Interactive Scrubber!)
      state.hitZones.minimap = { x: mapX, y: bandY, w: mapW, h: bottomBandH };
      roundRectPath(ctx, mapX, bandY, mapW, bottomBandH, 10);
      ctx.fillStyle = pal.card;
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('FULL 2D LATTICE MINI-MAP (CLICK/DRAG TO SCRUB)', mapX + 10, bandY + 8);

      const innerX = mapX + 12, innerY = bandY + 26, innerW = mapW - 24, innerH = bottomBandH - 42;
      // Full lattice spans lx in [-T, 2T] -> normalize x from -T to 2T? Better:
      // Show tick coordinate directly so clicking maps cleanly to t in [0, T],
      // AND draw the data column moving left->right at x = t/T and program wave moving right->left!
      // Exact lab frame spans [0, 2T]: at t=0, data=0, prog=[1..2T-1]; at t=T, data=T, prog=[-T+1..T-1].
      // Map lab range [-T, 2T] into innerW:
      const mapLat = (lx) => innerX + ((lx + T * 0.65) / (T * 2.65)) * innerW;

      // Draw all program columns as crisp tiny vertical bars
      for (let k = 0; k < T; k++) {
        const lx = 1 + 2 * k - tFloat;
        const px = mapLat(lx);
        if (px < innerX || px > innerX + innerW) continue;
        const col = columns[k];
        ctx.fillStyle = stageColor(col.stage, pal);
        ctx.globalAlpha = k < tick ? 0.22 : 0.85;
        ctx.fillRect(px - 0.8, innerY + 4, Math.max(1.4, innerW / (T * 2.2)), innerH - 8);
      }
      ctx.globalAlpha = 1;

      // Draw moving quantum data column needle
      const dxMini = mapLat(xData);
      ctx.fillStyle = pal.dataGlow;
      ctx.fillRect(dxMini - 2, innerY, 4, innerH);
      ctx.beginPath();
      ctx.arc(dxMini, innerY, 3.5, 0, Math.PI * 2);
      ctx.arc(dxMini, innerY + innerH, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Stage legend at bottom of mini-map
      ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = pal.stage1; ctx.fillText('■ H', innerX, bandY + bottomBandH - 4);
      ctx.fillStyle = pal.stage2; ctx.fillText('■ C-U(a^x)', innerX + 34, bandY + bottomBandH - 4);
      ctx.fillStyle = pal.stage3; ctx.fillText('■ QFT†', innerX + 106, bandY + bottomBandH - 4);
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'right';
      ctx.fillText(`t = ${tick} / ${T}`, innerX + innerW, bandY + bottomBandH - 4);

      // 2) Live Counting Register QFT† Spectrum Mini-Panel
      roundRectPath(ctx, specX, bandY, specW, bottomBandH, 10);
      ctx.fillStyle = pal.card;
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      const Q = 1 << nc;
      const trueR = BASE_OPTIONS.find(b => b.a === state.a).r;
      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`COUNTING REGISTER P(y) · Q = ${Q}`, specX + 10, bandY + 8);

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.stage1;
      ctx.fillText(`Peaks @ k·${Q}/${trueR}`, specX + specW - 10, bandY + 8);

      const sx0 = specX + 10, sy0 = bandY + 26, sw = specW - 20, sh = bottomBandH - 42;
      const barW = sw / Q;
      const maxP = Math.max(0.32, ...marginals.countP);
      for (let y = 0; y < Q; y++) {
        const p = marginals.countP[y];
        const bh = (p / maxP) * sh;
        const isExpectedPeak = (y * trueR) % Q === 0;
        const bx = sx0 + y * barW;
        if (isExpectedPeak) {
          ctx.fillStyle = pal.isLight ? 'rgba(2,132,199,0.08)' : 'rgba(56,189,248,0.10)';
          ctx.fillRect(bx, sy0, Math.max(1, barW - 1), sh);
        }
        ctx.fillStyle = isExpectedPeak ? pal.stage1 : pal.stage2;
        ctx.globalAlpha = isExpectedPeak ? 0.92 : 0.6;
        ctx.fillRect(bx + 0.5, sy0 + sh - bh, Math.max(1.2, barW - 1.5), bh);
      }
      ctx.globalAlpha = 1;

      // X-axis peak tick labels
      ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const stepLbl = Q <= 16 ? 4 : 16;
      for (let y = 0; y < Q; y += stepLbl) {
        ctx.fillText(String(y), sx0 + (y + 0.5) * barW, bandY + bottomBandH - 3);
      }
    }

    // -------------------------------------------------------------------------
    // VIEW 2: BRAIDED SPACETIME WORLDSHEET (Full T x n Logical Qubit Worldlines)
    // -------------------------------------------------------------------------
    function drawWorldsheetView(W, H, pal) {
      const { prog, tick, historyEnt, historyBz } = state;
      const { n, nc, T, columns, wireHistory } = prog;

      const padL = 56, padR = 20, padT = 40, padB = 46;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      state.hitZones.worldsheet = { x: padL, y: padT, w: plotW, h: plotH };

      // Header caption
      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('BRAIDED QUBIT WORLDLINES THROUGH 2×2 MARGOLUS SWAP NETWORK (CLICK TO SCRUB TICK t)', padL, 19);

      const cellW = plotW / Math.max(1, T);
      const rowH = plotH / n;

      // Stage background bands
      const bands = [
        { s: 0, e: prog.stage2Start, color: pal.stage1, name: 'H' },
        { s: prog.stage2Start, e: prog.stage3Start, color: pal.stage2, name: `C-U(${state.a}^x mod 15)` },
        { s: prog.stage3Start, e: T, color: pal.stage3, name: 'QFT†' },
      ];
      for (const b of bands) {
        if (b.e <= b.s) continue;
        const x0 = padL + b.s * cellW;
        const bw = (b.e - b.s) * cellW;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = pal.isLight ? 0.05 : 0.07;
        ctx.fillRect(x0, padT, bw, plotH);
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.color;
        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.name, x0 + bw * 0.5, padT - 10);
      }

      // Per-cell entanglement heat tiles
      for (let t = 0; t < T; t++) {
        const x = padL + t * cellW;
        for (let y = 0; y < n; y++) {
          const e = historyEnt[t * n + y]; // [0, 1]
          if (e > 0.02) {
            ctx.fillStyle = y < nc ? pal.stage1 : pal.stage2;
            ctx.globalAlpha = e * (pal.isLight ? 0.24 : 0.30);
            ctx.fillRect(x, padT + y * rowH + 2, cellW + 0.5, rowH - 4);
          }
        }
      }
      ctx.globalAlpha = 1;

      // Draw smooth braided logical qubit worldlines!
      const wireColors = [];
      for (let w = 0; w < n; w++) {
        if (w < nc) {
          wireColors.push(w % 2 === 0 ? pal.stage1 : pal.cp);
        } else {
          wireColors.push(w % 2 === 0 ? pal.stage2 : pal.cv);
        }
      }

      for (let w = 0; w < n; w++) {
        ctx.beginPath();
        ctx.strokeStyle = wireColors[w];
        ctx.lineWidth = w < nc ? 2.1 : 1.7;
        ctx.globalAlpha = 0.85;
        for (let t = 0; t <= T; t++) {
          const row = wireHistory[t].indexOf(w);
          const px = padL + t * cellW;
          const py = padT + (row + 0.5) * rowH;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Overlay crisp dots for non-SWAP quantum gates (H, CX, CV, CP)
      for (let t = 0; t < T; t++) {
        const col = columns[t];
        const px = padL + (t + 0.5) * cellW;
        for (let y = 0; y < n; y++) {
          if (col.singleOps[y]) {
            const py = padT + (y + 0.5) * rowH;
            ctx.fillStyle = pal.h;
            ctx.beginPath();
            ctx.arc(px, py, Math.min(4.2, cellW * 0.45 + 1.5), 0, Math.PI * 2);
            ctx.fill();
          }
          const pop = col.pairOps[y];
          if (pop && pop !== 'PAIR_BOT' && pop !== 'SW') {
            const py1 = padT + (y + 0.5) * rowH;
            const py2 = padT + (y + 1.5) * rowH;
            ctx.strokeStyle = opColor(pop, pal);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px, py1);
            ctx.lineTo(px, py2);
            ctx.stroke();
            ctx.fillStyle = opColor(pop, pal);
            ctx.beginPath();
            ctx.arc(px, py1, 2.8, 0, Math.PI * 2);
            ctx.arc(px, py2, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Left initial qubit labels
      for (let y = 0; y < n; y++) {
        const py = padT + (y + 0.5) * rowH;
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = y < nc ? pal.stage1 : pal.stage2;
        ctx.fillText(wireName(y, nc), padL - 10, py);
      }

      // Live vertical playhead at tick t
      const headX = padL + tick * cellW;
      ctx.strokeStyle = pal.fg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headX, padT - 4);
      ctx.lineTo(headX, padT + plotH + 4);
      ctx.stroke();

      ctx.fillStyle = pal.fg;
      ctx.beginPath();
      ctx.moveTo(headX, padT - 4);
      ctx.lineTo(headX - 5, padT - 11);
      ctx.lineTo(headX + 5, padT - 11);
      ctx.closePath();
      ctx.fill();

      // X-axis tick numbers (avoid overlapping final t=T label)
      ctx.font = '400 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const stepT = T > 90 ? 20 : 10;
      for (let t = 0; t <= T; t += stepT) {
        if (T - t < stepT * 0.45 && t !== T) continue;
        ctx.fillText(`t=${t}`, padL + t * cellW, padT + plotH + 10);
      }
      if (T % stepT !== 0) {
        ctx.textAlign = 'right';
        ctx.fillText(`t=${T}`, padL + plotW, padT + plotH + 10);
      }

      // Border
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, padT, plotW, plotH);
    }

    // -------------------------------------------------------------------------
    // VIEW 3: QFT SPECTRUM, WORK ORBIT & DATA-COLUMN ENTANGLEMENT HARP
    // -------------------------------------------------------------------------
    function drawSpectrumView(W, H, pal) {
      const { prog, tick, obs, mi, marginals } = state;
      const { n, nc, nw } = prog;
      const Q = 1 << nc;
      const trueR = BASE_OPTIONS.find(b => b.a === state.a).r;

      const pad = 18, gap = 16;
      const topH = Math.floor((H - pad * 2 - gap) * 0.50);
      const botH = H - pad * 2 - gap - topH;
      const botY = pad + topH + gap;

      // Top Left: Counting Register QFT† Interference Spectrum (65%)
      // Top Right: Work Register Modular Orbit a^x mod 15 (35%)
      const tlW = Math.floor((W - pad * 2 - gap) * 0.65);
      const trW = W - pad * 2 - gap - tlW;

      // Panel 1: Counting Register QFT Spectrum
      roundRectPath(ctx, pad, pad, tlW, topH, 12);
      ctx.fillStyle = pal.card; ctx.fill();
      ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(`COUNTING REGISTER QFT† SPECTRUM · P(y) (Q = ${Q})`, pad + 14, pad + 12);

      const gx = pad + 16, gy = pad + 38, gw = tlW - 32, gh = topH - 64;
      const maxP = Math.max(0.32, ...marginals.countP);
      const bw = gw / Q;

      // Baseline
      ctx.strokeStyle = pal.gridLine;
      ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      for (let y = 0; y < Q; y++) {
        const p = marginals.countP[y];
        const bh = (p / maxP) * gh;
        const isPeak = (y * trueR) % Q === 0;
        const bx = gx + y * bw;
        if (isPeak) {
          ctx.fillStyle = pal.isLight ? 'rgba(2,132,199,0.08)' : 'rgba(56,189,248,0.10)';
          ctx.fillRect(bx, gy, Math.max(1, bw - 1), gh);
        }
        ctx.fillStyle = isPeak ? pal.stage1 : pal.stage2;
        ctx.globalAlpha = isPeak ? 0.94 : 0.55;
        ctx.fillRect(bx + 1, gy + gh - bh, Math.max(1.5, bw - 2), bh);
        ctx.globalAlpha = 1;

        if (isPeak && p > 0.08) {
          ctx.fillStyle = pal.stage1;
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`${(p * 100).toFixed(0)}%`, bx + bw * 0.5, gy + gh - bh - 3);
        }
      }
      ctx.font = '400 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      const stepY = Q <= 16 ? 2 : 8;
      for (let y = 0; y < Q; y += stepY) {
        ctx.fillText(String(y), gx + (y + 0.5) * bw, gy + gh + 6);
      }

      // Panel 2: Work Register Modular Orbit P(w)
      const trX = pad + tlW + gap;
      roundRectPath(ctx, trX, pad, trW, topH, 12);
      ctx.fillStyle = pal.card; ctx.fill();
      ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(`WORK REGISTER |${state.a}^x mod 15⟩`, trX + 14, pad + 12);

      // Compute exact orbit states for base a
      const orbitSet = new Set();
      for (let k = 0; k < trueR; k++) orbitSet.add(modPow(state.a, k, 15));

      const wx = trX + 14, wy = pad + 38, ww = trW - 28, wh = topH - 64;
      const wbw = ww / 16;
      const maxW = Math.max(0.35, ...marginals.workP);
      for (let w = 0; w < 16; w++) {
        const p = marginals.workP[w];
        const bh = (p / maxW) * wh;
        const inOrbit = orbitSet.has(w);
        const bx = wx + w * wbw;
        ctx.fillStyle = inOrbit ? pal.stage2 : pal.muted;
        ctx.globalAlpha = inOrbit ? 0.92 : 0.35;
        ctx.fillRect(bx + 1, wy + wh - bh, Math.max(2, wbw - 2.5), bh);
        ctx.globalAlpha = 1;
        const nearOrbit = orbitSet.has(w - 1) || orbitSet.has(w + 1);
        if (inOrbit || (w % 4 === 0 && !nearOrbit)) {
          ctx.font = inOrbit ? '600 10px ui-monospace, SFMono-Regular, Menlo, monospace' : '400 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = inOrbit ? pal.stage2 : pal.muted;
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(String(w), bx + wbw * 0.5, wy + wh + 6);
        }
      }

      // Bottom Left: Data-Column Entanglement Harp (55%)
      // Bottom Right: Joint (y, w) Probability Map (45%)
      const blW = Math.floor((W - pad * 2 - gap) * 0.55);
      const brW = W - pad * 2 - gap - blW;

      roundRectPath(ctx, pad, botY, blW, botH, 12);
      ctx.fillStyle = pal.card; ctx.fill();
      ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(`DATA-COLUMN ENTANGLEMENT HARP · MUTUAL INFO I(i:j)`, pad + 14, botY + 12);

      const hx0 = pad + 32, hx1 = pad + blW - 32;
      const hy = botY + botH - 42;
      const hStep = (hx1 - hx0) / (n - 1);
      const curWires = prog.wireHistory[tick];

      // Chords
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const mv = mi[i * n + j];
          if (mv < 0.03) continue;
          const x1 = hx0 + i * hStep, x2 = hx0 + j * hStep;
          const arcH = Math.min(botH - 76, 22 + (j - i) * ((botH - 96) / n));
          ctx.beginPath();
          ctx.moveTo(x1, hy);
          ctx.quadraticCurveTo((x1 + x2) * 0.5, hy - arcH * 1.45, x2, hy);
          ctx.strokeStyle = (curWires[i] < nc && curWires[j] >= nc) ? pal.stage2 : pal.stage1;
          ctx.globalAlpha = Math.min(0.9, 0.16 + mv * 0.45);
          ctx.lineWidth = 1.2 + Math.min(3.2, mv * 1.6);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Baseline & Qubit Orbs
      ctx.strokeStyle = pal.border; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx0 - 12, hy); ctx.lineTo(hx1 + 12, hy); ctx.stroke();

      for (let i = 0; i < n; i++) {
        const cx = hx0 + i * hStep;
        const lw = curWires[i];
        const colr = lw < nc ? pal.stage1 : pal.stage2;
        const eQ = obs.ent[i];

        ctx.beginPath();
        ctx.arc(cx, hy, 12 + eQ * 4, 0, Math.PI * 2);
        ctx.fillStyle = colr; ctx.globalAlpha = 0.08 + eQ * 0.22; ctx.fill();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(cx, hy, 11, 0, Math.PI * 2);
        ctx.fillStyle = pal.orbBg; ctx.fill();
        ctx.strokeStyle = colr; ctx.lineWidth = 1.8; ctx.stroke();

        // Purity dot
        ctx.fillStyle = colr;
        ctx.beginPath();
        ctx.arc(cx, hy - obs.bz[i] * 6.5, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = colr; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        const lbl = (tick === prog.T && i < nc) ? `y${nc - 1 - i}` : wireName(lw, nc);
        ctx.fillText(lbl, cx, hy + 16);
      }

      // Bottom Right: Joint (y, w) Probability Map
      const brX = pad + blW + gap;
      roundRectPath(ctx, brX, botY, brW, botH, 12);
      ctx.fillStyle = pal.card; ctx.fill();
      ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1; ctx.stroke();

      ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(`JOINT STATE |y⟩⊗|w⟩ HEATMAP`, brX + 14, botY + 12);

      const jx = brX + 32, jy = botY + 34, jw = brW - 46, jh = botH - 56;
      const cw = jw / Q, ch = jh / 16;
      const maxJ = Math.max(0.05, ...marginals.jointP);

      for (let y = 0; y < Q; y++) {
        for (let w = 0; w < 16; w++) {
          const p = marginals.jointP[y * 16 + w];
          if (p < 1e-4) continue;
          const inten = Math.pow(p / maxJ, 0.55);
          ctx.fillStyle = pal.stage1;
          ctx.globalAlpha = 0.12 + 0.88 * inten;
          ctx.fillRect(jx + y * cw, jy + (15 - w) * ch, Math.max(2, cw - 0.5), Math.max(2, ch - 0.5));
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.cardBorder;
      ctx.strokeRect(jx, jy, jw, jh);

      ctx.font = '400 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('w=15', jx - 4, jy + ch * 0.5);
      ctx.fillText('w=1', jx - 4, jy + 14.5 * ch);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('y = 0', jx + 8, jy + jh + 5);
      ctx.fillText(`y = ${Q - 1}`, jx + jw - 14, jy + jh + 5);
    }

    function draw() {
      if (!state.prog) return;
      const { W, H, dpr } = resizeCanvas();
      ctx.save();
      ctx.scale(dpr, dpr);
      const pal = getThemePalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      if (state.view === 'lattice') drawLatticeView(W, H, pal);
      else if (state.view === 'worldsheet') drawWorldsheetView(W, H, pal);
      else drawSpectrumView(W, H, pal);

      ctx.restore();
    }

    // =========================================================================
    // 8. UI SYNC & DOM BINDINGS
    // =========================================================================
    function updatePlayButton() {
      document.getElementById('play-icon').innerHTML = state.playing ? '&#9646;&#9646;' : '&#9654;';
      document.getElementById('play-label').textContent = state.playing ? 'Pause' : 'Play';
    }

    function updateStaticUI() {
      const { prog } = state;
      const baseMeta = BASE_OPTIONS.find(b => b.a === state.a);

      // Register width pills
      document.querySelectorAll('.nc-btn').forEach(btn => {
        const active = Number(btn.dataset.nc) === state.nc;
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });

      // Speed pills
      document.querySelectorAll('.spd-btn').forEach(btn => {
        const active = Number(btn.dataset.speed) === state.speed;
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });

      // View pills
      document.querySelectorAll('.view-btn').forEach(btn => {
        const active = btn.dataset.view === state.view;
        btn.setAttribute('data-active', active ? 'true' : 'false');
      });

      document.getElementById('hilbert-badge').textContent = `${prog.n}q · ${(1 << prog.n).toLocaleString()} amp`;
      document.getElementById('stat-order').textContent = `r = ${baseMeta.r}`;

      // Gate census
      const c = prog.counts;
      const totalG = c.H + c.SW + c.CX + c.CV + c.CP;
      document.getElementById('gate-census').innerHTML =
        `<span>Total <strong>${totalG}</strong></span>` +
        `<span>H <strong>${c.H}</strong></span>` +
        `<span>SWAP <strong>${c.SW}</strong></span>` +
        `<span>CNOT <strong>${c.CX}</strong></span>` +
        `<span>CV/CV† <strong>${c.CV}</strong></span>` +
        `<span>C-R<sub>k</sub>† <strong>${c.CP}</strong></span>`;

      updateShotUI();
      updatePlayButton();
    }

    function updateDynamicUI() {
      const { prog, tick } = state;
      const { T, n, columns } = prog;

      document.getElementById('tick-progress').textContent = `Tick ${tick} / ${T}`;
      document.getElementById('tel-norm').textContent = stateNorm(state.re, state.im).toFixed(6);
      document.getElementById('tel-ent').textContent = (Math.abs(state.entCut) < 1e-9 ? 0 : Math.max(0, state.entCut)).toFixed(3);
      document.getElementById('tel-xdata').textContent = String(tick);
      document.getElementById('active-tick-badge').textContent = `t = ${tick}`;

      const fid = stateFidelity(state.re, state.im, state.refShor.re, state.refShor.im);
      document.getElementById('tel-shorfid').textContent = tick === T ? fid.toFixed(7) : `${(fid * 100).toFixed(1)}%`;

      const pText = (tick & 1) === 0 ? 'Even (0,1)(2,3)' : 'Odd (1,2)(3,4)';
      document.getElementById('parity-badge').textContent = pText;

      const stagePill = document.getElementById('stage-pill');
      const tickLabel = document.getElementById('tick-label');
      const plaqBox = document.getElementById('active-plaquettes');

      if (tick >= T) {
        stagePill.textContent = 'Complete';
        tickLabel.textContent = `Data column emerged at x = ${T} · QFT† finished · ready for Born-rule measurement`;
        plaqBox.innerHTML = `<span class="px-2.5 py-1 rounded-md bg-[var(--secondary)] text-[var(--foreground)]">All ${T} program columns passed through data column — click Sample Shot</span>`;
      } else {
        const col = columns[tick];
        const cleanDesc = String(col.stageLabel || '').replace(/^Stage\s+\d+\s*[·\-—:]\s*/i, '');
        stagePill.textContent = `Stage ${col.stage}`;
        tickLabel.textContent = `${cleanDesc} · x=${tick} ⇄ col ${tick}`;

        const chips = [];
        for (let y = 0; y < n; y++) {
          const sop = col.singleOps[y];
          const pop = col.pairOps[y];
          if (sop) {
            chips.push(`<span class="px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--content)] text-[var(--foreground)]">row ${y}: <strong>${OP_META[sop].short}</strong></span>`);
          } else if (pop && pop !== 'PAIR_BOT') {
            chips.push(`<span class="px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--content)] text-[var(--foreground)]">(${y},${y+1}): <strong>${OP_META[pop].short}</strong></span>`);
          }
        }
        plaqBox.innerHTML = chips.length
          ? chips.join('')
          : `<span class="text-[var(--muted-foreground)]">Identity propagation (H-SWAP only)</span>`;
      }

      draw();
    }

    function updateShotUI() {
      const status = document.getElementById('factor-status');
      const eq = document.getElementById('factor-equation');
      const meta = document.getElementById('factor-shot-meta');
      const trace = document.getElementById('factor-trace');

      document.getElementById('stat-shots').textContent = String(state.totalShots);
      document.getElementById('stat-rate').textContent = state.totalShots > 0
        ? `${state.factoredShots}/${state.totalShots} (${Math.round(100 * state.factoredShots / state.totalShots)}%)`
        : '—';

      if (!state.lastShot) {
        status.textContent = state.tick === state.prog.T ? 'Ready to Sample' : 'Evolving…';
        eq.textContent = '15 = ? × ?';
        meta.textContent = state.tick === state.prog.T ? 'QCA finished — click Sample Shot' : `Tick ${state.tick}/${state.prog.T} (let wave pass or click Run to T)`;
        trace.textContent = 'No measurement taken yet. Measuring after tick T collapses the QCA counting qubits onto a QFT† harmonic peak y ≈ k·Q/r.';
        document.getElementById('recent-shots').innerHTML = '<span class="text-[var(--muted-foreground)]">Shot log will appear here.</span>';
        return;
      }

      const s = state.lastShot;
      status.textContent = s.ok ? 'Factored!' : 'Retry Shot';
      eq.textContent = s.ok ? `15 = ${s.p} × ${s.q}` : `y = ${s.y} (no factor)`;
      meta.textContent = `Measured at tick t = ${state.tick}/${state.prog.T}`;
      trace.textContent = s.trace;

      document.getElementById('recent-shots').innerHTML = state.shots.map(sh => {
        const cls = sh.ok
          ? 'border-[var(--primary)] text-[var(--foreground)] bg-[var(--secondary)]'
          : 'border-[var(--card-border)] text-[var(--muted-foreground)] bg-[var(--content)]';
        return `<span class="px-2 py-0.5 rounded-full border ${cls}">y=${sh.y}${sh.ok ? ' → 3×5' : ''}</span>`;
      }).join('');
    }

    // =========================================================================
    // 9. POINTER INTERACTION (Click/Drag Scrubber + Plaquette Hover Inspector)
    // =========================================================================
    function getCanvasCoords(ev) {
      const rect = canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    }

    function handleScrubPointer(pt) {
      const { T } = state.prog;
      if (state.view === 'lattice' && state.hitZones.minimap) {
        const m = state.hitZones.minimap;
        if (pt.x >= m.x && pt.x <= m.x + m.w && pt.y >= m.y && pt.y <= m.y + m.h) {
          // Map click across minimap inner bar directly to tick [0, T]
          const innerX = m.x + 12, innerW = m.w - 24;
          const frac = Math.max(0, Math.min(1, (pt.x - innerX) / innerW));
          state.playing = false;
          updatePlayButton();
          seekToTick(Math.round(frac * T));
          return true;
        }
      }
      if (state.view === 'worldsheet' && state.hitZones.worldsheet) {
        const ws = state.hitZones.worldsheet;
        if (pt.x >= ws.x && pt.x <= ws.x + ws.w && pt.y >= ws.y && pt.y <= ws.y + ws.h) {
          const frac = Math.max(0, Math.min(1, (pt.x - ws.x) / ws.w));
          state.playing = false;
          updatePlayButton();
          seekToTick(Math.round(frac * T));
          return true;
        }
      }
      return false;
    }

    canvas.addEventListener('pointerdown', (ev) => {
      const pt = getCanvasCoords(ev);
      if (handleScrubPointer(pt)) {
        state.draggingScrub = true;
        canvas.setPointerCapture(ev.pointerId);
      }
    });

    canvas.addEventListener('pointermove', (ev) => {
      const pt = getCanvasCoords(ev);
      if (state.draggingScrub) {
        handleScrubPointer(pt);
        return;
      }
      // Hover tooltip for active 2D Margolus Lattice cells
      const pill = document.getElementById('hover-pill');
      if (state.view !== 'lattice' || !state.hitZones.grid) {
        pill.classList.add('hidden');
        return;
      }
      const g = state.hitZones.grid;
      if (pt.x < g.x + 54 || pt.x > g.x + g.w || pt.y < g.y || pt.y > g.y + g.h) {
        pill.classList.add('hidden');
        return;
      }
      const { n, T, columns } = state.prog;
      const rowH = Math.min(44, Math.floor(g.h / n));
      const gy0 = g.y + Math.floor((g.h - rowH * n) / 2);
      const cellW = Math.max(26, Math.min(40, Math.floor(rowH * 0.92)));
      const viewX = g.x + 54;
      const visCols = Math.floor((g.w - 54) / cellW);
      const tFloat = Math.min(T, state.tick + state.subTick);
      const camLeft = tFloat - Math.floor(visCols * 0.34);

      const row = Math.floor((pt.y - gy0) / rowH);
      const lx = Math.floor(camLeft + (pt.x - viewX) / cellW);
      if (row < 0 || row >= n) { pill.classList.add('hidden'); return; }

      // Check if hovering data column
      if (Math.abs(lx - Math.round(tFloat)) === 0) {
        const lw = state.prog.wireHistory[state.tick][row];
        pill.classList.remove('hidden');
        pill.innerHTML = `<strong>DATA → ${wireName(lw, state.prog.nc)}</strong> (row ${row})<br/>⟨Z⟩ = ${state.obs.bz[row].toFixed(3)} · Purity r = ${state.obs.purity[row].toFixed(3)}<br/>Entanglement S = ${state.obs.ent[row].toFixed(3)} bits`;
        return;
      }

      // Check if hovering a program column k: lx = 1 + 2k - tick -> k = (lx + tick - 1) / 2
      const num = lx + Math.round(tFloat) - 1;
      if (num >= 0 && num % 2 === 0) {
        const k = num / 2;
        if (k >= 0 && k < T) {
          const col = columns[k];
          let op = col.singleOps[row] || col.pairOps[row];
          if (op === 'PAIR_BOT' && row > 0) op = col.pairOps[row - 1];
          const status = k < state.tick ? 'spent' : (k === state.tick ? 'COLLIDING NOW' : `arrives in ${k - state.tick} ticks`);
          if (op && OP_META[op]) {
            pill.classList.remove('hidden');
            pill.innerHTML = `<strong>← PROG col ${k}</strong> (${status})<br/>${OP_META[op].name} [${OP_META[op].short}]<br/>${OP_META[op].formula}`;
            return;
          }
        }
      }
      pill.classList.add('hidden');
    });

    canvas.addEventListener('pointerup', () => { state.draggingScrub = false; });
    canvas.addEventListener('pointerleave', () => {
      state.draggingScrub = false;
      document.getElementById('hover-pill').classList.add('hidden');
    });

    // =========================================================================
    // 10. ANIMATION LOOP & CONTROLS
    // =========================================================================
    function animate(ts) {
      if (!state.lastTime) state.lastTime = ts;
      const dt = Math.min(0.05, (ts - state.lastTime) / 1000);
      state.lastTime = ts;

      if (state.playing && state.tick < state.prog.T) {
        state.subTick += dt * state.speed;
        while (state.subTick >= 1 && state.tick < state.prog.T) {
          state.subTick -= 1;
          applyMargolusTick(state.re, state.im, state.prog.n, state.prog.columns[state.tick], false);
          state.tick++;
          refreshObservables();
          updateDynamicUI();
          if (state.tick >= state.prog.T) {
            state.playing = false;
            state.subTick = 0;
            updatePlayButton();
            updateShotUI();
            break;
          }
        }
        draw();
      }
      requestAnimationFrame(animate);
    }

    // Populate Base Selector
    const selBase = document.getElementById('sel-base');
    BASE_OPTIONS.forEach(opt => {
      const el = document.createElement('option');
      el.value = String(opt.a);
      el.textContent = opt.label;
      if (opt.a === state.a) el.selected = true;
      selBase.appendChild(el);
    });
    selBase.addEventListener('change', () => {
      state.a = Number(selBase.value);
      initSimulation(true);
    });

    // Register Width buttons
    document.querySelectorAll('.nc-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextNc = Number(btn.dataset.nc);
        if (nextNc !== state.nc) {
          state.nc = nextNc;
          initSimulation(true);
        }
      });
    });

    // Speed buttons
    document.querySelectorAll('.spd-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.speed = Number(btn.dataset.speed);
        updateStaticUI();
      });
    });

    // View buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        updateStaticUI();
        draw();
      });
    });

    // Theme buttons
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => setTheme(btn.dataset.themeChoice));
    });

    // Playback Dock
    document.getElementById('btn-play').addEventListener('click', () => {
      if (state.tick >= state.prog.T) {
        initSimulation(true);
        return;
      }
      state.playing = !state.playing;
      updatePlayButton();
    });
    document.getElementById('btn-step-fwd').addEventListener('click', () => {
      state.playing = false;
      updatePlayButton();
      stepForward();
    });
    document.getElementById('btn-step-back').addEventListener('click', () => {
      state.playing = false;
      updatePlayButton();
      stepBackward();
    });
    document.getElementById('btn-jump-end').addEventListener('click', () => {
      state.playing = false;
      updatePlayButton();
      seekToTick(state.prog.T);
      updateShotUI();
    });
    document.getElementById('btn-reset').addEventListener('click', () => initSimulation(false));
    document.getElementById('btn-sample').addEventListener('click', () => sampleShots(1));
    document.getElementById('btn-sample100').addEventListener('click', () => sampleShots(100));
    document.getElementById('btn-verify-rewind').addEventListener('click', verifyTauDaggerRewind);

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT')) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        document.getElementById('btn-play').click();
      } else if (ev.code === 'ArrowRight') {
        ev.preventDefault();
        document.getElementById('btn-step-fwd').click();
      } else if (ev.code === 'ArrowLeft') {
        ev.preventDefault();
        document.getElementById('btn-step-back').click();
      } else if (ev.key === 'r' || ev.key === 'R') {
        initSimulation(false);
      } else if (ev.key === 't' || ev.key === 'T') {
        const idx = (THEMES.indexOf(currentTheme) + 1) % THEMES.length;
        setTheme(THEMES[idx]);
      } else if (ev.key === 'm' || ev.key === 'M') {
        const views = ['lattice', 'worldsheet', 'spectrum'];
        state.view = views[(views.indexOf(state.view) + 1) % views.length];
        updateStaticUI();
        draw();
      }
    });

    window.addEventListener('resize', draw);
    window.addEventListener('themechange', draw);

    // Boot!
    let savedTheme = 'system';
    try {
      const s = localStorage.getItem('qca-theme');
      if (s && THEMES.includes(s)) savedTheme = s;
    } catch (_) {}
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (currentTheme === 'system') draw();
      });
    }
    setTheme(savedTheme);
    initSimulation(true);
    requestAnimationFrame(animate);
  

    // Wire SPA global theme sync into this lab instance
    window.addEventListener('themechange', (ev) => { const t = ev?.detail?.theme || document.getElementById('app-shell')?.getAttribute('data-theme') || 'system'; if (typeof setTheme === 'function') setTheme(t); });

    // Sync initial theme from SPA shell immediately on mount
    const __initT = document.getElementById('app-shell')?.getAttribute('data-theme') || 'system';
    window.addEventListener('themechange', () => {});
    host.notifyTheme(__initT);

    // Expose deep-link / ⌘K preset parameter handler
    __applyParams = function (params) {
      if (!params) return;
      
      if (params.nc) {
        const b = document.querySelector('.nc-btn[data-nc="' + params.nc + '"]');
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
