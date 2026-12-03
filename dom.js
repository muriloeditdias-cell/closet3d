// Utilitários de interface. Texto da usuária entra sempre como texto, nunca como HTML.
import { icon } from './icons.js';
export { icon };
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [a, b] of Object.entries(v)) e.style.setProperty(a, b);
    else if (k in e && !k.includes('-') && k !== 'list' && k !== 'form') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
export const btn = (label, ico, onclick, cls = '', more = {}) => h('button.btn' + (cls ? '.' + cls.replaceAll(' ', '.') : ''), { type: 'button', onclick, ...more }, ico && icon(ico), label && h('span', {}, label));
export const iconBtn = (label, ico, onclick, cls = '', more = {}) => h('button.ib' + (cls ? '.' + cls.replaceAll(' ', '.') : ''), { type: 'button', title: label, 'aria-label': label, onclick, ...more }, icon(ico));

export function toast(text, kind = '') {
  const t = h('div.toast.glass' + (kind ? '.' + kind : ''), {}, text); const box = document.getElementById('toasts'); box.append(t);
  if (box.showPopover) { box.popover = 'manual'; if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } // acima dos diálogos abertos
  setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 400); }, 3800);
}
/** Executa uma ação assíncrona e mostra o erro para a usuária. */
export const act = (f) => async (e) => { const b = e?.currentTarget; if (b?.tagName === 'BUTTON') b.disabled = true; try { await f(e); } catch (x) { console.warn(x); toast(x.message || 'Algo deu errado', 'bad'); } finally { if (b) b.disabled = false; } };

export function dialog(title, content, { wide, onclose } = {}) {
  const d = h('dialog.dlg.glass' + (wide ? '.wide' : ''), { 'aria-label': title, onclose: () => { d.remove(); onclose?.(); } }, h('header', {}, h('h2', {}, title), iconBtn('Fechar', 'x', () => d.close())), h('div.dlg-body', {}, typeof content === 'function' ? content(() => d.close()) : content));
  d.addEventListener('mousedown', (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
export const confirmDialog = (title, text, yes = 'Excluir') => new Promise((ok) => {
  let r = false; dialog(title, (close) => [h('p', {}, text), h('div.row.end', {}, btn('Cancelar', null, close), btn(yes, null, () => { r = true; close(); }, 'danger'))], { onclose: () => ok(r) });
});
export const chips = (options, selected, onchange, { multi = true } = {}) => {
  const set = new Set([selected].flat().filter(Boolean)), box = h('div.chips', { role: 'group' });
  for (const [id, label] of Object.entries(options)) box.append(h('button.chip', { type: 'button', 'aria-pressed': String(set.has(id)), onclick: () => {
    if (multi) set.has(id) ? set.delete(id) : set.add(id); else { set.clear(); set.add(id); }
    [...box.children].forEach((c, i) => c.setAttribute('aria-pressed', String(set.has(Object.keys(options)[i])))); onchange(multi ? [...set] : id);
  } }, label));
  return box;
};
export const field = (label, control, hint) => h('label.field', {}, h('span', {}, label), control, hint && h('small', {}, hint));
export const select = (options, value, onchange) => h('select', { onchange: (e) => onchange?.(e.target.value) }, Object.entries(options).map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
export const empty = (title, text, ...actions) => h('div.empty', {}, icon('cabide'), h('b', {}, title), h('p', {}, text), actions.length ? h('div.row', {}, actions) : null);