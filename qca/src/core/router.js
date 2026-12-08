// Hash Deep-Link Router: #/1d, #/2d?engine=dirac&rule=hofstadter, #/3d, #/shor?n=35, #/qca-shor?a=7&nc=4
export const VALID_LABS = ['1d', '2d', '3d', 'shor', 'qca-shor'];

export function parseHash(hashStr = window.location.hash) {
  const raw = (hashStr || '').replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const lab = VALID_LABS.includes(pathPart) ? pathPart : '1d';
  const params = {};
  if (queryPart) {
    const sp = new URLSearchParams(queryPart);
    for (const [k, v] of sp.entries()) params[k] = v;
  }
  return { lab, params };
}

export function buildHash(lab, params = {}) {
  const target = VALID_LABS.includes(lab) ? lab : '1d';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  const qs = sp.toString();
  return `#/${target}${qs ? '?' + qs : ''}`;
}

export function navigateHash(lab, params = {}, { replace = false } = {}) {
  const next = buildHash(lab, params);
  if (window.location.hash === next) return;
  if (replace) {
    history.replaceState(null, '', next);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = next;
  }
}
