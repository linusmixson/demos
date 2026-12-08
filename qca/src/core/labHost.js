// Scoped DOM, Pause-on-Switch RAF Gate, and Lifecycle Facade for SPA Lab Modules
// Allows every lab to run cleanly isolated inside rootEl with ZERO global ID collisions
// and ZERO background CPU/GPU drain while inactive, while preserving live state!

export function createLabHost(labId, rootEl, spaApi) {
  let active = false;
  const rafQueue = new Set();
  const themeHandlers = new Set();
  const resizeHandlers = new Set();
  let resumeCallback = null;

  // Rewrite #id tokens inside CSS selectors to [data-id="id"] for scoped queries
  function scopeSelector(sel) {
    if (typeof sel !== 'string') return sel;
    return sel.replace(/#([A-Za-z_][A-Za-z0-9_-]*)/g, '[data-id="$1"]');
  }

  // Scoped document facade passed into each lab module
  const scopedDocument = {
    get documentElement() { return document.documentElement; },
    get body() { return document.body; },
    getElementById(id) {
      if (id === 'app-shell') return document.getElementById('app-shell');
      return rootEl.querySelector(`[data-id="${id}"]`);
    },
    querySelector(sel) {
      return rootEl.querySelector(scopeSelector(sel));
    },
    querySelectorAll(sel) {
      return rootEl.querySelectorAll(scopeSelector(sel));
    },
    createElement(tag) {
      return document.createElement(tag);
    },
    addEventListener(type, fn, opts) {
      document.addEventListener(type, fn, opts);
    },
  };

  // Lifecycle-gated window facade passed into each lab module
  const scopedWindow = {
    get devicePixelRatio() { return window.devicePixelRatio; },
    get innerWidth() { return window.innerWidth; },
    get innerHeight() { return window.innerHeight; },
    getComputedStyle: (...args) => window.getComputedStyle(...args),
    matchMedia: (...args) => window.matchMedia(...args),
    addEventListener(type, fn, opts) {
      if (type === 'keydown') {
        window.addEventListener('keydown', (ev) => {
          if (!active) return;
          if (spaApi.isPaletteOpen()) return;
          // Global SPA keys ('t'/'T' theme, 'f'/'F' fullscreen, '1'-'5' lab switch, Cmd/Ctrl+K palette)
          if (ev.metaKey || ev.ctrlKey) return;
          if (ev.key === 't' || ev.key === 'T' || ev.key === 'f' || ev.key === 'F') return;
          fn(ev);
        }, opts);
      } else if (type === 'themechange') {
        themeHandlers.add(fn);
      } else if (type === 'resize') {
        resizeHandlers.add(fn);
        window.addEventListener('resize', () => {
          if (active) fn();
        }, opts);
      } else {
        window.addEventListener(type, fn, opts);
      }
    },
  };

  // Pause-on-switch requestAnimationFrame gate:
  // When lab is inactive, callbacks park cleanly in rafQueue (0% CPU/GPU usage)
  // and immediately resume when the user switches back!
  function gatedRAF(fn) {
    if (!active) {
      rafQueue.add(fn);
      return 0;
    }
    return window.requestAnimationFrame((ts) => {
      if (!active) {
        rafQueue.add(fn);
        return;
      }
      fn(ts);
    });
  }

  return {
    labId,
    rootEl,
    doc: scopedDocument,
    win: scopedWindow,
    raf: gatedRAF,
    isActive: () => active,
    navigate: (targetLab, params) => spaApi.navigate(targetLab, params),
    setOnResume(fn) { resumeCallback = fn; },
    notifyTheme(theme) {
      if (!active) return;
      for (const fn of themeHandlers) {
        try { fn(new CustomEvent('themechange', { detail: { theme } })); } catch (e) { console.error(e); }
      }
    },
    pause() {
      active = false;
    },
    resume() {
      active = true;
      // Trigger layout resize + theme refresh + restart parked RAF loops
      for (const fn of resizeHandlers) {
        try { fn(); } catch (_) {}
      }
      for (const fn of themeHandlers) {
        try { fn(new CustomEvent('themechange')); } catch (_) {}
      }
      if (resumeCallback) {
        try { resumeCallback(); } catch (_) {}
      }
      if (rafQueue.size > 0) {
        const queued = [...rafQueue];
        rafQueue.clear();
        for (const fn of queued) {
          window.requestAnimationFrame((ts) => {
            if (active) fn(ts);
            else rafQueue.add(fn);
          });
        }
      }
    },
  };
}
