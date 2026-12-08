// Unified 5-Theme Controller (Zero Layout Shift + Live Canvas Sync)
export const THEME_ORDER = ['system', 'scientific', 'vertigo', 'phosphor', 'kintsugi'];

let currentTheme = 'system';
const listeners = new Set();

export function getTheme() {
  return currentTheme;
}

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyTheme(theme, { persist = true } = {}) {
  if (!THEME_ORDER.includes(theme)) theme = 'system';
  currentTheme = theme;
  const shell = document.getElementById('app-shell');
  if (shell) shell.setAttribute('data-theme', theme);
  if (persist) {
    try { localStorage.setItem('qca-theme', theme); } catch (_) {}
  }
  document.querySelectorAll('.theme-btn').forEach(btn => {
    const active = btn.dataset.themeChoice === theme;
    btn.style.backgroundColor = active ? 'var(--card)' : 'transparent';
    btn.style.color = active ? 'var(--foreground)' : 'var(--muted-foreground)';
    btn.style.borderColor = active ? 'var(--border)' : 'transparent';
    btn.setAttribute('aria-checked', active ? 'true' : 'false');
  });
  for (const fn of listeners) {
    try { fn(theme); } catch (e) { console.error(e); }
  }
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

export function cycleTheme() {
  const next = THEME_ORDER[(THEME_ORDER.indexOf(currentTheme) + 1) % THEME_ORDER.length];
  applyTheme(next);
}

export function initThemeController(initialTheme = null) {
  let start = 'system';
  if (initialTheme && THEME_ORDER.includes(initialTheme)) {
    start = initialTheme;
  } else {
    try {
      const saved = localStorage.getItem('qca-theme');
      if (saved && THEME_ORDER.includes(saved)) start = saved;
    } catch (_) {}
  }
  applyTheme(start, { persist: false });

  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice));
  });

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (currentTheme === 'system') applyTheme('system', { persist: false });
    });
  }
}
