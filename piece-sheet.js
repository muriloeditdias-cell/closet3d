import { h, btn, dialog, confirmDialog, act, toast } from '../ui/dom.js';
import { pieceThumb, photoImg } from '../ui/cards.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { CAT, OCCASIONS, STYLES, PATTERNS } from '../core/constants.js';
import { MODEL, tintable } from '../data/catalog.js';
import { colorName } from '../stylist/colors.js';
import { pieceForm } from './piece-form.js';
import { prefill } from './stylist.js';
import { aiStatus } from '../services/ai.js';

/** Ficha individual da peça. */
export function pieceSheet(id, ctx) {
  const p = store.piece(id); if (!p) return;
  const m = MODEL[p.model], row = (k, v) => v && h('div.kv', {}, h('span', {}, k), h('b', {}, v)), dot = (c) => h('i.dot', { style: { '--c': c } });

  dialog(p.name, (close) => {
    const remove = act(async () => {
      if (!(await confirmDialog('Excluir peça?', `"${p.name}" e suas fotos serão apagadas. Não dá para desfazer.`))) return;
      if (outfit.wears(p.category, p.id)) outfit.off(p.category);
      await store.removePiece(p); close(); toast('Peça excluída');
    });
    const wear = act(async () => {
      if (!ctx.stage) throw new Error('O estúdio 3D ainda está carregando.');
      await outfit.wear(p.category, { src: 'peca', id: p.id }); close(); ctx.go('provador/' + p.category);
    });
    const suggest = btn('Sugerir looks com esta peça', 'looks', () => { prefill(`Quero looks usando a peça "${p.name}"`); close(); ctx.go('looks'); }, '', { hidden: true }); aiStatus().then((s) => { suggest.hidden = !s.ai; });
    return [
      h('div.gallery', {}, p.photos?.length ? p.photos.map((i) => photoImg(i, p.name)) : pieceThumb(p)),
      p.demo && h('p.note', {}, 'Peça de demonstração. Não representa uma roupa sua.'),
      h('div.kvs', {},
        row('Categoria', CAT[p.category].label),
        h('div.kv', {}, h('span', {}, 'Cor'), h('b', {}, dot(p.color), ' ' + colorName(p.color), p.color2 && [' ', dot(p.color2), ' ' + colorName(p.color2)])),
        row('Estampa', PATTERNS[p.pattern]), row('Material aparente', p.material), row('Estilo', p.styles.map((s) => STYLES[s]).join(', ')), row('Ocasiões', p.occasions.map((o) => OCCASIONS[o]).join(', ')),
        row('Características', p.notes), row('Molde 3D', m ? m.name + (tintable(m) ? '' : ' (cores fixas)') : 'Nenhum')),
      suggest,
      h('div.row.end', {}, btn('Excluir', 'lixo', remove, 'danger'), btn('Editar', 'editar', () => { close(); pieceForm(ctx, p); }), m && btn('Vestir', 'check', wear, 'primary')),
    ].filter(Boolean);
  });
}
