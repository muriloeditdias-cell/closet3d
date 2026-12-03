import { h, icon, iconBtn, act } from './dom.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { MODEL, lookOf } from '../data/catalog.js';

let thumbs; const waiting = [];
export const setThumbs = (t) => { thumbs = t; waiting.splice(0).forEach((f) => f()); };
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.load(); } }), { rootMargin: '120px' });

/** Miniatura 3D do molde, carregada só quando aparece na tela. */
export function thumb3d(look, category) {
  const box = h('span.thumb', {}, icon(category));
  box.load = () => { if (!thumbs) return waiting.push(box.load); thumbs.get(look, category).then((src) => box.replaceChildren(h('img', { src, alt: '', decoding: 'async' }))).catch((e) => console.warn('miniatura', e)); };
  io.observe(box); return box;
}
/** Foto guardada no repositório. */
export function photoImg(id, alt) { const im = h('img', { alt }); store.repo.imageUrl(id).then((u) => { if (u) im.src = u; }).catch((e) => console.warn(e)); return im; }
/** Foto da peça quando existe; senão, a miniatura do molde 3D. */
export function pieceThumb(p) {
  if (p.photos?.length) return h('span.thumb.photo', {}, photoImg(p.photos[0], ''));
  const m = MODEL[p.model]; return m ? thumb3d(lookOf(m, p), p.category) : h('span.thumb', {}, icon(p.category));
}
export const heart = (on, fn) => iconBtn(on ? 'Tirar dos favoritos' : 'Favoritar', 'favoritos', act(async (e) => { e.stopPropagation(); await fn(); }), 'heart' + (on ? ' on' : ''), { 'aria-pressed': String(!!on) });

export const modelCard = (m, look, onclick, on) => h('article.card' + (on ? '.on' : ''), {}, h('button.card-hit', { type: 'button', 'aria-pressed': String(on), onclick }, thumb3d(look, m.category), h('span.card-name', {}, m.name)));
export function pieceCard(p, onclick, { selected } = {}) {
  return h('article.card' + (selected ? '.on' : ''), {}, h('button.card-hit', { type: 'button', onclick, 'aria-label': p.name, 'aria-pressed': selected === undefined ? undefined : String(selected) }, pieceThumb(p), h('span.card-name', {}, p.name)),
    p.demo && h('i.tag', {}, 'Demo'), heart(p.favorite, () => store.savePiece({ ...p, favorite: !p.favorite })));
}
export function lookCard(l, { onopen }) {
  const refs = Object.values(l.slots), gone = refs.filter((r) => r.src === 'peca' && !store.piece(r.id)).length;
  return h('article.card.look', {}, h('button.card-hit', { type: 'button', onclick: onopen, 'aria-label': l.name }, l.thumb ? h('img.look-img', { src: l.thumb, alt: '' }) : h('span.thumb', {}, icon('looks')), h('span.card-name', {}, l.name), h('small', {}, gone ? `${gone} ${gone > 1 ? 'peças removidas' : 'peça removida'} do closet` : `${refs.length} ${refs.length === 1 ? 'peça' : 'peças'}`)));
}