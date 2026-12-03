// Animação: poses por cinemática inversa -> AnimationClip -> AnimationMixer, com respiração e movimento de cabeça.
import * as THREE from 'three';
import { DROP } from './style.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const basis = (a, n) => { const x = a.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
export const GESTURES = {
  coracao: { label: 'Coração', icon: 'heart' }, beijo: { label: 'Beijo', icon: 'kiss' }, risada: { label: 'Risada', icon: 'laugh' },
  acenar: { label: 'Acenar', icon: 'wave' }, pose: { label: 'Pose', icon: 'star' }, paz: { label: 'Paz e amor', icon: 'peace' }, comemorar: { label: 'Comemorar', icon: 'party' }, surpresa: { label: 'Surpresa', icon: 'spark' }, pensativa: { label: 'Pensativa', icon: 'think' },
};

export class Animator {
  constructor(avatar) {
    this.a = avatar; this.mixer = new THREE.AnimationMixer(avatar.root);
    this.rest = {}; avatar.skeleton.bones.forEach((b) => { this.rest[b.name] = V(0, 0, 0).setFromMatrixPosition(avatar.bindInverse[b.name].clone().invert()); });
    this.enabled = true; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.gaze = { x: 0, y: 0 }; this.look = { x: 0, y: 0 };
    this.#buildClips();
    this.idle = this.mixer.clipAction(this.clips.idle); this.idle.play();
    this.mixer.addEventListener('finished', (e) => { this.idle.reset().play(); e.action.crossFadeTo(this.idle, 0.6, false); this.current = null; });
  }

  // Braço por IK de dois ossos. hand: posição do punho; elbow: direção do cotovelo; dir/palm: orientação da mão
  #arm(s, { hand, elbow, dir, palm, curl = 0.18, thumb = 0.15, fingers = {} }) {
    const R = this.rest, k = (n) => R[`${n}_${s}`], S = k('upperarm01'), E = k('lowerarm01'), W = k('wrist');
    const l1 = E.distanceTo(S), l2 = W.distanceTo(E), T = hand.clone().add(V(0, DROP, 0)).sub(S), d = Math.min(T.length(), (l1 + l2) * 0.998), u = T.clone().normalize();
    const pole = elbow.clone().addScaledVector(u, -elbow.dot(u)).normalize(), ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const up = u.clone().multiplyScalar(ca).addScaledVector(pole, sa), E2 = S.clone().addScaledVector(up, l1), fo = S.clone().addScaledVector(u, d).sub(E2).normalize();
    const u0 = E.clone().sub(S), f0 = W.clone().sub(E), n0 = u0.clone().cross(f0).normalize(), n1 = up.clone().cross(fo).normalize();
    const qU = basis(up, n1).multiply(basis(u0, n0).invert()), qF = basis(fo, n1).multiply(basis(f0, n0).invert());
    const h0 = k('finger3-1').clone().sub(W), p0 = k('finger2-1').clone().sub(W).cross(k('finger5-1').clone().sub(W)).multiplyScalar(s === 'L' ? -1 : 1).normalize();
    const dirW = dir ?? fo, palmW = palm ?? p0.clone().applyQuaternion(qF);
    const qW = basis(dirW, palmW).multiply(basis(h0, p0).invert()), local = qF.clone().invert().multiply(qW);
    // metade da torção vai para o antebraço, evitando o punho "espremido"
    const ax = f0.clone().normalize(), pr = ax.clone().multiplyScalar(V(local.x, local.y, local.z).dot(ax)), tw = new THREE.Quaternion(pr.x, pr.y, pr.z, local.w).normalize();
    if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
    const half = new THREE.Quaternion().slerp(tw, 0.55);
    const sh = new THREE.Quaternion().slerp(qU, 0.22); // divide a rotação com o ombro
    const o = { [`shoulder01_${s}`]: sh, [`upperarm01_${s}`]: sh.clone().invert().multiply(qU), [`lowerarm01_${s}`]: qU.clone().invert().multiply(qF), [`lowerarm02_${s}`]: half, [`wrist_${s}`]: half.clone().invert().multiply(local) };
    for (let f = 2; f <= 5; f++) {
      const c = fingers[f] ?? curl, fd = k(`finger${f}-2`).clone().sub(k(`finger${f}-1`)).normalize(), axis = fd.clone().cross(p0).normalize();
      for (let j = 1; j <= 3; j++) o[`finger${f}-${j}_${s}`] = new THREE.Quaternion().setFromAxisAngle(axis, c * (j === 1 ? 0.8 : 1.1));
    }
    const td = k('finger1-2').clone().sub(k('finger1-1')).normalize(), ta = td.clone().cross(p0).normalize();
    for (let j = 1; j <= 3; j++) o[`finger1-${j}_${s}`] = new THREE.Quaternion().setFromAxisAngle(ta, thumb * (j === 1 ? 0.6 : 1));
    return o;
  }

  #buildClips() {
    const st = 1; // lado esquerdo dela = +x
    const down = (s, dx = 0, dz = 0) => { const k = s === 'L' ? 1 : -1; return this.#arm(s, { hand: V(k * (0.262 + dx), 0.85, 0.03 + dz), elbow: V(k * 0.5, 0, -1), dir: V(k * 0.02, -1, 0.1), palm: V(-k, 0, -0.12), curl: 0.28, thumb: 0.1 }); };
    const legs = (w = 0) => ({ upperleg01_L: Q(0, 0.06, -0.085 + w), upperleg01_R: Q(0, -0.06, 0.085 + w), foot_L: Q(0, 0.06, 0.08 - w), foot_R: Q(0, -0.06, -0.08 - w), spine05: Q(0, 0, -w * 0.7), spine03: Q(0, 0, w * 0.7) });
    const body = (o = {}) => ({ spine03: Q(), spine02: Q(), spine01: Q(), neck01: Q(), head: Q(), clavicle_L: Q(), clavicle_R: Q(), root: Q(), ...legs(), ...o });
    const base = { ...body(), ...down('L'), ...down('R') };
    const lean = { ...body({ ...legs(0.018), head: Q(0.02, 0.05, 0.045), spine02: Q(0, 0.03, 0) }), ...down('L', 0.006, 0.02), ...down('R', 0.004, -0.01) };
    const lean2 = { ...body({ ...legs(-0.016), head: Q(0, -0.06, -0.03), spine02: Q(0, -0.03, 0) }), ...down('L', 0, -0.01), ...down('R', 0.008, 0.025) };
    const arms = (l, r, o) => ({ ...body(o), ...(l ? this.#arm('L', l) : down('L')), ...(r ? this.#arm('R', r) : down('R')) });
    const heart = (y = 1.155, w = 0) => { const h = (k) => ({ hand: V(k * (0.083 + w), y, 0.265), elbow: V(k, -0.75, -0.1), dir: V(-k * 0.35, 0.94, 0.05), palm: V(-k * 0.9, -0.35, 0.05), curl: 0.62, thumb: 0.45 }); return arms(h(1), h(-1), { head: Q(0.02, 0, 0.09) }); };
    const kissR = (z, y, dir, palm) => arms(null, { hand: V(-0.035 - z * 0.1, y + 0.012, 0.245 + z * 0.8), elbow: V(-1, -0.9, 0), dir, palm, curl: 0.12 }, { head: Q(0.04 - z * 0.2, 0.02, -0.06) });
    const waveR = (t) => arms(null, { hand: V(-0.34 - t * 0.03, 1.43, 0.12), elbow: V(-0.6, -1, -0.1), dir: V(-t * 0.5, 1, 0), palm: V(0, 0.05, 1), curl: 0.08 }, { head: Q(0, 0, -0.07) });
    const hip = { hand: V(0.222, 0.965, 0.075), elbow: V(1, 0.1, -0.5), dir: V(-0.5, -0.5, 0.7), palm: V(-0.9, 0, -0.5), curl: 0.3 };
    const peace = { hand: V(-0.2, 1.335, 0.2), elbow: V(-0.6, -1, -0.2), dir: V(-0.12, 1, 0.05), palm: V(0.1, 0, 1), curl: 1.35, thumb: 0.7, fingers: { 2: 0.03, 3: 0.03 } };
    const joy = (y) => { const h = (k) => ({ hand: V(k * 0.31, y, 0.1), elbow: V(k, -0.5, 0), dir: V(k * 0.15, 1, 0), palm: V(-k * 0.4, 0, 1), curl: 0.15 }); return arms(h(1), h(-1), { head: Q(-0.08, 0, 0), spine02: Q(-0.05, 0, 0) }); };
    const think = arms(null, { hand: V(-0.052, 1.268, 0.25), elbow: V(-0.6, -1, 0), dir: V(0.25, 1, -0.05), palm: V(0.4, 0.1, -1), curl: 1.2, thumb: 0.4, fingers: { 2: 0.15 } }, { head: Q(-0.03, -0.14, 0.09) });
    const giggle = (k) => arms(null, { hand: V(-0.06, 1.29, 0.245), elbow: V(-1, -0.9, 0), dir: V(0.25, 1, -0.1), palm: V(0.2, 0.1, -1), curl: 0.35 }, { head: Q(0.1 + k, 0, 0.07), spine02: Q(0.05 + k, 0, 0) });
    // Entre as poses, interpola com aceleração suave (trilhas de quaternion são lineares)
    const C = (name, keys) => {
      const frames = [];
      keys.forEach(([t1, p1], i) => {
        if (!i) { frames.push([t1, p1]); return; }
        const [t0, p0] = keys[i - 1], n = Math.max(3, Math.min(8, Math.ceil((t1 - t0) / 0.12)));
        for (let k = 1; k <= n; k++) { const x = k / n, e = x * x * (3 - 2 * x), o = {}; for (const b of new Set([...Object.keys(p0), ...Object.keys(p1)])) o[b] = (p0[b] ?? Q()).clone().slerp(p1[b] ?? Q(), e); frames.push([t0 + (t1 - t0) * x, o]); }
      });
      const names = new Set(frames.flatMap(([, p]) => Object.keys(p)));
      return new THREE.AnimationClip(name, frames.at(-1)[0], [...names].map((b) => {
        const v = [], prev = new THREE.Quaternion();
        frames.forEach(([, p]) => { const q = (p[b] ?? Q()).clone(); if (q.dot(prev) < 0) q.set(-q.x, -q.y, -q.z, -q.w); prev.copy(q); v.push(q.x, q.y, q.z, q.w); });
        return new THREE.QuaternionKeyframeTrack(b + '.quaternion', frames.map((f) => f[0]), v);
      }));
    };
    this.clips = {
      idle: C('idle', [[0, base], [3.5, lean], [7.5, lean], [11, base], [14, lean2], [18, lean2], [21, base]]),
      coracao: C('coracao', [[0, base], [0.9, heart()], [1.5, heart(1.165, 0.004)], [2.1, heart()], [2.8, heart(1.165)], [3.7, base]]),
      beijo: C('beijo', [[0, base], [0.8, kissR(0, 1.295, V(0.1, 1, 0.05), V(0.1, 0.1, -1))], [1.4, kissR(0, 1.295, V(0.1, 1, 0.05), V(0.1, 0.1, -1))], [2, kissR(0.2, 1.3, V(0, 0.35, 1), V(0.1, 1, -0.3))], [2.5, kissR(0.2, 1.3, V(0, 0.3, 1), V(0.1, 1, -0.3))], [3.4, base]]),
      risada: C('risada', [[0, base], [0.7, giggle(0)], [1, giggle(0.03)], [1.3, giggle(0)], [1.6, giggle(0.03)], [1.9, giggle(0)], [2.3, giggle(0.02)], [3.2, base]]),
      acenar: C('acenar', [[0, base], [0.7, waveR(0)], [1, waveR(0.8)], [1.35, waveR(-0.5)], [1.7, waveR(0.8)], [2.05, waveR(-0.5)], [2.4, waveR(0.3)], [3.2, base]]),
      pose: C('pose', [[0, base], [0.9, arms(hip, null, { ...legs(0.03), head: Q(0.02, 0.16, 0.08), spine02: Q(0, -0.1, 0) })], [3.2, arms(hip, null, { ...legs(0.03), head: Q(0, 0.12, 0.1), spine02: Q(0, -0.1, 0) })], [4.1, base]]),
      paz: C('paz', [[0, base], [0.8, arms(null, peace, { head: Q(0, 0, -0.1) })], [2.6, arms(null, peace, { head: Q(0, 0.05, -0.12) })], [3.4, base]]),
      surpresa: C('surpresa', [[0, base], [0.35, { ...base, head: Q(-0.07, 0, 0), spine02: Q(-0.04, 0, 0) }], [2, { ...base, head: Q(-0.06, 0, 0.03), spine02: Q(-0.04, 0, 0) }], [2.8, base]]),
      pensativa: C('pensativa', [[0, base], [0.9, think], [3, think], [3.9, base]]),
      comemorar: C('comemorar', [[0, base], [0.6, joy(1.5)], [0.95, joy(1.42)], [1.3, joy(1.52)], [1.65, joy(1.42)], [2, joy(1.5)], [2.9, base]]),
    };
  }

  play(id) {
    const clip = this.clips[id]; if (!clip || !this.enabled) return false;
    if (this.current) this.current.stop();
    const act = this.mixer.clipAction(clip); act.reset().setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play();
    this.idle.crossFadeTo(act, 0.25, false); this.current = act; this.started = 0; this.gesture = id;
    return true;
  }
  /** Congela um instante de um gesto (ficha da personagem). "null" volta ao normal. */
  freeze(clip, time = 0) {
    this.mixer.stopAllAction(); this.current = null; this.pure = null; this.frozen = clip !== null;
    if (!this.frozen) { this.idle.reset().play(); return; }
    const a = this.mixer.clipAction(this.clips[clip] ?? this.clips.idle); a.reset().setEffectiveWeight(1).play(); a.time = time;
    this.gaze = { x: 0, y: 0 }; this.look = { x: 0, y: 0 };
  }

  update(dt, t) {
    if (!this.enabled) return;
    if (this.frozen) { dt = 0; t = 0; this.nextGaze = 1; }
    this.mixer.timeScale = this.reduced && !this.current ? 0 : 1;
    const B = this.a.bones, LIVE = ['spine02', 'clavicle_L', 'clavicle_R', 'head'];
    // O mixer só reescreve o que mudou: devolve o valor puro antes de somar respiração e olhar
    if (this.pure) LIVE.forEach((b) => B[b].quaternion.copy(this.pure[b]));
    this.mixer.update(dt);
    this.pure = Object.fromEntries(LIVE.map((b) => [b, B[b].quaternion.clone()]));
    const br = Math.sin(t * 1.5), amp = this.reduced ? 0.3 : 1;
    const addQ = (b, x, y, z) => { B[b].quaternion.multiply(Q(x, y, z)); };
    if (!this.current && t > (this.nextGaze ?? 0)) { this.gaze = { x: (Math.random() - 0.5) * 0.12, y: (Math.random() - 0.5) * 0.05 }; this.nextGaze = t + 2 + Math.random() * 4; }
    this.look.x += (this.gaze.x - this.look.x) * Math.min(1, dt * 3); this.look.y += (this.gaze.y - this.look.y) * Math.min(1, dt * 3);
    addQ('spine02', -0.009 * br * amp, 0, 0); addQ('clavicle_L', 0, 0, 0.01 * br * amp); addQ('clavicle_R', 0, 0, -0.01 * br * amp);
    addQ('head', this.look.y * 0.6 + 0.005 * br, this.look.x * 0.7, 0);

  }
}
