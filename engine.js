// Estilista por regras, sem IA: funciona offline e só combina peças que existem no guarda-roupa.
import { CAT, OCCASIONS, STYLES } from '../core/constants.js';
import { harmony, isNeutral, colorName } from './colors.js';

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const WORDS = {
  faculdade: 'faculdade aula universidade escola estudar campus prova curso', trabalho: 'trabalh reuniao escritorio entrevista emprego cliente',
  jantar: 'jantar restaurante almoco cafe', encontro: 'encontro date namorad crush romantic', festa: 'festa balada aniversario show casamento formatura dancar',
  conforto: 'confort casa descans relax preguica filme', esporte: 'treino academia corrida esporte caminhada ginastica yoga', viagem: 'viagem viajar aeroporto passeio turis',
};
/** Estilos que cada ocasião costuma pedir (usado só para pontuar). */
const WANT = { faculdade: 'casual urbano', trabalho: 'classico elegante', jantar: 'elegante romantico', encontro: 'romantico elegante urbano', festa: 'elegante criativo', conforto: 'casual esportivo', esporte: 'esportivo', viagem: 'casual urbano' };

export function understand(text) {
  const t = plain(text), has = (w) => new RegExp('(^|[^a-z])' + w).test(t);
  return {
    occasion: Object.keys(WORDS).find((k) => WORDS[k].split(' ').some(has)) ?? null,
    styles: Object.keys(STYLES).filter((s) => has(s.slice(0, 6))),
    cold: ['frio', 'inverno', 'gelad'].some(has), hot: ['calor', 'quente', 'verao'].some(has),
    shopping: ['compra', 'falta', 'loja'].some(has),
  };
}

const fits = (p, occ) => p.occasions.includes(occ);
const scorePiece = (p, q) => (fits(p, q.occasion) ? 40 : 0) + p.styles.filter((s) => WANT[q.occasion].split(' ').includes(s)).length * 8 + p.styles.filter((s) => q.styles.includes(s)).length * 14 + (p.favorite ? 6 : 0);
const MAIN = ['vestidos', 'blusas', 'jaquetas', 'calcas', 'saias', 'shorts', 'tenis', 'sapatos', 'sandalias', 'bolsas'];

function rate(pieces, q) {
  const main = pieces.filter((p) => MAIN.includes(p.category)), h = harmony(main.map((p) => p.color));
  const ok = pieces.filter((p) => fits(p, q.occasion)), occ = Math.round((ok.length / pieces.length) * 100);
  const count = {}; main.forEach((p) => p.styles.forEach((s) => (count[s] = (count[s] ?? 0) + 1)));
  const want = q.styles.length ? q.styles : WANT[q.occasion].split(' '), top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  const inStyle = main.filter((p) => p.styles.some((s) => want.includes(s))).length, style = Math.round((inStyle / main.length) * 100);
  return {
    score: h.score * 0.35 + occ * 0.35 + style * 0.3,
    color: h, occasion: { score: occ, text: ok.length === pieces.length ? `Todas as ${pieces.length} peças estão marcadas para ${OCCASIONS[q.occasion].toLowerCase()}.` : `${ok.length} de ${pieces.length} peças estão marcadas para ${OCCASIONS[q.occasion].toLowerCase()} na ficha.` },
    style: { score: style, text: top ? `Estilo que mais se repete: ${STYLES[top[0]].toLowerCase()} (${top[1]} de ${main.length}). Procurei por ${want.map((s) => STYLES[s].toLowerCase()).join(' e ')}.` : 'As peças ainda não têm estilo marcado na ficha.' },
  };
}

function why(p, q, others) {
  const r = [];
  if (fits(p, q.occasion)) r.push(`está marcada para ${OCCASIONS[q.occasion].toLowerCase()}`);
  const s = p.styles.filter((x) => (q.styles.length ? q.styles : WANT[q.occasion].split(' ')).includes(x)); if (s.length) r.push(`tem estilo ${s.map((x) => STYLES[x].toLowerCase()).join(' e ')}`);
  if (q.cold && p.category === 'jaquetas') r.push('ajuda no frio');
  r.push(isNeutral(p.color) ? `o ${colorName(p.color)} é neutro e apoia o resto` : others.some((o) => o !== p && !isNeutral(o.color) && colorName(o.color) === colorName(p.color)) ? `repete o ${colorName(p.color)} do look` : `traz o ${colorName(p.color)} como ponto de cor`);
  if (p.favorite) r.push('é uma das suas favoritas');
  const t = r.join('; '); return t[0].toUpperCase() + t.slice(1) + '.';
}

function build(text, pieces, q) {
  const by = (c) => pieces.filter((p) => p.category === c).sort((a, b) => scorePiece(b, q) - scorePiece(a, q));
  const shoes = ['tenis', 'sapatos', 'sandalias'].flatMap(by), useful = (l, n) => { const f = l.filter((p) => fits(p, q.occasion)); return (f.length ? f : l).slice(0, n); };
  let bottoms = ['calcas', 'saias', 'shorts'].flatMap(by); if (q.cold) { const b = bottoms.filter((p) => p.category === 'calcas'); if (b.length) bottoms = b; }
  const bases = [...by('vestidos').filter((p) => fits(p, q.occasion)).map((p) => [p])];
  for (const t of useful(by('blusas'), 8)) for (const b of useful(bottoms, 8)) bases.push([t, b]);
  if (!bases.length) bases.push(...by('vestidos').map((p) => [p]));
  const cands = [];
  for (const base of bases) for (const s of useful(shoes, 6)) { const l = [...base, s]; cands.push({ l, r: rate(l, q) }); }
  cands.sort((a, b) => b.r.score - a.r.score);
  // Três looks com bases diferentes; com poucas peças, vale repetir a parte de baixo, nunca a blusa ou o vestido
  const picked = [];
  const same = (p, c) => p.l[0] === c.l[0] || (p.l.length > 2 && c.l.length > 2 && p.l[1] === c.l[1]), shoe = (c) => c.l[c.l.length - 1];
  while (picked.length < 3) {
    const fresh = cands.filter((c) => !picked.some((p) => same(p, c)));
    const left = (fresh.length ? fresh : cands.filter((c) => !picked.some((p) => p.l[0] === c.l[0]))).map((c) => ({ c, s: c.r.score - (picked.some((p) => shoe(p) === shoe(c)) ? 12 : 0) })).sort((a, b) => b.s - a.s)[0];
    if (!left) break; picked.push(left.c);
  }
  return picked.map(({ l }) => {
    const extra = (cat, force) => { const o = by(cat).filter((p) => fits(p, q.occasion) || force); if (!o.length) return; const best = o.map((p) => ({ p, s: harmony([...l, p].filter((x) => MAIN.includes(x.category)).map((x) => x.color)).score + scorePiece(p, q) })).sort((a, b) => b.s - a.s)[0]; l.push(best.p); };
    if (!q.hot && (q.cold || ['faculdade', 'viagem'].includes(q.occasion))) extra('jaquetas', q.cold);
    if (l.some((p) => p.category === 'calcas' || p.category === 'shorts')) extra('cintos');
    if (l.some((p) => p.category === 'tenis')) extra('meias');
    ['bolsas', 'brincos', 'colares', 'pulseiras', 'aneis'].forEach((c) => extra(c)); if (['faculdade', 'trabalho'].includes(q.occasion)) extra('oculos');
    return finish(l, q, pieces);
  });
}

function finish(l, q, pieces) {
  const r = rate(l, q), hero = l.find((p) => !isNeutral(p.color) && MAIN.includes(p.category)) ?? l[0], swaps = [];
  for (const p of l.filter((x) => MAIN.includes(x.category))) {
    const group = ['tenis', 'sapatos', 'sandalias'].includes(p.category) ? ['tenis', 'sapatos', 'sandalias'] : ['calcas', 'saias', 'shorts'].includes(p.category) ? ['calcas', 'saias', 'shorts'] : [p.category];
    const best = pieces.filter((x) => group.includes(x.category) && !l.includes(x)).map((x) => ({ x, r: rate(l.map((y) => (y === p ? x : y)), q) })).sort((a, b) => b.r.score - a.r.score)[0];
    if (best && best.r.score > r.score - 14) swaps.push({ out: p.id, in: best.x.id, text: best.r.color.text, score: best.r.score });
  }
  return {
    source: 'regras', request: q.text, occasion: q.occasion, name: `${OCCASIONS[q.occasion]} em ${colorName(hero.color)}`,
    ids: l.map((p) => p.id), why: Object.fromEntries(l.map((p) => [p.id, why(p, q, l)])),
    reason: `${l[0].name} ${l[0].category === 'vestidos' ? 'resolve o look sozinho' : `com ${l[1].name.toLowerCase()} forma a base`}; ${l.find((p) => ['tenis', 'sapatos', 'sandalias'].includes(p.category))?.name.toLowerCase() ?? 'o calçado'} completa.`,
    occasionFit: r.occasion, colorHarmony: r.color, styleFit: r.style, swaps: swaps.sort((a, b) => b.score - a.score).slice(0, 3),
  };
}

/** Categorias que faltam ou têm pouca opção para a ocasião. Só aparece quando ela pede compras. */
export function shoppingIdeas(pieces, occasion) {
  const groups = [['uma blusa', ['blusas', 'vestidos']], ['uma parte de baixo', ['calcas', 'saias', 'shorts', 'vestidos']], ['um calçado', ['tenis', 'sapatos', 'sandalias']], ['uma jaqueta', ['jaquetas']], ['uma bolsa', ['bolsas']]];
  return groups.map(([label, cats]) => ({ label, n: pieces.filter((p) => cats.includes(p.category) && (!occasion || fits(p, occasion))).length }))
    .filter((g) => g.n < 2).map((g) => `${g.label[0].toUpperCase() + g.label.slice(1)}${occasion ? ' para ' + OCCASIONS[occasion].toLowerCase() : ''}: hoje você tem ${g.n === 0 ? 'nenhuma opção marcada' : 'só uma opção marcada'}. Um tom neutro combina com mais peças.`);
}

/** -> { status: 'ok'|'ocasiao'|'faltam', looks, missing, query } */
export function recommend(text, pieces, forced) {
  const q = { ...understand(text), text }; if (forced) q.occasion = forced;
  const shopping = q.shopping ? shoppingIdeas(pieces, q.occasion) : null;
  if (!q.occasion) return { status: 'ocasiao', looks: [], query: q, shopping };
  const n = (...c) => pieces.some((p) => c.includes(p.category)), missing = [];
  if (!n('vestidos')) { if (!n('blusas')) missing.push('blusa ou vestido'); if (!n('calcas', 'saias', 'shorts')) missing.push('calça, saia ou short'); }
  if (!n('tenis', 'sapatos', 'sandalias')) missing.push('calçado');
  if (missing.length) return { status: 'faltam', looks: [], missing, query: q, shopping };
  return { status: 'ok', looks: build(text, pieces, q), query: q, shopping };
}

/** Converte a resposta da IA para o mesmo formato, descartando ids desconhecidos. */
export const fromAi = (l, pieces, text) => ({ source: 'ia', request: text, occasion: understand(text).occasion, name: l.name, ids: l.itemIds.filter((i) => pieces.some((p) => p.id === i)), why: {}, reason: l.reason, occasionFit: { text: l.occasionFit }, colorHarmony: { text: l.colorHarmony }, styleFit: { text: l.styleFit }, swaps: [] });