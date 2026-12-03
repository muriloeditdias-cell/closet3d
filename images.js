// Fotos: reduz antes de salvar e mede a cor dominante (cálculo de pixels, não é IA).
export async function shrink(file, max = 1280) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error(`Não consegui abrir "${file.name}". Use JPG, PNG ou WebP.`); });
  const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('Falha ao preparar a foto'))), 'image/jpeg', 0.86));
}
export const toDataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/** Cor mais frequente no centro da foto, ignorando a cor de fundo medida nas bordas. */
export async function dominantColor(blob) {
  const b = await createImageBitmap(blob), n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, n, n); b.close();
  const d = g.getImageData(0, 0, n, n).data, edge = [0, 0, 0]; let e = 0;
  const at = (x, y) => [d[(y * n + x) * 4], d[(y * n + x) * 4 + 1], d[(y * n + x) * 4 + 2]];
  for (let i = 0; i < n; i++) for (const p of [at(i, 0), at(i, n - 1), at(0, i), at(n - 1, i)]) { p.forEach((v, k) => (edge[k] += v)); e++; }
  edge.forEach((v, k) => (edge[k] = v / e));
  const bins = new Map();
  for (let y = 12; y < 52; y++) for (let x = 14; x < 50; x++) {
    const p = at(x, y); const far = Math.hypot(...p.map((v, k) => v - edge[k])) > 45;
    const key = p.map((v) => v >> 5).join(), o = bins.get(key) ?? { n: 0, s: [0, 0, 0] }; const w = far ? 3 : 1;
    o.n += w; p.forEach((v, k) => (o.s[k] += v * w)); bins.set(key, o);
  }
  const top = [...bins.values()].sort((a, z) => z.n - a.n)[0];
  return '#' + top.s.map((v) => Math.round(v / top.n).toString(16).padStart(2, '0')).join('');
}