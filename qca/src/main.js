// Quantum Cellular Automata & Factoring — Zero-Build ES-Module SPA Orchestrator
import { initThemeController, applyTheme, cycleTheme, onThemeChange, getTheme } from './core/theme.js';
import { parseHash, navigateHash, VALID_LABS } from './core/router.js';
import { SHOWCASE_PRESETS } from './core/presets.js';
import { createLabHost } from './core/labHost.js';

const LAB_META = {
  '1d': {
    title: '1D Exact Many-Body QCA',
    subtitle: 'Soap-bubble Bloch spheres &middot; feathered entanglement harp &middot; spacetime worldsheet &middot; 2<sup>N</sup> Hilbert constellation',
    loader: () => import('./labs/lab1d.js'),
  },
  '2d': {
    title: '2D Wavefield &amp; Plaquette QCA',
    subtitle: 'WebGL2 GPU spinor caustics &middot; bit-packed 2D stabilizer gliders &middot; exact 2<sup>N</sup> soap-bubble plaquettes',
    loader: () => import('./labs/lab2d.js'),
  },
  '3d': {
    title: '3D Volumetric QCA',
    subtitle: 'WebGL2 3D Dirac iso-shells &middot; 3D Margolus quantum gliders &middot; 3D PXP scars &amp; Hilbert 3D helix',
    loader: () => import('./labs/lab3d.js'),
  },
  'shor': {
    title: 'Shor&rsquo;s Algorithm &mdash; Exact 2<sup>N</sup> Quantum Factoring',
    subtitle: 'Unapproximated gate-by-gate circuit (N = 15, 21, 33, 35) &middot; controlled modular exp &middot; QFT&dagger; &middot; continued fractions',
    loader: () => import('./labs/shor.js'),
  },
  'qca-shor': {
    title: 'Raussendorf 2D Margolus QCA &mdash; Native Shor (N = 15)',
    subtitle: 'Single fixed translation-invariant 2&times;2 unitary &tau; &middot; counter-propagating quantum data &amp; Shor program waves',
    loader: () => import('./labs/qcaShor.js'),
  },
};

const mounted = new Map(); // labId -> { host, api, pane }
let activeLab = null;
let paletteOpen = false;
let filteredPresets = SHOWCASE_PRESETS;
let selectedIdx = 0;

const spaApi = {
  isPaletteOpen: () => paletteOpen,
  navigate: (lab, params = {}) => navigateHash(lab, params),
};

// =========================================================================
// 1. LAB MOUNTING, PAUSE-ON-SWITCH & CROSS-LAB BRIDGES
// =========================================================================
function updateCrossBridge(labId) {
  const box = document.getElementById('spa-cross-bridge');
  box.innerHTML = '';
  if (labId === 'shor') {
    const btn = document.createElement('button');
    btn.className = 'qca-icon-btn px-3 text-[11.5px]';
    btn.style.borderColor = 'var(--primary)';
    btn.innerHTML = '<span>Compile N=15 onto 2D QCA</span><span aria-hidden="true">&rarr;</span>';
    btn.title = 'Jump straight into Raussendorf 2D Margolus QCA-Shor with the current base a';
    btn.addEventListener('click', () => {
      const entry = mounted.get('shor');
      const sel = entry?.pane.querySelector('[data-id="sel-base"]');
      const curA = sel ? Number(sel.value) : 7;
      const valid15 = [7, 2, 8, 13, 11, 4].includes(curA) ? curA : 7;
      navigateHash('qca-shor', { a: valid15, nc: 4 });
    });
    box.appendChild(btn);
  } else if (labId === 'qca-shor') {
    const btn = document.createElement('button');
    btn.className = 'qca-icon-btn px-3 text-[11.5px]';
    btn.innerHTML = '<span>Compare Circuit Shor</span><span aria-hidden="true">&rarr;</span>';
    btn.title = 'Open the gate-by-gate Shor circuit simulator for N = 15';
    btn.addEventListener('click', () => {
      const entry = mounted.get('qca-shor');
      const sel = entry?.pane.querySelector('[data-id="sel-base"]');
      const curA = sel ? Number(sel.value) : 7;
      navigateHash('shor', { n: 15, a: curA });
    });
    box.appendChild(btn);
  }
}

function syncNavTabs(labId) {
  document.querySelectorAll('.lab-tab').forEach(btn => {
    const isAct = btn.dataset.lab === labId;
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    btn.setAttribute('data-active', isAct ? 'true' : 'false');
  });
  const meta = LAB_META[labId];
  document.getElementById('spa-lab-title').innerHTML = meta.title;
  document.getElementById('spa-lab-subtitle').innerHTML = meta.subtitle;
  updateCrossBridge(labId);
}

async function activateLab(labId, params = {}) {
  if (!LAB_META[labId]) labId = '1d';

  if (params.theme) applyTheme(params.theme);

  // Pause currently active lab (zero background CPU/GPU drain while keeping live state!)
  if (activeLab && activeLab !== labId && mounted.has(activeLab)) {
    const prev = mounted.get(activeLab);
    prev.host.pause();
    prev.pane.classList.remove('is-active');
  }

  activeLab = labId;
  syncNavTabs(labId);

  const pane = document.getElementById(`lab-pane-${labId}`);
  pane.classList.add('is-active');

  if (!mounted.has(labId)) {
    pane.innerHTML = `<div class="qca-panel p-10 text-center text-xs font-mono text-[var(--muted-foreground)]">Loading ${LAB_META[labId].title}…</div>`;
    const mod = await LAB_META[labId].loader();
    // Bail if user switched tabs while loading
    const host = createLabHost(labId, pane, spaApi);
    const api = mod.mountLab(pane, host) || {};
    mounted.set(labId, { host, api, pane });
    if (activeLab !== labId) {
      host.pause();
      pane.classList.remove('is-active');
      return;
    }
  }

  const entry = mounted.get(labId);
  entry.host.resume();
  entry.host.notifyTheme(getTheme());
  if (params && Object.keys(params).length > 0 && typeof entry.api.applyParams === 'function') {
    entry.api.applyParams(params);
  }
}

// =========================================================================
// 2. ⌘K COMMAND PALETTE
// =========================================================================
const cmdBackdrop = document.getElementById('cmd-backdrop');
const cmdInput = document.getElementById('cmd-input');
const cmdList = document.getElementById('cmd-list');

function renderCmdList() {
  const q = cmdInput.value.trim().toLowerCase();
  filteredPresets = !q ? SHOWCASE_PRESETS : SHOWCASE_PRESETS.filter(p =>
    p.title.toLowerCase().includes(q) ||
    p.subtitle.toLowerCase().includes(q) ||
    p.badge.toLowerCase().includes(q) ||
    p.lab.toLowerCase().includes(q)
  );
  if (selectedIdx >= filteredPresets.length) selectedIdx = Math.max(0, filteredPresets.length - 1);

  if (!filteredPresets.length) {
    cmdList.innerHTML = `<div class="px-3 py-6 text-center text-xs text-[var(--muted-foreground)]">No matching physics presets.</div>`;
    return;
  }

  cmdList.innerHTML = filteredPresets.map((p, idx) => `
    <button type="button" data-pidx="${idx}" class="cmd-item ${idx === selectedIdx ? 'is-selected' : ''}">
      <div class="min-w-0">
        <div class="text-xs font-medium text-[var(--foreground)] truncate">${p.title}</div>
        <div class="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">${p.subtitle}</div>
      </div>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--secondary)] text-[var(--muted-foreground)] shrink-0">${p.badge}</span>
    </button>
  `).join('');

  cmdList.querySelectorAll('.cmd-item').forEach(btn => {
    btn.addEventListener('click', () => launchPreset(filteredPresets[Number(btn.dataset.pidx)]));
  });
}

function openPalette() {
  paletteOpen = true;
  cmdBackdrop.classList.remove('hidden');
  cmdInput.value = '';
  selectedIdx = 0;
  renderCmdList();
  requestAnimationFrame(() => cmdInput.focus());
}

function closePalette() {
  paletteOpen = false;
  cmdBackdrop.classList.add('hidden');
}

function launchPreset(preset) {
  if (!preset) return;
  closePalette();
  navigateHash(preset.lab, preset.params);
  // Also apply immediately if hash didn't change
  activateLab(preset.lab, preset.params);
}

// =========================================================================
// 3. EXHIBITION MODE (F) & PNG SNAPSHOT EXPORT
// =========================================================================
function toggleExhibition(forceState) {
  const shell = document.getElementById('app-shell');
  const next = typeof forceState === 'boolean' ? forceState : !shell.classList.contains('exhibition-mode');
  shell.classList.toggle('exhibition-mode', next);
  document.getElementById('spa-subbar').classList.toggle('hidden', next);
  if (activeLab && mounted.has(activeLab)) {
    window.dispatchEvent(new Event('resize'));
  }
}

function exportActiveSnapshot() {
  const entry = mounted.get(activeLab);
  if (!entry) return;
  // Find the largest visible canvas in the active pane
  const canvases = [...entry.pane.querySelectorAll('canvas')].filter(c => {
    const r = c.getBoundingClientRect();
    return r.width > 40 && r.height > 40 && getComputedStyle(c).display !== 'none';
  });
  if (!canvases.length) return;
  canvases.sort((a, b) => (b.width * b.height) - (a.width * a.height));
  const target = canvases[0];
  try {
    const link = document.createElement('a');
    link.download = `qca-${activeLab}-${Date.now()}.png`;
    link.href = target.toDataURL('image/png');
    link.click();
  } catch (e) {
    console.warn('Snapshot export failed:', e);
  }
}

// =========================================================================
// 4. WIRE GLOBAL CONTROLS & BOOT
// =========================================================================
document.querySelectorAll('.lab-tab').forEach(btn => {
  btn.addEventListener('click', () => navigateHash(btn.dataset.lab));
});

document.getElementById('btn-open-cmd').addEventListener('click', openPalette);
document.getElementById('btn-fullscreen').addEventListener('click', () => toggleExhibition());
document.getElementById('exhibition-exit').addEventListener('click', () => toggleExhibition(false));
document.getElementById('btn-snapshot').addEventListener('click', exportActiveSnapshot);

cmdBackdrop.addEventListener('click', (ev) => {
  if (ev.target === cmdBackdrop) closePalette();
});
cmdInput.addEventListener('input', () => {
  selectedIdx = 0;
  renderCmdList();
});

window.addEventListener('keydown', (ev) => {
  // Cmd+K / Ctrl+K opens Command Palette from anywhere
  if ((ev.metaKey || ev.ctrlKey) && (ev.key === 'k' || ev.key === 'K')) {
    ev.preventDefault();
    if (paletteOpen) closePalette();
    else openPalette();
    return;
  }

  if (paletteOpen) {
    if (ev.key === 'Escape') { ev.preventDefault(); closePalette(); return; }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); selectedIdx = (selectedIdx + 1) % Math.max(1, filteredPresets.length); renderCmdList(); return; }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); selectedIdx = (selectedIdx - 1 + Math.max(1, filteredPresets.length)) % Math.max(1, filteredPresets.length); renderCmdList(); return; }
    if (ev.key === 'Enter') { ev.preventDefault(); launchPreset(filteredPresets[selectedIdx]); return; }
    return;
  }

  const tag = ev.target && ev.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (ev.key === '/') {
    ev.preventDefault();
    openPalette();
  } else if (ev.key === 't' || ev.key === 'T') {
    cycleTheme();
  } else if (ev.key === 'f' || ev.key === 'F') {
    toggleExhibition();
  } else if (ev.key === 'Escape' && document.getElementById('app-shell').classList.contains('exhibition-mode')) {
    toggleExhibition(false);
  } else if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && ['1', '2', '3', '4', '5'].includes(ev.key)) {
    const idx = Number(ev.key) - 1;
    if (VALID_LABS[idx]) navigateHash(VALID_LABS[idx]);
  }
});

onThemeChange((theme) => {
  if (activeLab && mounted.has(activeLab)) {
    mounted.get(activeLab).host.notifyTheme(theme);
  }
});

window.addEventListener('hashchange', () => {
  const { lab, params } = parseHash();
  activateLab(lab, params);
});

// Standalone domain breadcrumb routing (qca.linusmixson.net has no ../ parent directory)
const brandHome = document.getElementById('brand-home-link');
if (brandHome && !window.location.pathname.includes('/qca')) {
  brandHome.href = 'https://github.com/linusmixson/demos';
  brandHome.title = 'linusmixson/demos on GitHub';
}

// Boot!
const initial = parseHash();
initThemeController(initial.params.theme || null);
if (!window.location.hash) {
  history.replaceState(null, '', '#/1d');
}
activateLab(initial.lab, initial.params);
