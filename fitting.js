import { h, btn, iconBtn, icon, act, empty, toast } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { pieceCard, modelCard } from '../ui/cards.js';
import { tiles } from '../ui/tiles.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { CATEGORIES, CAT } from '../core/constants.js';
import { modelsOf, MODEL, lookOf, tintable } from '../data/catalog.js';
import { saveLook } from '../core/look-actions.js';
import { pieceForm } from './piece-form.js';

const SWATCHES = ['#ffffff', '#17151b', '#d8c8b4', '#8a5a35', '#3b4a66', '#1b2145', '#c23b6e', '#ff4fa3', '#8255e8', '#b9a6e8', '#35ddf2', '#3d7a5a'];
const HAIRS = ['#241c20', '#4a2f24', '#7a4a2c', '#b98552', '#d9c2a0', '#8c2f2a', '#ff4fa3', '#8255e8', '#35a5c9'];
const GROUPS = ['Roupas', 'Calçados', 'Acessórios', 'Boneco'];
const ORDERED = [...CATEGORIES].sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
let current = 'blusas', source = 'peca';

export default function fitting(root, ctx, arg) {
  if (CAT[arg]) current = arg;
  const rail = h('div.rail', { role: 'tablist', 'aria-label': 'Categorias' }), body = h('div.pick'), left = panel('left', rail, body), right = panel('right');
  left.classList.add('fit'); right.classList.add('wearing'); root.append(docks('half', left, right));

  const pick = (id) => { current = id; source = store.of(id).length ? 'peca' : 'molde'; draw(); body.scrollTop = 0; ctx.stage?.focus(CAT[id].focus); };
  const toggle = (ref) => act(async () => { if (!ctx.stage) throw new Error('O estúdio 3D ainda está carregando.'); outfit.wears(current, ref.id) ? outfit.off(current) : await outfit.wear(current, ref); });
  const swatches = (colors, value, fn) => h('div.swatches', {},
    colors.map((c) => h('button.sw', { type: 'button', style: { '--c': c }, 'aria-label': 'Cor ' + c, 'aria-pressed': String(value === c), onclick: act(() => fn(c)) })),
    h('label.sw.any', { title: 'Outra cor' }, h('input', { type: 'color', value: value ?? '#ffffff', 'aria-label': 'Outra cor', onchange: act((e) => fn(e.target.value)) })));

  function hair(head) {
    const v = store.prefs.hair, m = MODEL[v.model], set = (x) => { store.setPref('hair', { ...v, ...x }); draw(); };
    return [head, h('div.grid', {}, modelsOf('cabelo').map((x) => modelCard(x, lookOf(x, { color: v.color }), () => set({ model: x.id }), v.model === x.id))),
      h('span.label', {}, 'Cor'), m?.tex ? h('p.muted', {}, 'Este corte usa uma textura pronta, com cor fixa.') : swatches(HAIRS, v.color, (color) => set({ color }))];
  }
  function items(head, c) {
    const list = source === 'peca' ? store.of(current) : modelsOf(current), ref = outfit.slots[current], model = ref && outfit.resolve(ref)?.model;
    head.append(h('div.seg', { role: 'group', 'aria-label': 'Origem' }, [['peca', 'Minhas peças'], ['molde', 'Moldes 3D']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(source === k), onclick: () => { source = k; draw(); } }, l))));
    const card = (x) => (source === 'molde' ? modelCard(x, x.look, toggle({ src: 'molde', id: x.id }), outfit.wears(current, x.id))
      : pieceCard(x, x.model ? toggle({ src: 'peca', id: x.id }) : () => toast('Esta peça não tem molde 3D. Edite a ficha no guarda-roupa para escolher um.'), { selected: outfit.wears(current, x.id) }));
    const out = [head, list.length ? h('div.grid', {}, list.map(card)) : empty(`Nenhuma peça em ${c.label.toLowerCase()}`, 'Cadastre a sua ou experimente um molde.', btn('Cadastrar', 'mais', () => pieceForm(ctx), 'primary'), btn('Ver moldes', null, () => { source = 'molde'; draw(); }))];
    const hides = { brincos: ['cabelo-bob', 'cabelo-tranca'], piercings: ['cabelo-longo', 'cabelo-medio', 'cabelo-bob', 'cabelo-tranca'] }[current];
    if (hides?.includes(store.prefs.hair.model)) out.splice(1, 0, h('p.note', {}, 'O cabelo atual cobre a orelha. Com rabo de cavalo ela fica à mostra.'), btn('Trocar o cabelo', 'cabelo', () => pick('cabelo'), 'link'));
    if (source === 'molde') out.push(h('small.muted', {}, 'Moldes servem para experimentar. A estilista só usa peças do seu closet.'));
    if (ref && tintable(model)) {
      out.push(h('span.label', {}, 'Testar outra cor'), swatches(SWATCHES, ref.color, (color) => outfit.wear(current, { ...ref, color })));
      if (ref.color) out.push(btn('Voltar à cor original', null, act(() => outfit.wear(current, { ...ref, color: undefined })), 'link'));
    }
    if (ref && current === 'oculos') out.push(adjust(ref));
    return out;
  }
  /** Posição e escala dos óculos. */
  function adjust(ref) {
    const a = { scale: 1, y: 0, z: 0, ...ref.adjust };
    const range = (label, k, min, max, step) => h('label.range', {}, h('span', {}, label), h('input', { type: 'range', min, max, step, value: a[k], onchange: act((e) => { a[k] = Number(e.target.value); return outfit.wear('oculos', { ...outfit.slots.oculos, adjust: { ...a } }); }) }));
    return h('div.adjust', {}, h('span.label', {}, 'Ajustar no rosto'), range('Tamanho', 'scale', 0.8, 1.25, 0.01), range('Altura', 'y', -0.02, 0.02, 0.001), range('Distância', 'z', -0.012, 0.015, 0.001),
      btn('Restaurar ajuste', null, act(() => outfit.wear('oculos', { ...outfit.slots.oculos, adjust: undefined })), 'link'));
  }
  function wearing() {
    const l = ORDERED.filter((c) => outfit.slots[c.id]);
    const row = (c) => { const ref = outfit.slots[c.id], r = outfit.resolve(ref); return h('li', {}, h('button.li-hit', { type: 'button', onclick: () => pick(c.id) }, icon(c.id), h('span', {}, h('b', {}, r?.name ?? 'Peça removida'), h('small', {}, c.label + (ref.src === 'molde' ? ' · molde' : '')))), iconBtn('Tirar ' + (r?.name ?? c.label), 'x', () => outfit.off(c.id))); };
    return [h('h2', {}, 'Vestindo agora'), l.length ? h('ul.list', {}, l.map(row)) : h('p.muted', {}, 'Escolha uma categoria e toque em uma peça.'),
      h('div.col', {}, btn('Salvar look', 'favoritos', () => saveLook(ctx.stage), 'primary', { disabled: !l.length }), btn('Tirar tudo', null, act(() => outfit.wearAll({})), '', { disabled: !l.length }))];
  }
  function draw() {
    const top = rail.scrollTop, side = rail.scrollLeft, c = CAT[current], head = h('div.head', {}, h('h2', {}, c.label));
    rail.replaceChildren(...ORDERED.flatMap((x, i) => [i && ORDERED[i - 1].group !== x.group ? h('hr') : null,
      h('button.cat', { type: 'button', role: 'tab', 'aria-selected': String(x.id === current), onclick: () => pick(x.id) }, icon(x.id), h('span', {}, x.label), outfit.slots[x.id] && h('i.on-dot'))].filter(Boolean)));
    rail.scrollTop = top; rail.scrollLeft = side;
    body.replaceChildren(...(current === 'cabelo' ? hair(head) : current === 'rosto' ? [head, h('p.muted', {}, 'O boneco é de vidro e não tem traços de rosto. Aqui você escolhe o tom do vidro.'), tiles.glass()] : items(head, c)));
    right.replaceChildren(...wearing());
  }
  source = store.of(current).length ? 'peca' : 'molde'; draw();
  rail.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  ctx.stage?.focus(arg ? CAT[current].focus : 'corpo', arg ? {} : { yaw: 0.12 });
  store.addEventListener('change', draw); outfit.addEventListener('change', draw);
  return () => { store.removeEventListener('change', draw); outfit.removeEventListener('change', draw); };
}
