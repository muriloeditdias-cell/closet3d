// Moldes 3D disponíveis. Não são peças da usuária: são a forma que uma peça cadastrada usa no boneco.
// tex: a peça tem textura própria, então a cor não muda. base: cor aparente usada pela estilista.
import { FABRIC_OF } from '../core/constants.js';

const M = [];
const add = (category, id, name, look, extra = {}) => M.push({ id, category, name, look, base: look.color ?? '#cccccc', ...extra });
const g = (garment, fabric, color, color2, more) => ({ garment, fabric, color, ...(color2 ? { color2 } : {}), ...more });
const acc = (kind, opts) => ({ accessory: { kind, opts } });
const tex = (garment) => ({ garment, color: '#ffffff' });

add('cabelo', 'cabelo-longo', 'Longo', g('cabelo-longo', '', '#241c20'));
add('cabelo', 'cabelo-medio', 'Médio', g('cabelo-medio', '', '#241c20'));
add('cabelo', 'cabelo-bob', 'Chanel', tex('cabelo-bob01'), { tex: true });
add('cabelo', 'cabelo-rabo', 'Rabo de cavalo', tex('cabelo-ponytail01'), { tex: true });
add('cabelo', 'cabelo-tranca', 'Trança', tex('cabelo-braid01'), { tex: true });

add('oculos', 'oculos-grau', 'Grau retangular', acc('glasses', { color: '#2a1216', w: 0.027, h: 0.0185, n: 4 }), { base: '#2a1216', tint: true });
add('oculos', 'oculos-redondo', 'Redondo de metal', acc('glasses', { metal: 'dourado', w: 0.024, h: 0.024, n: 2 }), { base: '#e8b760' });
add('oculos', 'oculos-gatinho', 'Gatinho escuro', acc('glasses', { color: '#16121c', lens: '#1a1420', dark: true, w: 0.028, h: 0.019, n: 2.8, cat: 0.007 }), { base: '#16121c', tint: true });
add('oculos', 'oculos-retro', 'Solar anos 80', acc('glasses', { color: '#ff4fa3', lens: '#48206f', dark: true, w: 0.029, h: 0.021, n: 3.4 }), { base: '#ff4fa3', tint: true });

add('brincos', 'brinco-argola', 'Argola dourada', acc('earrings', { type: 'argola', r: 0.008, t: 0.002, metal: 'dourado' }), { base: '#e8b760' });
add('brincos', 'brinco-argolao', 'Argola grande prata', acc('earrings', { type: 'argola', r: 0.015, t: 0.0013, metal: 'prata' }), { base: '#dfe2e8' });
add('brincos', 'brinco-perola', 'Pérola', acc('earrings', { type: 'ponto', pearl: true, metal: 'dourado' }), { base: '#f6efe6' });
add('brincos', 'brinco-gema', 'Pendente rosa', acc('earrings', { type: 'pendente', gem: '#ff4fa3', metal: 'prata' }), { base: '#ff4fa3' });

add('colares', 'colar-fino', 'Corrente com coração', acc('necklace', { metal: 'dourado', low: true, pendant: 'coracao' }), { base: '#e8b760' });
add('colares', 'colar-medalha', 'Medalha prata', acc('necklace', { metal: 'prata', low: true, t: 0.0012, pendant: 'disco' }), { base: '#dfe2e8' });
add('colares', 'colar-perolas', 'Pérolas', acc('necklace', { pearl: true, metal: 'prata' }), { base: '#f7efe4' });
add('colares', 'colar-choker', 'Gargantilha', acc('necklace', { metal: 'prata', t: 0.0018 }), { base: '#dfe2e8' });

add('piercings', 'piercing-argola', 'Argolinha de orelha', acc('piercing', { type: 'argolinha', side: 'L', metal: 'prata' }), { base: '#dfe2e8' });
add('piercings', 'piercing-ponto', 'Ponto de luz', acc('piercing', { type: 'stud', side: 'L', metal: 'dourado' }), { base: '#e8b760' });

add('blusas', 'raglan', 'Raglan manga longa', g('top-raglan', 'algodao', '#f4f1ee', '#1b2145'));
add('blusas', 'raglan-santa', 'Raglan estampada', g('top-raglan', 'algodao', '#f4f1ee', '#1b2145', { print: 'santa' }));
add('blusas', 'camiseta', 'Camiseta', g('top-camiseta', 'algodao', '#ffffff'));
add('blusas', 'decote', 'Blusa com decote', g('top-decote', 'cetim', '#8255e8'));
add('blusas', 'canelada', 'Canelada', g('top-canelada', 'canelado', '#17151b'));
add('blusas', 'regata', 'Regata', g('top-regata', 'algodao', '#f3e7ea'));
add('blusas', 'moletom', 'Moletom', g('top-moletom', 'moletom', '#b9a6e8'));
add('blusas', 'camisa-listrada', 'Camisa listrada', tex('camisa-listrada'), { tex: true, base: '#6b2433' });
add('blusas', 'blusa-estampada', 'Camiseta azul estampada', tex('top-estampada'), { tex: true, base: '#1f5a96' });

add('jaquetas', 'bomber', 'Bomber', g('jaqueta-bomber', 'nylon', '#48206f', '#ff4fa3'));
add('jaquetas', 'jaqueta-jeans', 'Jaqueta jeans', g('jaqueta-jeans', 'jeans', '#4d6a94'));
add('jaquetas', 'jaqueta-couro', 'Jaqueta de couro', g('jaqueta-bomber', 'couro', '#17151b', '#17151b'));

add('vestidos', 'vestido-curto', 'Vestido curto', g('vestido-curto', 'cetim', '#17151b'));
add('vestidos', 'vestido-midi', 'Vestido midi', g('vestido-midi', 'algodao', '#c23b6e'));

add('calcas', 'reta', 'Calça reta jeans', g('calca-reta', 'jeans', '#55504f'));
add('calcas', 'wide', 'Calça wide leg', g('calca-wide', 'algodao', '#d8c8b4'));
add('calcas', 'legging', 'Legging', g('calca-legging', 'nylon', '#17151b'));
add('calcas', 'skinny', 'Skinny jeans', tex('calca-skinny'), { tex: true, base: '#3d6a86' });

add('saias', 'saia-mini', 'Saia mini', g('saia-mini', 'jeans', '#3b4a66'));
add('saias', 'saia-midi', 'Saia midi', g('saia-midi', 'cetim', '#b9a6e8'));
add('saias', 'saia-lapis', 'Saia lápis', tex('saia-lapis'), { tex: true, base: '#3f4330' });

add('shorts', 'short-alfaiataria', 'Short de alfaiataria', g('shorts-alfaiataria', 'algodao', '#d8c8b4'));
add('shorts', 'short-jeans', 'Short jeans', tex('shorts-jeans'), { tex: true, base: '#5d7aa5' });

add('cintos', 'cinto', 'Cinto de couro', g('cinto', 'couro', '#17151b'));

add('bolsas', 'bolsa-mao', 'Bolsa de mão', acc('bag', { color: '#17151b' }), { base: '#17151b', tint: true });
add('bolsas', 'bolsa-mini', 'Mini bolsa', acc('bag', { color: '#ff4fa3', w: 0.13, h: 0.09, d: 0.04, metal: 'prata' }), { base: '#ff4fa3', tint: true });
add('bolsas', 'bolsa-grande', 'Bolsa grande', acc('bag', { color: '#a06a43', w: 0.23, h: 0.17, d: 0.07, drop: 0.09 }), { base: '#a06a43', tint: true });

add('pulseiras', 'pulseira-fina', 'Fina dourada', acc('bracelet', { side: 'L', metal: 'dourado' }), { base: '#e8b760' });
add('pulseiras', 'bracelete', 'Bracelete prata', acc('bracelet', { side: 'L', t: 0.0026, metal: 'prata' }), { base: '#dfe2e8' });
add('pulseiras', 'relogio', 'Relógio', acc('bracelet', { side: 'L', t: 0.0022, leather: '#17151b', metal: 'prata', watch: true }), { base: '#17151b' });

add('aneis', 'anel-fino', 'Anel fino dourado', acc('ring', { slot: 'ringL', metal: 'dourado' }), { base: '#e8b760' });
add('aneis', 'anel-prata', 'Anel prata', acc('ring', { slot: 'ringL', t: 0.0014, metal: 'prata' }), { base: '#dfe2e8' });
add('aneis', 'anel-indicador', 'Anel no indicador', acc('ring', { slot: 'indexL', t: 0.0012, metal: 'prata' }), { base: '#dfe2e8' });

add('meias', 'meia', 'Meia canelada cinza', tex('meias'), { tex: true, base: '#8d8c93' });

add('tenis', 'tenis-plataforma', 'Tênis plataforma', g('tenis-plataforma', 'borracha', '#ffffff', '#f1eeee', { fabric2: 'borracha' }));
add('tenis', 'tenis-branco', 'Tênis branco e preto', tex('tenis-branco'), { tex: true, base: '#d8d5cf' });
add('tenis', 'tenis-azul', 'Tênis azul', tex('tenis-azul'), { tex: true, base: '#3d5c9c' });
add('sapatos', 'sapato-caramelo', 'Sapato caramelo', tex('sapato-caramelo'), { tex: true, base: '#a5562a' });
add('sapatos', 'sapato-preto', 'Sapato preto', tex('sapato-preto'), { tex: true, base: '#1a181d' });
add('sandalias', 'sandalia-tiras', 'Sandália de tiras', g('sandalia-tiras', 'couro', '#17151b', '#17151b'));

export const MODELS = M;
export const MODEL = Object.fromEntries(M.map((m) => [m.id, m]));
export const modelsOf = (category) => M.filter((m) => m.category === category);
/** A cor da ficha aparece no 3D? (moldes com textura própria e joias têm cor fixa) */
export const tintable = (m) => !!m && (m.look.garment ? !m.tex : !!m.tint);

/** Molde + dados da ficha -> definição que o avatar sabe vestir. */
export function lookOf(model, piece = {}) {
  const l = structuredClone(model.look);
  if (l.garment && !model.tex) {
    if (piece.color) { l.color = piece.color; l.color2 = piece.color2 || (model.look.color2 && model.look.color2 !== model.look.color ? model.look.color2 : piece.color); }
    if (piece.material && l.fabric) l.fabric = FABRIC_OF[piece.material] ?? l.fabric;
    if (piece.pattern && !['liso', 'estampado'].includes(piece.pattern)) l.pattern = piece.pattern;
  }
  if (l.accessory && model.tint && piece.color) l.accessory.opts.color = piece.color;
  if (piece.adjust && l.accessory) Object.assign(l.accessory.opts, { adjust: piece.adjust });
  return l;
}