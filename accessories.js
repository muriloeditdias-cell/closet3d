// Acessórios procedurais, presos a ossos por pontos de encaixe medidos na malha (sockets.json).
import * as THREE from 'three';
import { metal, fabric } from './materials.js';

const V = (a) => new THREE.Vector3(...a);
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
const tube = (pts, r, m, closed = false, seg = 96) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 10, closed), m);

/** Contorno medido no corpo -> tubo levemente afastado da pele. */
function loopTube(loop, gap, r, m, shape = (p) => p) {
  const pts = loop.map(V), c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
  const out = pts.map((p) => shape(p.clone().add(p.clone().sub(c).setLength(gap + r)), c));
  return tube(out, r, m, true, 140);
}

function glasses(S, o) {
  const g = new THREE.Group(), fm = o.metal ? metal(o.metal) : new THREE.MeshPhysicalMaterial({ color: o.color ?? '#2a1216', roughness: 0.22, clearcoat: 1 });
  const lens = new THREE.MeshPhysicalMaterial({ color: o.lens ?? '#ffffff', transparent: true, opacity: o.dark ? 0.86 : 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const z = S.bridge[2] + 0.004, y = S.eyeL[1] - 0.003, K = S.eyeL[0] / 0.0289, w = (o.w ?? 0.0262) * K, h = (o.h ?? 0.0205) * K, n = o.n ?? 3, r = (o.metal ? 0.0011 : 0.0021) * K;
  for (const s of [1, -1]) {
    const cx = s * 0.0325 * K, pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a);
      const x = Math.sign(c) * Math.abs(c) ** (2 / n) * w, yy = Math.sign(k) * Math.abs(k) ** (2 / n) * h;
      const up = o.cat && x * s > 0 && yy > 0 ? (x * s / w) ** 2 * o.cat * K : 0, px = cx + x * (1 + (yy / h) * 0.05);
      pts.push(new THREE.Vector3(px, y + yy + up, z - Math.max(0, Math.abs(px) - 0.018 * K) ** 2 * (4.4 / K)));
    }
    g.add(tube(pts, r, fm, true, 80));
    const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(40), pos = [], idx = [];
    pos.push(c.x, c.y, c.z); pts.forEach((p, i) => { pos.push(p.x, p.y, p.z); idx.push(0, 1 + i, 1 + ((i + 1) % 40)); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setIndex(idx); lg.computeVertexNormals();
    const l = new THREE.Mesh(lg, lens); l.renderOrder = 5; g.add(l);
    const out = pts.reduce((a, p) => (p.x * s > a.x * s ? p : a)), ex = s * (S.templeX - 0.012);
    g.add(tube([new THREE.Vector3(out.x, y + h * 0.5, out.z), new THREE.Vector3(ex, y + h * 0.5, out.z - 0.025), new THREE.Vector3(ex, y + 0.006, 0.045), new THREE.Vector3(ex * 0.96, y - 0.02, 0.018)], r * 0.95, fm, false, 40));
  }
  g.add(tube([new THREE.Vector3(-0.0075 * K, y + 0.004, z), new THREE.Vector3(0, y + 0.0075, z + 0.002), new THREE.Vector3(0.0075 * K, y + 0.004, z)], r, fm, false, 16));
  // Ajuste fino escolhido no provador: altura, distância e tamanho
  const a = o.adjust ?? {}, k = a.scale ?? 1, wrap = new THREE.Group().add(g);
  g.scale.set(k, k, 1); g.position.set(0, y * (1 - k) + (a.y ?? 0), a.z ?? 0);
  return [['head', wrap]];
}

/** Transparente só no nome: assim o vidro do rosto não refrata o brinco do outro lado. */
const clean = (g) => g.traverse((x) => { if (x.isMesh) x.material.transparent = true; });
function earrings(S, o) {
  const out = [];
  if (o.r) o = { ...o, r: o.r * 1.4, t: o.t * 1.4 };
  for (const [k, s] of [['earL', 1], ['earR', -1]]) {
    const g = new THREE.Group(), m = metal(o.metal), p = V(S[k]);
    if (o.type === 'argola') { const t = mesh(new THREE.TorusGeometry(o.r, o.t, 14, 48), m); t.position.copy(p).add(new THREE.Vector3(s * 0.001, -o.r * 0.85, 0)); t.rotation.y = Math.PI / 2 - s * 0.35; g.add(t); }
    if (o.type === 'ponto') { const t = mesh(new THREE.SphereGeometry(0.0032, 24, 16), new THREE.MeshPhysicalMaterial({ color: o.pearl ? '#f6efe6' : '#eef4ff', roughness: 0.08, clearcoat: 1, metalness: o.pearl ? 0 : 0.6, iridescence: 0.6 })); t.position.copy(p).x += s * 0.003; g.add(t); }
    if (o.type === 'pendente') {
      const c = mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.024, 8), m); c.position.copy(p); c.position.y -= 0.013; c.position.x += s * 0.004;
      const star = mesh(new THREE.OctahedronGeometry(0.006), new THREE.MeshPhysicalMaterial({ color: o.gem ?? '#ff4fa3', roughness: 0.05, clearcoat: 1 })); star.position.copy(c.position); star.position.y -= 0.017; star.scale.set(0.7, 1.4, 0.5); g.add(c, star);
    }
    clean(g); out.push(['head', g]);
  }
  return out;
}

function necklace(S, o) {
  const m = metal(o.metal), g = new THREE.Group(), loop = S[o.low ? 'neckLow' : 'neckHigh'].filter((_, i) => i % (o.low ? 6 : 1) === 0); m.roughness = 0.32;
  const r = o.t ?? 0.0009; let front = null;
  const t = loopTube(loop, o.low ? 0.005 : 0.0025, r, m, (p) => { if (!front || p.z > front.z) front = p.clone(); return p; });
  if (o.pearl) { const pm = new THREE.MeshPhysicalMaterial({ color: '#f7efe4', roughness: 0.15, clearcoat: 1, iridescence: 0.4 }), n = 62, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0031, 16, 12), pm, n), cv = t.geometry.parameters.path, mt = new THREE.Matrix4(); for (let i = 0; i < n; i++) im.setMatrixAt(i, mt.setPosition(cv.getPointAt(i / n))); g.add(im); } else g.add(t);
  if (o.pendant) { const c = mesh(o.pendant === 'coracao' ? heart(0.0055) : new THREE.CylinderGeometry(0.006, 0.006, 0.0012, 32).rotateX(Math.PI / 2), m); c.position.copy(front); c.position.y -= 0.007; c.position.z += 0.002; c.rotation.x = -0.2; g.add(c); }
  return [[o.low ? 'spine01' : 'neck01', g]];
}
function heart(s) {
  const h = new THREE.Shape(); h.moveTo(0, -s); h.bezierCurveTo(-s * 1.6, 0, -s * 0.9, s * 1.2, 0, s * 0.4); h.bezierCurveTo(s * 0.9, s * 1.2, s * 1.6, 0, 0, -s);
  return new THREE.ExtrudeGeometry(h, { depth: s * 0.2, bevelSize: s * 0.12, bevelThickness: s * 0.12, bevelSegments: 4 });
}

const bracelet = (S, o) => [['lowerarm02_' + (o.side ?? 'L'), (() => {
  const g = new THREE.Group(), loop = S['wrist' + (o.side ?? 'L')];
  g.add(loopTube(loop, 0.0015, o.t ?? 0.0012, o.leather ? fabric('couro', o.leather) : metal(o.metal)));
  if (o.watch) { const ps = loop.map(V), c = ps.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(ps.length), top = ps.reduce((a, p) => (p.x * (o.side === 'R' ? -1 : 1) + p.z * 0.3 > a.x * (o.side === 'R' ? -1 : 1) + a.z * 0.3 ? p : a)); const d = top.clone().sub(c).normalize(); const w = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 40), metal(o.metal)); w.position.copy(top).addScaledVector(d, 0.004); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); const f = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.0062, 40), new THREE.MeshPhysicalMaterial({ color: '#171026', roughness: 0.05, clearcoat: 1 })); f.position.y = 0.0004; w.add(f); g.add(w); }
  return g;
})()]];
const ring = (S, o) => { const g = new THREE.Group(); g.add(loopTube(S[o.slot], 0.0002, o.t ?? 0.0009, metal(o.metal))); return [[{ ringL: 'finger4-1_L', ringR: 'finger4-1_R', indexL: 'finger2-1_L' }[o.slot], g]]; };

/** Piercings de orelha (o boneco de vidro não tem nariz nem boca). */
function piercing(S, o) {
  const g = new THREE.Group(), m = metal(o.metal), e = V(S[o.side === 'R' ? 'helixR' : 'helixL']), s = o.side === 'R' ? -1 : 1;
  const p = o.type === 'argolinha' ? mesh(new THREE.TorusGeometry(0.008, 0.0014, 12, 40), m) : mesh(new THREE.SphereGeometry(0.004, 20, 16), m);
  p.position.copy(e); p.material.transparent = true; if (o.type === 'argolinha') p.rotation.y = 0.3 * s; g.add(p);
  return [['head', g]];
}
/** Bolsa de mão: o grupo nasce nos dedos e o avatar o mantém na vertical. */
function bag(S, o) {
  const g = new THREE.Group(), m = fabric('couro', o.color);
  const w = o.w ?? 0.17, h = o.h ?? 0.12, d = o.d ?? 0.055, drop = o.drop ?? 0.07, r = o.r ?? 0.03, c = new THREE.Vector3(0.012, -0.012 - drop - h / 2, 0);
  const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2 - 0.01, h / 2); s.lineTo(-w / 2 + 0.01, h / 2); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const body = mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 5 }).translate(0, 0, -d / 2).rotateY(Math.PI / 2), m); body.position.copy(c);
  const flap = mesh(new THREE.BoxGeometry(0.004, h * 0.5, w * 0.86), m); flap.position.copy(c).add(new THREE.Vector3(d / 2 + 0.01, h * 0.24, 0));
  const clasp = mesh(new THREE.BoxGeometry(0.006, 0.016, 0.026), metal(o.metal ?? 'dourado')); clasp.position.copy(c).add(new THREE.Vector3(d / 2 + 0.013, 0.004, 0));
  const strap = [[h / 2, w / 2 - 0.02], [h / 2 + drop * 0.7, w * 0.3], [h / 2 + drop, 0], [h / 2 + drop * 0.7, -w * 0.3], [h / 2, -w / 2 + 0.02]].map(([y, z]) => c.clone().add(new THREE.Vector3(0, y, z)));
  g.add(body, flap, clasp, tube(strap, 0.0042, m)); g.userData.hang = true;
  return [['finger3-1_L', g]];
}
const builders = { glasses, earrings, necklace, bracelet, ring, piercing, bag };
/** -> [[nomeDoOsso, Group em coordenadas do modelo]] */
export const buildAccessory = (def, sockets) => builders[def.kind](sockets, def.opts ?? {});
