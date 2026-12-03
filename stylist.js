import { h, btn, act, chips, empty, toast } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { pieceThumb } from '../ui/cards.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { OCCASIONS, STYLES, CAT } from '../core/constants.js';
import { recommend, fromAi } from '../stylist/engine.js';
import { aiStatus, aiLooks } from '../services/ai.js';
import { wearSlots, saveLook } from '../core/look-actions.js';
import { pieceSheet } from './piece-sheet.js';

const IDEAS = ['Vou para a faculdade', 'Vou sair para jantar', 'Tenho um encontro', 'Vou trabalhar', 'Vou para uma festa', 'Quero um look confortável'];
let text = '', useAi = null;
/** Abre a tela já com um pedido escrito. */
export const prefill = (t) => { text = t; };

export default function stylist(root, ctx, arg) {
  const out = h('div.results', { 'aria-live': 'polite' }), mode = h('div');
  const input = h('textarea', { rows: 2, maxLength: 300, placeholder: 'Conte para onde você vai, o clima, o estilo…', 'aria-label': 'Seu pedido', value: text, oninput: (e) => { text = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } } });
  const form = h('form.ask', { onsubmit: act(async (e) => { e.preventDefault(); await run(); }) }, input, btn('Montar looks', 'looks', null, 'primary', { type: 'submit' }));
  const box = panel('left', h('h1', {}, 'Monte meu look'), form, h('div.chips', {}, IDEAS.map((t) => h('button.chip', { type: 'button', onclick: act(() => { text = input.value = t; return run(); }) }, t))), mode, out);
  box.classList.add('mid'); root.append(docks('full', box));
  aiStatus().then((s) => { useAi ??= s.ai; mode.replaceChildren(...(s.ai
    ? [chips({ regras: 'Regras do app', ia: 'Inteligência artificial' }, useAi ? 'ia' : 'regras', (v) => { useAi = v === 'ia'; }, { multi: false }), h('small.muted', {}, `Com a IA, as fichas das peças (sem fotos) são enviadas para: ${s.by}.`)]
    : [h('small.muted', {}, 'Combinações feitas por regras de cor, estilo e ocasião. A IA é opcional e está desligada.')])); });

  async function askAi(t) {
    out.replaceChildren(h('div.wait', {}, h('i.ring'), 'Consultando a IA…'));
    try {
      const looks = (await aiLooks(t, store.pieces)).map((l) => fromAi(l, store.pieces, t));
      out.replaceChildren(...(looks.length ? looks.map(card) : [empty('A IA não fechou um look', 'Cadastre mais peças ou mude o pedido.')]));
    } catch (e) { out.replaceChildren(); throw e; }
  }
  async function run(forced) {
    const t = text.trim(); if (!t && !forced) throw new Error('Escreva para onde você vai ou escolha uma ideia.');
    if (useAi && t && recommend(t, store.pieces, 'conforto').status === 'ok') return askAi(t); // sem peças suficientes, avisa sem gastar a IA
    const r = recommend(t, store.pieces, forced), q = r.query;
    const shop = r.shopping ? h('div.shop', {}, h('b', {}, 'Ideias de compra (não estão no seu closet)'), r.shopping.length ? h('ul', {}, r.shopping.map((x) => h('li', {}, x))) : h('p', {}, 'Você já tem pelo menos duas opções em cada grupo.')) : '';
    if (r.status === 'ocasiao') return out.replaceChildren(h('p', {}, 'Não reconheci a ocasião no seu texto. Qual é a mais próxima?'), chips(OCCASIONS, null, (o) => run(o), { multi: false }), shop);
    if (r.status === 'faltam') return out.replaceChildren(empty('Ainda não dá para fechar um look', `Falta cadastrar: ${r.missing.join(' e ')}. Só uso peças do seu closet.`, btn('Ir ao closet', null, () => ctx.go('closet'))), shop);
    const got = OCCASIONS[q.occasion].toLowerCase() + (q.cold ? ', com frio' : q.hot ? ', com calor' : '') + (q.styles.length ? ', estilo ' + q.styles.map((s) => STYLES[s].toLowerCase()).join(' e ') : '');
    out.replaceChildren(h('p.muted', {}, `Entendi: ${got}. ${r.looks.length} ${r.looks.length === 1 ? 'look' : 'looks'} só com peças do seu closet.`), ...r.looks.map(card), shop);
  }

  const meter = (t, v) => h('div.meter', {}, h('div', {}, h('b', {}, t), v.score !== undefined && h('span', {}, v.score + '%')), v.score !== undefined && h('i', { style: { '--v': v.score + '%' } }), h('p', {}, v.text));
  function card(l) {
    let ids = [...l.ids]; const el = h('article.rec');
    const piece = (p) => h('li', {}, h('button', { type: 'button', onclick: () => pieceSheet(p.id, ctx), 'aria-label': 'Ver ' + p.name }, pieceThumb(p)), h('div', {}, h('b', {}, p.name, p.demo && h('i.tag.static', {}, 'Demo')), h('small', {}, l.why[p.id] ?? CAT[p.category].label)));
    const swap = (s) => {
      const a = store.piece(s.out), b = store.piece(s.in); if (!a || !b) return null; const on = ids.includes(b.id), [from, to] = on ? [b.id, a.id] : [a.id, b.id];
      return h('li', {}, h('span', {}, on ? `Usando ${b.name}` : `${b.name} no lugar de ${a.name}`, h('small', {}, s.text)), btn(on ? 'Desfazer' : 'Trocar', null, () => { ids = ids.map((i) => (i === from ? to : i)); draw(); }));
    };
    function draw() {
      const same = ids.join() === l.ids.join();
      el.replaceChildren(...[
        h('div.head', {}, h('h2', {}, l.name), h('i.tag.static', {}, l.source === 'ia' ? 'IA' : 'Regras')),
        h('p', {}, same ? l.reason : 'Você trocou peças. Os índices abaixo são do look original.'),
        h('ul.pieces', {}, ids.map((i) => store.piece(i)).filter(Boolean).map(piece)),
        h('div.meters', {}, meter('Ocasião', l.occasionFit), meter('Harmonia de cores', l.colorHarmony), meter('Estilo', l.styleFit)),
        l.swaps.length ? h('div', {}, h('span.label', {}, 'Alternativas'), h('ul.swaps', {}, l.swaps.map(swap))) : null,
        h('div.row', {},
          btn('Vestir no boneco', 'check', act(async () => { await wearSlots(ctx.stage, outfit.fromPieces(ids)); root.querySelector('.docks')?.snap('low'); }), 'primary'),
          btn('Salvar', 'favoritos', act(async () => { const slots = outfit.fromPieces(ids); if (ctx.stage) await outfit.wearAll(slots); saveLook(ctx.stage, { name: l.name, slots, extra: { reason: same ? l.reason : '', occasion: l.occasion } }); }))),
      ].filter(Boolean));
    }
    draw(); return el;
  }
  if (OCCASIONS[arg]) { text = input.value = ''; run(arg).catch((e) => toast(e.message, 'bad')); }
}
