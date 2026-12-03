import { h, btn, dialog, confirmDialog, act, empty, toast, icon } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { lookCard, pieceCard } from '../ui/cards.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { CAT, OCCASIONS } from '../core/constants.js';
import { wearSlots } from '../core/look-actions.js';
import { pieceSheet } from './piece-sheet.js';

export function openLook(look, ctx) {
  let l = look;
  const name = h('input', { value: l.name, maxLength: 60, 'aria-label': 'Nome do look', onchange: act(async () => { const v = name.value.trim(); if (v && v !== l.name) { l = { ...l, name: v }; await store.saveLook(l); toast('Nome atualizado'); } }) });
  const row = ([c, ref]) => {
    const label = (ref.src === 'peca' ? store.piece(ref.id)?.name : outfit.resolve(ref)?.name) ?? 'Peça removida do closet';
    return h('li', {}, h('div.li-hit', {}, icon(c), h('span', {}, h('b', {}, label), h('small', {}, CAT[c].label + (ref.src === 'molde' ? ' · molde' : '')))));
  };
  dialog('Look salvo', (close) => [
    h('div.look-view', {}, l.thumb && h('img', { src: l.thumb, alt: '' }), h('div', {}, name, l.occasion && h('p.muted', {}, OCCASIONS[l.occasion]), l.reason && h('p', {}, l.reason), h('ul.list', {}, Object.entries(l.slots).map(row)))),
    h('div.row.end', {},
      btn('Excluir', 'lixo', act(async () => { if (await confirmDialog('Excluir look?', `"${l.name}" sai dos favoritos. As peças continuam no closet.`)) { await store.removeLook(l); close(); toast('Look excluído'); } }), 'danger'),
      btn('Vestir', 'check', act(async () => { await wearSlots(ctx.stage, l.slots); close(); ctx.go('provador'); }), 'primary')),
  ], { wide: true });
}

export default function favorites(root, ctx) {
  const box = panel('left'); box.classList.add('mid'); root.append(docks('full', box));
  function draw() {
    const looks = [...store.looks].sort((a, b) => b.createdAt - a.createdAt), ps = store.pieces.filter((p) => p.favorite);
    box.replaceChildren(h('h1', {}, 'Meus favoritos'), h('h2', {}, 'Looks salvos'),
      looks.length ? h('div.grid.looks', {}, looks.map((l) => lookCard(l, { onopen: () => openLook(l, ctx) }))) : empty('Nenhum look salvo', 'Salve um look no provador ou em Monte meu look.', btn('Ir ao provador', null, () => ctx.go('provador'), 'primary')),
      h('h2', {}, 'Peças favoritas'), ps.length ? h('div.grid', {}, ps.map((p) => pieceCard(p, () => pieceSheet(p.id, ctx)))) : h('p.muted', {}, 'Toque no coração de uma peça para guardá-la aqui.'));
  }
  draw(); store.addEventListener('change', draw);
  return () => store.removeEventListener('change', draw);
}
