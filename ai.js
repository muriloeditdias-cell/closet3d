// Cliente da IA: servidor local (/api) ou função closet-ai do Supabase. A chave da IA nunca chega ao navegador.
import config from '../../config.js';
import { store } from '../core/store.js';
import { MATERIALS } from '../core/constants.js';
import { MODELS, MODEL, modelsOf } from '../data/catalog.js';

const cloud = config.ai === 'supabase';
let status;
async function post(route, body = {}) {
  const r = cloud
    ? await fetch(`${store.auth.url}/functions/v1/closet-ai`, { method: 'POST', headers: { apikey: store.auth.anon, Authorization: 'Bearer ' + (await store.auth.token()), 'Content-Type': 'application/json' }, body: JSON.stringify({ route, ...body }) })
    : await fetch('api/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error ?? 'A IA não respondeu'), { wait: r.status === 429 && j.code !== 'dia' }); return j;
}
async function check() {
  if (!cloud) return fetch('api/status').then((r) => (r.ok ? r.json() : { ai: false }));
  return store.auth?.user ? post('status') : { ai: false, why: 'Entre na sua conta para usar a IA.' };
}
export const aiStatus = () => (status ??= check().catch((e) => { status = null; return { ai: false, why: cloud ? e.message : '' }; }));

const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c.toLowerCase() : null);
// "Moletom de algodão" é moletom: vale o material citado primeiro
const firstMaterial = (t) => { const s = t.toLowerCase(), at = (m) => s.indexOf(m.toLowerCase()); return MATERIALS.filter((m) => at(m) >= 0).sort((a, b) => at(a) - at(b))[0]; };
/** Fotos de uma peça -> campos da ficha, já ajustados ao vocabulário e aos moldes do app. */
export async function recognize(images) {
  const { garment: g } = await post('recognize', { images, models: MODELS.filter((m) => m.category !== 'cabelo').map(({ id, category, name }) => ({ id, category, name })) });
  const color = hex(g.color), color2 = hex(g.color2);
  return {
    name: g.name.slice(0, 80), category: g.category, pattern: g.pattern, styles: g.styles, occasions: g.occasions, notes: g.notes.slice(0, 300),
    material: firstMaterial(g.material) ?? g.material.slice(0, 40),
    ...(color ? { color } : {}), color2: color2 && color2 !== color ? color2 : '',
    model: MODEL[g.model]?.category === g.category ? g.model : modelsOf(g.category)[0]?.id ?? null,
  };
}
export const aiLooks = async (request, pieces) => (await post('stylist', { request, items: pieces.map(({ id, name, category, color, color2, pattern, material, styles, occasions, notes }) => ({ id, name, category, color, color2, pattern, material, styles, occasions, notes })) })).looks;