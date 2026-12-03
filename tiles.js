// Seletores visuais ligados às preferências (piso, luz e vidro). O palco reage ao evento "pref".
import { h } from './dom.js';
import { store } from '../core/store.js';

const OPTIONS = {
  floor: { acetinado: ['Branco acetinado', '#d9d3e0'], brilhante: ['Branco brilhante com reflexo', 'linear-gradient(160deg,#fff,#cfc8dc)'], cinza: ['Cinza sofisticado', '#77727f'], espelhado: ['Preto espelhado', 'linear-gradient(160deg,#4a3f66,#0d0a14 60%)'] },
  light: { estudio: ['Estúdio', 'linear-gradient(135deg,#3a2358,#ffe9d8)'], dourada: ['Hora dourada', 'linear-gradient(135deg,#6a3350,#ffb05c)'], neon: ['Neon 80s', 'linear-gradient(135deg,#ff4fa3,#3b1466,#35ddf2)'], dia: ['Luz do dia', 'linear-gradient(135deg,#8f84ad,#fff)'] },
  glass: { classico: ['Ciano e rosa', 'linear-gradient(135deg,#6bdbff,#ff9edb)'], rosa: ['Rosa', 'linear-gradient(135deg,#ff9fd0,#ffd0e6)'], ciano: ['Ciano', 'linear-gradient(135deg,#7be8ff,#c9f6ff)'], lilas: ['Lilás', 'linear-gradient(135deg,#b49bff,#dccfff)'] },
};
const build = (key) => () => {
  const box = h('div.tiles', { role: 'group' }), mark = () => [...box.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === store.prefs[key])));
  for (const [k, [label, background]] of Object.entries(OPTIONS[key])) box.append(h('button.tile', { type: 'button', 'data-k': k, onclick: () => { store.setPref(key, k); mark(); } }, h('i', { style: { background } }), h('span', {}, label)));
  mark(); return box;
};
export const tiles = { floor: build('floor'), light: build('light'), glass: build('glass') };
