// @ts-nocheck
// Função "closet-ai" do Supabase. Gerada por tools/build-function.mjs: não edite à mão.
// Segredos no painel: GEMINI_API_KEY e ALLOWED_EMAILS (obrigatórios), DAILY_LIMIT (padrão 40) e GEMINI_MODEL (opcionais).
// Alternativa paga: ANTHROPIC_API_KEY no lugar de GEMINI_API_KEY. O Gemini tem prioridade e nunca troca sozinho para a paga.

const env = (k) => Deno.env.get(k) ?? '';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

const str = { type: 'string' }, list = { type: 'array', items: str };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

const CATEGORIES = ['oculos', 'brincos', 'colares', 'piercings', 'blusas', 'jaquetas', 'vestidos', 'calcas', 'saias', 'shorts', 'cintos', 'bolsas', 'pulseiras', 'aneis', 'meias', 'tenis', 'sapatos', 'sandalias'];
const OCCASIONS = ['faculdade', 'trabalho', 'jantar', 'encontro', 'festa', 'conforto', 'esporte', 'viagem'];
const STYLES = ['casual', 'elegante', 'esportivo', 'romantico', 'urbano', 'classico', 'criativo'];
const GARMENT = obj({
  name: str, category: { type: 'string', enum: CATEGORIES }, color: { type: 'string', description: 'Cor dominante em hexadecimal, ex. #1b2145' },
  color2: { type: 'string', description: 'Cor secundária em hexadecimal; repita a dominante se não houver' },
  pattern: { type: 'string', enum: ['liso', 'listrado', 'floral', 'xadrez', 'estampado', 'poa'] }, material: str,
  styles: { type: 'array', items: { type: 'string', enum: STYLES } }, occasions: { type: 'array', items: { type: 'string', enum: OCCASIONS } }, notes: str,
  model: { type: 'string', description: 'Id do molde 3D mais parecido, da lista recebida e da mesma categoria; vazio se nenhum servir' },
});
const LOOK = obj({ looks: { type: 'array', items: obj({ name: str, itemIds: list, reason: str, occasionFit: str, colorHarmony: str, styleFit: str }) } });

const fail = (status, text) => Object.assign(new Error(text), { status });

/** Gemini (Google), por HTTP. Se o primeiro modelo estiver sem cota ou fora do ar, tenta o próximo. */
const gemini = (key, models) => async (content, schema) => {
  const parts = (Array.isArray(content) ? content : [{ type: 'text', text: content }]).map((c) => (c.type === 'image' ? { inlineData: { mimeType: c.source.media_type, data: c.source.data } } : { text: c.text }));
  const body = JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema } });
  let last;
  for (const m of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(60_000) });
    if (!r.ok) { const e = fail(r.status, `${m}: ${(await r.text()).slice(0, 300)}`); console.warn('[gemini]', e.message); if (last?.status !== 429) last = e; if ([404, 429, 500, 503].includes(r.status)) continue; throw e; }
    const c = (await r.json()).candidates?.[0];
    if (c?.finishReason !== 'STOP') throw fail(502, 'Resposta incompleta: ' + (c?.finishReason ?? 'bloqueada'));
    return JSON.parse(c.content.parts.filter((x) => !x.thought && x.text).map((x) => x.text).join(''));
  }
  throw last;
};
const GEMINI_MODELS = 'gemini-3.6-flash,gemini-3.5-flash-lite';

/** Claude (Anthropic), pelo SDK oficial. Pago por uso. */
const claude = (client, model) => async (content, schema) => {
  const r = await client.beta.messages.create({
    model, max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema } }, messages: [{ role: 'user', content }],
  });
  if (r.stop_reason !== 'end_turn') throw fail(502, 'Resposta incompleta: ' + r.stop_reason);
  return JSON.parse(r.content.find((b) => b.type === 'text').text);
};
async function runAi(ask, route, body) {
  try {
    if (route === 'recognize') {
      const images = (body.images ?? []).slice(0, 4).map((u) => /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(u)).filter(Boolean);
      if (!images.length) return { status: 400, body: { error: 'Envie ao menos uma imagem JPEG, PNG ou WebP' } };
      const models = (body.models ?? []).slice(0, 80).map((m) => ({ id: String(m.id).slice(0, 40), categoria: String(m.category).slice(0, 20), nome: String(m.name).slice(0, 40) }));
      const garment = await ask([
        ...images.map(([, media_type, data]) => ({ type: 'image', source: { type: 'base64', media_type, data } })),
        { type: 'text', text: 'As imagens mostram a mesma peça de vestuário ou acessório. Descreva somente a peça principal, em português do Brasil. Não descreva pessoas. Informe o material apenas como aparente e deixe em "notes" o que não dá para confirmar pela foto.' + (models.length ? ' Moldes 3D disponíveis: ' + JSON.stringify(models) : '') },
      ], GARMENT);
      return { status: 200, body: { garment } };
    }
    if (route === 'stylist') {
      const items = (body.items ?? []).slice(0, 300), ids = new Set(items.map((i) => i.id));
      const out = await ask(`Você é personal stylist. Monte até 3 looks completos para: "${String(body.request ?? '').slice(0, 400)}".\nUse somente peças desta lista, pelos ids exatos. Se não houver peças para um look completo, devolva menos looks. Explique em português do Brasil por que cada peça foi escolhida.\n${JSON.stringify(items)}`, LOOK);
      // Garantia no servidor: descarta qualquer look com peça inexistente
      return { status: 200, body: { looks: out.looks.filter((l) => l.itemIds.length && l.itemIds.every((i) => ids.has(i))) } };
    }
    return { status: 404, body: { error: 'Rota inexistente' } };
  } catch (e) {
    console.error('[ia]', e.status ?? '', e.message);
    return { status: e.status === 429 ? 429 : 502, body: { error: e.status === 429 ? 'A IA atingiu o limite de uso. Espere um pouco e tente de novo.' : /api.key|permission/i.test(e.message) || [401, 403].includes(e.status) ? 'A chave da IA foi recusada. Confira o segredo no painel.' : `A IA não respondeu (erro ${e.status ?? e.name}). Preencha manualmente ou tente de novo.` } };
  }
}

async function getAi() {
  if (env('GEMINI_API_KEY')) { const m = (env('GEMINI_MODEL') || GEMINI_MODELS).split(',').map((x) => x.trim()); return { ask: gemini(env('GEMINI_API_KEY'), m), model: m[0], by: 'Google' }; }
  if (!env('ANTHROPIC_API_KEY')) return null;
  const { default: Anthropic } = await import('npm:@anthropic-ai/sdk'), model = env('CLOSET_AI_MODEL') || 'claude-opus-5-5';
  return { ask: claude(new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), timeout: 90_000 }), model), model, by: 'Anthropic' };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'Use POST' });
  try {
    // 1. Quem está chamando? O próprio Supabase confirma a sessão.
    const headers = { apikey: req.headers.get('apikey') ?? '', Authorization: req.headers.get('Authorization') ?? '', 'Content-Type': 'application/json' };
    const who = await fetch(env('SUPABASE_URL') + '/auth/v1/user', { headers });
    const user = who.ok ? await who.json() : null;
    if (!user?.id) return json(401, { error: 'Entre na sua conta para usar a IA.' });
    // 2. Está na lista? Sem lista configurada, ninguém usa.
    const allowed = env('ALLOWED_EMAILS').toLowerCase().split(',').map((e) => e.trim()).filter(Boolean);
    if (!allowed.includes(String(user.email ?? '').toLowerCase())) return json(403, { error: 'Esta conta não está liberada para usar a IA.' });

    const raw = await req.text();
    if (raw.length > 8e6) return json(413, { error: 'Fotos grandes demais' });
    const { route, ...body } = JSON.parse(raw || '{}'), ai = await getAi();
    if (route === 'status') return json(200, { ai: !!ai, model: ai?.model, by: ai?.by, ...(ai ? {} : { why: 'Falta o segredo GEMINI_API_KEY na função.' }) });
    if (!ai) return json(503, { error: 'Falta o segredo GEMINI_API_KEY na função.' });
    if (!['recognize', 'stylist'].includes(route)) return json(404, { error: 'Rota inexistente' });
    // 3. Ainda tem uso hoje? O banco conta.
    const use = await fetch(env('SUPABASE_URL') + '/rest/v1/rpc/use_ai', { method: 'POST', headers, body: JSON.stringify({ max_per_day: Number(env('DAILY_LIMIT')) || 40 }) });
    if (!use.ok) { console.error('[limite]', use.status, await use.text()); return json(503, { error: 'O limite diário não está configurado. Rode supabase/schema.sql.' }); }
    if ((await use.json()) !== true) return json(429, { error: 'O limite de IA de hoje acabou. Amanhã volta.', code: 'dia' });

    const r = await runAi(ai.ask, route, body);
    return json(r.status, r.body);
  } catch (e) {
    console.error(e); return json(500, { error: 'Erro interno' });
  }
});
