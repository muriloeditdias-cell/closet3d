// Estilização cartoon: deformação única aplicada a corpo, ossos, roupas, cabelo e encaixes.
// Entrada e saída em decímetros, no espaço da malha base. Compartilhado entre pipeline e navegador.
export const STYLE = {
  head: 1.52, headPivot: [0, 5.95, 0.2], // cabeça maior, sem chegar ao chibi
  legs: 0.86, legTop: -0.6, legBottom: -7.25, // pernas mais curtas
  shoulder: 0.84, waist: 0.88,
};
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function warp([x, y, z], S = STYLE) {
  // Queixo mais delicado
  if (z > -0.1) x *= 1 - 0.05 * sm(5.6, 6, y) * (1 - sm(6.1, 6.75, y)) * sm(-0.1, 0.5, z);
  // Rosto mais curto entre olhos e queixo
  if (y > 5.5 && y < 6.8) y += 0.05 * sm(5.5, 6.05, y) * (1 - sm(6.1, 6.75, y)) * sm(0, 0.6, z);
  // Cabeça
  const h = 1 + (S.head - 1) * (S.hair ? 0.6 * sm(1.2, 5, y) + 0.4 * sm(4.6, 6.25, y) : sm(5.77 - 0.3 * sm(0.7, 1.05, z), 6.25 - 0.37 * sm(0.7, 1.05, z), y)); // pescoço continua fino; o cabelo desce sem degrau
  if (h > 1) { const c = S.headPivot; x = x * h; z = c[2] + (z - c[2]) * h; y = y > c[1] ? c[1] + (y - c[1]) * S.head : y; }
  // Ombros mais estreitos e cintura suave
  const ax = Math.abs(x), arm = (S.hair ? 0 : 1) * sm(1.3, 1.75, ax) * sm(0.2, 0.9, y), up = Math.max(sm(2.2, 4.2, y), arm) * (1 - sm(5.1, 5.6, y));
  x -= Math.sign(x) * up * Math.min(ax, 1.5) * (1 - S.shoulder);
  if (ax < 1.7) x *= 1 - (1 - S.waist) * sm(0.6, 1.9, y) * (1 - sm(2, 3.2, y));
  // Pernas
  if (y < S.legTop && ax < 2.6) y = S.legTop + (Math.max(y, S.legBottom) - S.legTop) * S.legs + Math.min(0, y - S.legBottom);
  return [x, y, z];
}
const FLOOR0 = -8.19;
/** Ponto em metros no espaço original (chão = 0) -> metros no avatar estilizado. */
export function styled([x, y, z]) { const f = warp([0, FLOOR0, 0])[1], p = warp([x * 10, y * 10 + FLOOR0, z * 10]); return [p[0] / 10, (p[1] - f) / 10, p[2] / 10]; }
export const DROP = styled([0, 1.2, 0])[1] - 1.2; // quanto o tronco desceu
