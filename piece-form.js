import { h, btn, iconBtn, icon, dialog, field, select, chips, act, toast } from '../ui/dom.js';
import { thumb3d, photoImg } from '../ui/cards.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { WEARABLE, OCCASIONS, STYLES, PATTERNS, MATERIALS, uid } from '../core/constants.js';
import { modelsOf, MODEL, lookOf, tintable } from '../data/catalog.js';
import { colorName } from '../stylist/colors.js';
import { shrink, toDataUrl, dominantColor } from '../services/images.js';
import { aiStatus, recognize } from '../services/ai.js';

const MAX = 8;
export const blank = () => ({ id: uid(), name: '', category: 'blusas', color: '#f4f1ee', color2: '', pattern: 'liso', material: 'Algodão', styles: [], occasions: [], notes: '', model: 'camiseta', favorite: false, photos: [], createdAt: Date.now() });

/** Cadastro e edição. Tudo o que for sugerido (cor medida ou IA) pode ser corrigido. */
export function pieceForm(ctx, old) {
  const p = old ? structuredClone(old) : blank(), shots = p.photos.map((id) => ({ id })), gone = [];
  const freeUrls = () => shots.forEach((s) => s.url && URL.revokeObjectURL(s.url));

  dialog(old ? 'Editar peça' : 'Cadastrar peça', (close) => {
    const photos = h('div.photos'), models = h('div.models'), body = h('div'), aiBox = h('div'), hint = h('small.muted');

    const addPhotos = act(async (e) => {
      const files = [...e.target.files].slice(0, MAX - shots.length), first = !shots.length; file.value = '';
      if (!files.length) throw new Error(`Cada peça aceita até ${MAX} fotos.`);
      for (const f of files) { const blob = await shrink(f); shots.push({ blob, url: URL.createObjectURL(blob) }); drawPhotos(); }
      if (first && !old) { p.color = await dominantColor(shots[0].blob); draw(); if (aiOn) return fill(); toast(`Cor medida na foto: ${colorName(p.color)}. Corrija se precisar.`); }
    });
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: addPhotos });

    function drawPhotos() {
      photos.replaceChildren(
        ...shots.map((s, i) => h('figure', {}, s.url ? h('img', { src: s.url, alt: `Foto ${i + 1}` }) : photoImg(s.id, `Foto ${i + 1}`), iconBtn('Remover foto', 'x', () => { if (s.id) gone.push(s.id); shots.splice(i, 1); drawPhotos(); }))),
        h('button.add', { type: 'button', onclick: () => file.click() }, icon('camera'), h('span', {}, shots.length ? 'Mais fotos' : 'Adicionar fotos')));
    }
    function drawModels() {
      const l = modelsOf(p.category); if (p.model && !l.some((m) => m.id === p.model)) p.model = l[0]?.id ?? null;
      const option = (id, inner, name) => h('button.model', { type: 'button', 'aria-pressed': String((p.model ?? null) === id), onclick: () => { p.model = id; drawModels(); } }, inner, h('span', {}, name));
      models.replaceChildren(option(null, h('span.thumb', {}, icon('x')), 'Sem 3D'), ...l.map((m) => option(m.id, thumb3d(lookOf(m, p), p.category), m.name)));
      hint.textContent = !p.model ? 'A peça entra no closet e nas recomendações, mas não aparece no boneco.'
        : !tintable(MODEL[p.model]) ? 'Este molde tem cores fixas: no boneco, a cor não muda.'
          : 'O boneco usa este molde com a cor da ficha.' + (p.pattern === 'estampado' ? ' A estampa exata da sua peça não é reproduzida.' : '');
    }
    const input = (k, o = {}) => h(o.area ? 'textarea' : 'input', { value: p[k] ?? '', maxLength: o.max ?? 80, ...(o.area ? { rows: 2 } : {}), required: o.required, placeholder: o.ph ?? '', oninput: (e) => { p[k] = e.target.value; } });
    const color = (k) => h('input', { type: 'color', value: p[k] || '#ffffff', onchange: (e) => { p[k] = e.target.value; draw(); } });

    function draw() {
      body.replaceChildren(
        field('Nome', input('name', { required: true, ph: 'Ex.: Camiseta branca' })),
        h('div.grid-2', {},
          field('Categoria', select(Object.fromEntries(WEARABLE.map((c) => [c.id, c.label])), p.category, (v) => { p.category = v; drawModels(); })),
          field('Material aparente', select(Object.fromEntries([...new Set([...MATERIALS, p.material])].map((m) => [m, m])), p.material, (v) => { p.material = v; drawModels(); })),
          field(`Cor principal (${colorName(p.color)})`, color('color')),
          p.color2 ? h('div.field', {}, h('span', {}, `Cor secundária (${colorName(p.color2)})`), color('color2'), btn('Tirar', null, () => { p.color2 = ''; draw(); }, 'link')) : h('div.field', {}, h('span', {}, 'Cor secundária'), btn('Adicionar', 'mais', () => { p.color2 = '#17151b'; draw(); })),
          field('Estampa', select(PATTERNS, p.pattern, (v) => { p.pattern = v; drawModels(); }))),
        h('span.label', {}, 'Estilo'), chips(STYLES, p.styles, (v) => { p.styles = v; }),
        h('span.label', {}, 'Ocasiões'), chips(OCCASIONS, p.occasions, (v) => { p.occasions = v; }),
        h('small.muted', {}, 'A estilista usa estilo e ocasião para montar os looks.'),
        field('Características', input('notes', { area: true, max: 300, ph: 'Gola, caimento, detalhes…' })),
        h('span.label', {}, 'Molde 3D mais parecido'), models, hint);
      drawModels();
    }

    let aiOn = false, by = '';
    const fill = async () => {
      if (!shots.length) throw new Error('Adicione uma foto primeiro.');
      const imgs = []; for (const s of shots.slice(0, 4)) imgs.push(await toDataUrl(s.blob ?? (await store.repo.getImage(s.id))));
      aiBox.replaceChildren(h('div.wait', { role: 'status' }, h('i.ring'), 'Identificando a peça…'));
      try { Object.assign(p, await recognize(imgs), p.name.trim() ? { name: p.name } : {}); } finally { drawAi(); }
      draw(); toast('Ficha preenchida pela IA. Confira antes de salvar.');
    };
    const drawAi = () => aiBox.replaceChildren(aiOn
      ? h('div', {}, btn(shots.length ? 'Identificar de novo' : 'Identificar com IA', 'looks', act(fill)), h('small.muted', {}, `Ao adicionar a primeira foto, ela é enviada à IA (${by}) para identificar a peça. Fotografe só a roupa, sem rosto nem dados pessoais.`))
      : h('p.note', {}, 'Reconhecimento por IA desligado. Só a cor é medida na foto; o resto é com você. Para ligar, veja docs/SENHA-E-IA.md ou docs/IA.md.'));
    aiStatus().then((s) => { aiOn = s.ai; by = s.by; drawAi(); });

    const save = act(async (e) => {
      e.preventDefault(); p.name = p.name.trim(); if (!p.name) throw new Error('Dê um nome para a peça.');
      p.photos = []; for (const s of shots) p.photos.push((s.id ??= await store.repo.saveImage(s.blob)));
      const worn = old && outfit.wears(old.category, p.id);
      await store.savePiece(p); for (const id of gone) await store.repo.removeImage(id);
      if (worn && ctx.stage) { outfit.off(old.category); if (p.model) await outfit.wear(p.category, { src: 'peca', id: p.id }); }
      close(); toast(old ? 'Peça atualizada' : 'Peça cadastrada');
    });
    drawPhotos(); draw();
    return h('form', { onsubmit: save }, photos, file, aiBox, body, h('div.row.end.sticky', {}, btn('Cancelar', null, close), btn('Salvar peça', 'check', null, 'primary', { type: 'submit' })));
  }, { wide: true, onclose: freeUrls });
}
