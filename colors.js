// Teoria de cores simples e explicável.
export function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, c: d };
}
export const isNeutral = (hex) => { const { l, c, h } = hsl(hex); return c < 0.14 || l < 0.14 || l > 0.93 || (h > 18 && h < 55 && c < 0.24); };
export function colorName(hex) {
  const { h, l, c } = hsl(hex);
  if (l < 0.13) return 'preto'; if (l > 0.9 && c < 0.14) return 'branco';
  if (c < 0.09) return l < 0.4 ? 'grafite' : 'cinza';
  if (h > 15 && h < 55 && c < 0.3) return l > 0.65 ? 'bege' : 'marrom';
  if (h > 32 && h < 48 && l > 0.5 && l < 0.75) return 'dourado';
  if (h > 10 && h < 42 && l < 0.45) return 'marrom';
  if (h < 12 || h >= 350) return l > 0.72 ? 'rosa claro' : l < 0.3 ? 'vinho' : 'vermelho';
  if (h < 42) return 'laranja'; if (h < 68) return 'amarelo'; if (h < 165) return 'verde'; if (h < 198) return 'ciano';
  if (h < 248) return l < 0.28 ? 'azul-marinho' : l > 0.72 ? 'azul claro' : 'azul';
  if (h < 290) return l > 0.66 ? 'lavanda' : 'roxo';
  return l > 0.76 ? 'rosa claro' : 'rosa';
}
/** Avalia as cores das peças principais -> { score 0..100, text } */
export function harmony(colors) {
  const vivid = colors.filter((c) => !isNeutral(c)), names = [...new Set(colors.map(colorName))], list = names.join(', ').replace(/, ([^,]*)$/, ' e $1');
  if (!vivid.length) return { score: names.length > 1 ? 88 : 80, text: `Base neutra (${list}): tudo conversa entre si${names.length > 1 ? ' e o contraste vem do claro com o escuro' : ', com efeito monocromático'}.` };
  if (vivid.length === 1) return { score: 94, text: `Uma cor de destaque (${colorName(vivid[0])}) apoiada em neutros: ${list}.` };
  let gap = 0; const hs = vivid.map((c) => hsl(c).h);
  for (const a of hs) for (const b of hs) { const d = Math.abs(a - b); gap = Math.max(gap, Math.min(d, 360 - d)); }
  if (gap < 25) return { score: 92, text: `Tom sobre tom: ${list} ficam na mesma família.` };
  if (gap < 65) return { score: 84, text: `Cores vizinhas no círculo cromático (${list}), combinação suave.` };
  if (gap > 145) return { score: vivid.length === 2 ? 76 : 60, text: `Cores opostas (${list}): contraste forte e proposital.` };
  return { score: vivid.length > 2 ? 46 : 60, text: `Mistura ousada de ${list}; pede acessórios discretos.` };
}