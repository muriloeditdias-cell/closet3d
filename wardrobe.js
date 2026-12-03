import { h, btn, select, empty, iconBtn } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { pieceCard } from '../ui/cards.js';
import { store } from '../core/store.js';
import { WEARABLE, OCCASIONS, STYLES } from '../core/constants.js';
import { pieceForm } from './piece-form.js';
import { pieceSheet } from './piece-sheet.js';
import { batchForm } from './batch.js';
import { aiStatus } from '../services/ai.js';

const CLEAR = { q: '', cat: '', occ: '', style: '', fav: false }, f = { ...CLEAR };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function wardrobe(root, ctx) {
  const grid = h('div.grid'), count = h('small.muted'), filters = h('div.filters'), box = panel('left'); box.classList.add('big');
  const match = (p) => (!f.cat || p.category === f.cat) && (!f.occ || p.occasions.includes(f.occ)) && (!f.style || p.styles.includes(f.style)) && (!f.fav || p.favorite) && (!f.q || norm([p.name, p.material, p.notes].join(' ')).includes(norm(f.q)));

  function draw() {
    const l = store.pieces.filter(match).sort((a, b) => !!a.demo - !!b.demo || b.createdAt - a.createdAt);
    count.textContent = `${l.length} de ${store.pieces.length} peças`;
    if (l.length) grid.replaceChildren(...l.map((p) => pieceCard(p, () => pieceSheet(p.id, ctx))));
    else if (store.pieces.length) grid.replaceChildren(empty('Nada com esses filtros', 'Tire um filtro para ver mais peças.', btn('Limpar filtros', null, () => { Object.assign(f, CLEAR); bar(); draw(); })));
    else grid.replaceChildren(empty('Seu closet está vazio', 'Cadastre a primeira peça com uma foto.', btn('Cadastrar peça', 'mais', () => pieceForm(ctx), 'primary')));
  }
  function bar() {
    const on = (k) => (v) => { f[k] = v; draw(); };
    const fav = iconBtn('Só favoritas', 'favoritos', () => { f.fav = !f.fav; fav.setAttribute('aria-pressed', String(f.fav)); fav.classList.toggle('on', f.fav); draw(); }, 'heart' + (f.fav ? ' on' : ''), { 'aria-pressed': String(f.fav) });
    filters.replaceChildren(
      h('input', { type: 'search', placeholder: 'Buscar por nome ou material', 'aria-label': 'Buscar', value: f.q, oninput: (e) => on('q')(e.target.value) }),
      select({ '': 'Todas as categorias', ...Object.fromEntries(WEARABLE.map((c) => [c.id, c.label])) }, f.cat, on('cat')),
      select({ '': 'Toda ocasião', ...OCCASIONS }, f.occ, on('occ')), select({ '': 'Todo estilo', ...STYLES }, f.style, on('style')), fav,
    );
    filters.querySelectorAll('select').forEach((s, i) => s.setAttribute('aria-label', ['Categoria', 'Ocasião', 'Estilo'][i]));
  }
  const many = btn('Várias fotos', 'camera', () => batchForm(ctx), '', { hidden: true }); aiStatus().then((s) => { many.hidden = !s.ai; });
  box.append(h('div.head', {}, h('div', {}, h('h1', {}, 'Meu guarda-roupa'), count), h('div.row', {}, many, btn('Cadastrar', 'mais', () => pieceForm(ctx), 'primary'))), filters, grid);
  root.append(docks('full', box)); bar(); draw(); store.addEventListener('change', draw);
  return () => store.removeEventListener('change', draw);
}
