// Painéis: lado a lado no desktop; no celular viram uma folha deslizante com três alturas.
import { h } from './dom.js';
export const isMobile = () => matchMedia('(max-width: 899px)').matches;
const SNAP = { low: 0.2, half: 0.46, full: 0.88 };

export function docks(mode, ...panels) {
  let cur = mode;
  const handle = h('button.handle', { type: 'button', 'aria-label': 'Ajustar altura do painel' }), el = h('section.docks', {}, handle, h('div.docks-in', {}, panels));
  const set = (m) => { cur = m; el.dataset.snap = m; el.style.setProperty('--snap', SNAP[m]); el.style.removeProperty('--drag'); el.dispatchEvent(new CustomEvent('snap', { bubbles: true })); };
  let y0, h0, moved;
  handle.addEventListener('pointerdown', (e) => { y0 = e.clientY; h0 = el.offsetHeight; moved = false; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener('pointermove', (e) => { if (y0 === undefined) return; if (Math.abs(e.clientY - y0) > 5) moved = true; if (moved) { el.classList.add('drag'); el.style.setProperty('--drag', Math.max(90, h0 + y0 - e.clientY) + 'px'); } });
  const end = () => { if (y0 === undefined) return; y0 = undefined; el.classList.remove('drag'); if (moved) { const r = el.offsetHeight / innerHeight; set(Object.keys(SNAP).sort((a, b) => Math.abs(SNAP[a] - r) - Math.abs(SNAP[b] - r))[0]); } };
  handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  handle.addEventListener('click', () => { if (!moved) set({ low: 'half', half: 'full', full: 'low' }[cur]); moved = false; });
  set(mode); el.snap = (m) => set(m); return el;
}
export const panel = (side, ...kids) => h(`div.panel.glass.${side}`, {}, kids);