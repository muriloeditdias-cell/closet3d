// Materiais PBR: vidro, cabelo e tecidos procedurais.
import * as THREE from 'three';

const TEX = 'assets/textures/';
const loader = new THREE.TextureLoader();
const cache = new Map();
const pending = new Set();
export const texturesReady = () => Promise.all(pending);

export function texture(name, { srgb = true, repeat = false } = {}) {
  const key = name + srgb;
  if (!cache.has(key)) {
    let done; pending.add(new Promise((r) => { done = r; }));
    const t = loader.load(TEX + name, () => done(), undefined, () => done());
    t.flipY = false;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return cache.get(key);
}

function canvasTexture(key, w, h, draw, { srgb = false, repeat = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

// Altura -> mapa de normais, com bordas que se repetem
function normalFromHeight(key, size, height, strength) {
  return canvasTexture(key, size, size, (g) => {
    const H = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = height(x / size, y / size);
    const im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (a, b) => H[((b + size) % size) * size + ((a + size) % size)];
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      im.data[i] = (dx / l) * 127 + 128; im.data[i + 1] = (dy / l) * 127 + 128; im.data[i + 2] = (1 / l) * 127 + 128; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}

const TAU = Math.PI * 2;
const fabrics = {
  algodao: { rough: 0.92, sheen: 0.35, scale: 5, n: 0.35, h: (u, v) => Math.sin(u * TAU * 32) * Math.sin(v * TAU * 32) + Math.random() * 0.5 },
  jeans: { rough: 0.88, sheen: 0.1, scale: 4, n: 0.8, h: (u, v) => Math.sin((u + v) * TAU * 28) + Math.random() * 0.9 },
  canelado: { rough: 0.9, sheen: 0.35, scale: 2, n: 1.4, h: (u) => Math.abs(Math.sin(u * TAU * 8)) * 2.5 },
  moletom: { rough: 0.97, sheen: 0.6, scale: 3, n: 0.6, h: () => Math.random() * 1.6 },
  couro: { rough: 0.42, sheen: 0, scale: 2, n: 0.5, h: (u, v) => Math.sin(u * TAU * 9 + Math.sin(v * TAU * 5) * 2) * Math.sin(v * TAU * 11 + Math.sin(u * TAU * 7) * 2) + Math.random() * 0.3 },
  cetim: { rough: 0.34, sheen: 0.5, scale: 4, n: 0.08, h: (u) => Math.sin(u * TAU * 40) },
  nylon: { rough: 0.5, sheen: 0.3, scale: 3, n: 0.3, h: (u, v) => Math.sin(u * TAU * 50) + Math.sin(v * TAU * 50) },
  borracha: { rough: 0.6, sheen: 0, scale: 3, n: 0.1, h: () => Math.random() },
};

/** Estampas que se repetem no tecido: fundo + cor secundária. */
const patterns = {
  listrado: (g, n, c) => { g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(0, (i * n) / 4, n, n / 9); },
  poa: (g, n, c) => { g.fillStyle = c; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc((x + (y % 2 ? 0.75 : 0.25)) * (n / 4), (y + 0.5) * (n / 4), n / 22, 0, 7); g.fill(); } },
  xadrez: (g, n, c) => { g.fillStyle = c; g.globalAlpha = 0.5; for (let i = 0; i < 2; i++) { g.fillRect(0, (i * n) / 2, n, n / 5); g.fillRect((i * n) / 2, 0, n / 5, n); } g.globalAlpha = 0.85; for (let i = 0; i < 2; i++) { g.fillRect(0, (i * n) / 2 + n * 0.34, n, 4); g.fillRect((i * n) / 2 + n * 0.34, 0, 4, n); } },
  floral: (g, n, c) => { const f = (x, y, r) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, 7); g.fill(); } g.fillStyle = '#ffe36e'; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill(); }; for (const [x, y, r] of [[60, 60, 17], [185, 95, 13], [110, 180, 15], [215, 210, 18], [35, 215, 10]]) f(x, y, r); },
};
function patternMap(kind, a, b) {
  const t = canvasTexture(`p_${kind}${a}${b}`, 256, 256, (g, n) => { g.fillStyle = a; g.fillRect(0, 0, n, n); patterns[kind](g, n, b); }, { srgb: true }).clone();
  t.needsUpdate = true; return t;
}

export function fabric(type = 'algodao', color = '#ffffff', pattern = null, color2 = null) {
  const f = fabrics[type] ?? fabrics.algodao;
  const nm = normalFromHeight('n_' + type, 256, f.h, 0.5).clone();
  nm.repeat.set(f.scale, f.scale); nm.needsUpdate = true;
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: f.rough, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(f.n, f.n), side: THREE.DoubleSide,
    sheen: f.sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.25),
  });
  m.userData.ownTextures = [nm];
  if (patterns[pattern]) { m.map = patternMap(pattern, color, color2 && color2 !== color ? color2 : '#ffffff'); m.color.set('#ffffff'); m.userData.ownTextures.push(m.map);
    // Estampa projetada em volta do corpo (ladrilho de 13 cm): não depende das costuras do UV
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPat;').replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vec2( atan( vPat.x, vPat.z + 0.02 ) * 0.13, vPat.y ) / 0.13 );');
    };
  }
  return m;
}

/** Recorta o material por altura (na pose de repouso), para camadas de roupa não se atravessarem. */
export function clipY(m, lo = -9, hi = 9) {
  if (m.userData.clipY) return m.userData.clipY.value.set(lo, hi);
  const u = (m.userData.clipY = { value: new THREE.Vector2(lo, hi) }), before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); s.uniforms.uClipY = u;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBindY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindY = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBindY; uniform vec2 uClipY;').replace('#include <clipping_planes_fragment>', 'if ( vBindY < uClipY.x || vBindY > uClipY.y ) discard;\n#include <clipping_planes_fragment>');
  };
  m.customProgramCacheKey = () => key + '|clipY'; m.needsUpdate = true;
}

/** Tons do vidro escolhidos em Rosto / Configurações. */
export const GLASS = { classico: { label: 'Ciano e rosa', a: '#6bdbff', b: '#ff9edb' }, rosa: { label: 'Rosa', a: '#ff9fd0', b: '#ffd0e6' }, ciano: { label: 'Ciano', a: '#7be8ff', b: '#c9f6ff' }, lilas: { label: 'Lilás', a: '#b49bff', b: '#dccfff' } };
const glassUniforms = { uGa: { value: new THREE.Color() }, uGb: { value: new THREE.Color() } };
export function setGlass(id) { const g = GLASS[id] ?? GLASS.classico; glassUniforms.uGa.value.setStyle(g.a, THREE.LinearSRGBColorSpace); glassUniforms.uGb.value.setStyle(g.b, THREE.LinearSRGBColorSpace); }
setGlass('classico');

/** Vidro cartoon: transparente no centro, contorno luminoso rosa/ciano e brilho limpo. */
export function glass(frost = false) {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#f4edff', roughness: frost ? 0.5 : 0.07, metalness: 0, transmission: frost ? 0.45 : 1, thickness: 0.05, ior: 1.22,
    attenuationColor: new THREE.Color('#cbb6ff'), attenuationDistance: 0.6, iridescence: 0.35, iridescenceIOR: 1.3, clearcoat: frost ? 0.3 : 1, clearcoatRoughness: 0.04, envMapIntensity: 1.3,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, glassUniforms);
    s.fragmentShader = ('uniform vec3 uGa; uniform vec3 uGb;\n' + s.fragmentShader).replace('#include <opaque_fragment>', `
      float gl = pow( 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ), 2.4 );
      vec3 tint = mix( uGa, uGb, saturate( normal.x * 0.6 + 0.5 ) );
      outgoingLight = mix( outgoingLight * 1.12 + tint * 0.05, tint, 0.16 + gl * 0.7 );
      #include <opaque_fragment>`);
  };
  return m;
}

export const tattoo = (name) => new THREE.MeshStandardMaterial({ map: texture(`tattoos/${name}.png`), transparent: true, opacity: 0.88, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

export const windUniforms = { uTime: { value: 0 }, uSway: { value: 1 } };

// Sulcos finos ao longo da mecha
function hairLines() {
  const n = Array.from({ length: 256 }, () => Math.random()), t = normalFromHeight('n_hair', 256, (u) => n[Math.floor(u * 64) % 64] * 1.6 + Math.sin(u * TAU * 16) * 0.6, 0.5);
  return t;
}

export function hair(color = '#17120f', map = null) {
  const m = new THREE.MeshPhysicalMaterial({
    ...(map ? { map: texture(map), alphaTest: 0.3, alphaToCoverage: true } : { normalMap: hairLines(), normalScale: new THREE.Vector2(0.18, 0.18) }),
    color: map ? '#ffffff' : color, roughness: 0.48, side: THREE.DoubleSide, sheen: 0.25, sheenColor: new THREE.Color('#7a5c86'), sheenRoughness: 0.5, specularIntensity: 0.55, envMapIntensity: 1,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, windUniforms);
    s.vertexShader = 'uniform float uTime; uniform float uSway;\n' + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      float hk = smoothstep( 1.42, 0.95, position.y ) * uSway;
      transformed.x += sin( uTime * 0.9 + position.y * 5.0 + position.x * 9.0 ) * 0.007 * hk;
      transformed.z += ( sin( uTime * 1.2 + position.y * 4.0 + position.x * 12.0 ) * 0.5 + 0.5 ) * sign( position.z ) * 0.006 * hk;`);
  };
  return m;
}

export const metal = (c = 'prata') => new THREE.MeshPhysicalMaterial({ color: { prata: '#dfe2e8', dourado: '#e8b760', rose: '#e5a08c', preto: '#22222a' }[c] ?? c, metalness: 1, roughness: 0.18 });

/** Estampas desenhadas em canvas. */
export function jeansDetail(back) {
  const t = canvasTexture('jeans' + back, 1536, 1024, (g, W, H) => {
    const px = W / 3.6, X = (x) => W / 2 + x * px, Y = (y) => H / 2 - (y - 0.35) * px;
    const st = (f, dark) => { g.setLineDash([]); g.strokeStyle = 'rgba(15,12,14,.75)'; g.lineWidth = 9; g.beginPath(); f(); g.stroke(); if (!dark) { g.setLineDash([11, 6]); g.strokeStyle = '#b98f5f'; g.lineWidth = 3.4; for (const d of [-9, 9]) { g.save(); g.translate(0, d); g.beginPath(); f(); g.stroke(); g.restore(); } } };
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, Y(1.5), W, Y(1.14) - Y(1.5));
    st(() => { g.moveTo(0, Y(1.14)); g.lineTo(W, Y(1.14)); });
    for (const x of back ? [-0.95, 0, 0.95] : [-0.62, 0.62]) { g.fillStyle = 'rgba(20,16,18,.55)'; g.fillRect(X(x) - 20, Y(1.5), 40, Y(1.06) - Y(1.5)); }
    if (back) {
      st(() => { g.moveTo(0, Y(0.95)); g.quadraticCurveTo(X(0), Y(0.35), W, Y(0.95)); }); st(() => { g.moveTo(X(0), Y(0.64)); g.lineTo(X(0), Y(-0.75)); });
      for (const s of [-1, 1]) st(() => { const x = X(s * 0.72), w = 0.36 * px; g.moveTo(x - w, Y(0.42)); g.lineTo(x + w, Y(0.42)); g.lineTo(x + w * 0.9, Y(-0.3)); g.lineTo(x, Y(-0.44)); g.lineTo(x - w * 0.9, Y(-0.3)); g.closePath(); });
    } else {
      st(() => { g.moveTo(X(0), Y(1.14)); g.lineTo(X(0), Y(-0.7)); }); st(() => { g.moveTo(X(0.2), Y(1.14)); g.lineTo(X(0.2), Y(0.35)); g.quadraticCurveTo(X(0.18), Y(0.08), X(0), Y(0.02)); });
      for (const s of [-1, 1]) st(() => { g.moveTo(X(s * 0.55), Y(1.14)); g.quadraticCurveTo(X(s * 0.68), Y(0.62), X(s * 1.4), Y(0.55)); });
      g.fillStyle = '#c9a56c'; g.beginPath(); g.arc(X(0.02), Y(1.31), 17, 0, TAU); g.fill();
    }
  }, { srgb: true, repeat: false });
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.08, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}

export function laces() {
  const t = canvasTexture('laces', 256, 512, (g, W, H) => {
    g.strokeStyle = 'rgba(120,112,128,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(18, H * 0.62); g.quadraticCurveTo(W / 2, H * 0.78, W - 18, H * 0.62); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * 46, 0); g.lineTo(W / 2 + s * 40, H * 0.58); g.stroke(); }
    for (let i = 0; i < 5; i++) { const y = 40 + i * 54; g.lineCap = 'round'; g.strokeStyle = 'rgba(110,100,120,.6)'; g.lineWidth = 19; g.beginPath(); g.moveTo(W / 2 - 50, y + 4); g.lineTo(W / 2 + 50, y + 4); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.moveTo(W / 2 - 50, y); g.lineTo(W / 2 + 50, y); g.stroke(); }
  }, { srgb: true, repeat: false });
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}

export function print(name) {
  const t = canvasTexture('print_' + name, 1024, 614, (g, W, H) => {
    g.fillStyle = g.strokeStyle = '#1b2145'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const arc = (txt, cx, cy, r, span) => [...txt].forEach((ch, i) => { const a = -Math.PI / 2 + (i / (txt.length - 1) - 0.5) * span; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); });
    if (name === 'santa') {
      g.font = '700 104px "Arial Narrow", Arial, sans-serif'; arc('SANTA MONICA', W / 2, 760, 650, 1.28);
      g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, 345, 105, 84, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(W / 2, 345, 76, 58, 0, 0, TAU); g.fill();
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.9 - i * 0.24; g.beginPath(); g.ellipse(W / 2 + s * Math.cos(a) * 150, 345 + Math.sin(a) * 112, 21, 8, s * (a + 1), 0, TAU); g.fill(); }
      g.font = '700 86px "Arial Narrow", Arial, sans-serif'; g.fillText('SPORT WEAR', W / 2, 545);
    }
  }, { srgb: true, repeat: false });
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}

export function disposeMaterial(m) {
  for (const x of [m].flat()) { x.userData.ownTextures?.forEach((t) => t.dispose()); x.dispose(); }
}
