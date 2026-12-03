import { h, btn, icon, act, empty } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { lookCard, pieceThumb } from '../ui/cards.js';
import { store } from '../core/store.js';
import { OCCASIONS } from '../core/constants.js';
import { recommend } from '../stylist/engine.js';
import { outfit } from '../core/outfit.js';
import { wearSlots } from '../core/look-actions.js';
import { openLook } from './favorites.js';
import { pieceForm } from './piece-form.js';

export default function home(root, ctx) {
  const left = panel('left'), right = panel('right');
  root.append(docks('half', left, right));
  const quick = (ico, t, s, fn) => h('button.quick', { type: 'button', onclick: fn }, icon(ico), h('span', {}, h('b', {}, t), h('small', {}, s)), icon('seta'));

  function draw() {
    const occ = store.prefs.occasion, rec = recommend('', store.pieces, occ), look = rec.looks[0], mine = store.pieces.filter((p) => !p.demo).length;
    left.replaceChildren(
      h('h1.hero', {}, 'O que vamos ', h('em', {}, 'vestir'), ' hoje?'),
      h('p.muted', {}, mine ? `${mine} ${mine > 1 ? 'peças suas' : 'peça sua'} no closet.` : store.pieces.length ? 'O closet está com peças de demonstração. Cadastre as suas quando quiser.' : 'Seu closet está vazio. Comece cadastrando uma peça.'),
      quick('provador', 'Abrir o provador', 'Experimente no boneco 3D', () => ctx.go('provador')),
      quick('mais', 'Cadastrar uma peça', 'Com foto, cor e ocasião', () => pieceForm(ctx)),
      quick('looks', 'Monte meu look', 'Diga para onde você vai', () => ctx.go('looks')),
    );
    const looks = [...store.looks].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
    right.replaceChildren(
      h('h2', {}, `Sugestão para ${OCCASIONS[occ].toLowerCase()}`),
      look
        ? h('div.suggest', {},
          h('div.mini-row', {}, look.ids.slice(0, 5).map((i) => pieceThumb(store.piece(i)))),
          h('b', {}, look.name), h('p.muted', {}, look.colorHarmony.text),
          h('div.row', {}, btn('Vestir', 'check', act(() => wearSlots(ctx.stage, outfit.fromPieces(look.ids))), 'primary'), btn('Ver por quê', null, () => ctx.go('looks/' + occ))))
        : h('p.muted', {}, `Para sugerir um look, falta cadastrar: ${rec.missing.join(' e ')}.`),
      h('h2', {}, 'Últimos looks'),
      looks.length ? h('div.grid.looks', {}, looks.map((l) => lookCard(l, { onopen: () => openLook(l, ctx) }))) : empty('Nenhum look salvo', 'Monte um look no provador e toque em Salvar.', btn('Ir ao provador', null, () => ctx.go('provador'))),
    );
  }
  draw(); store.addEventListener('change', draw);
  return () => store.removeEventListener('change', draw);
}
