// Palco: renderer, câmera com enquadramentos por região, loop e controle de qualidade.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Studio } from './studio.js';
import { Avatar } from './avatar.js';
import { Animator } from './animator.js';
import { windUniforms } from './materials.js';
import { STYLE, styled } from './style.js';

// alvo [x,y,z] relativo à personagem de 1,61 m; h = altura visível em metros
export const FOCUS = {
  corpo: { label: 'Corpo inteiro', t: [0, 0.83, 0], h: 1.95 }, rosto: { label: 'Rosto', t: [0, 1.49, 0.05], h: 0.36 },
  olhos: { label: 'Óculos', t: [0, 1.49, 0.1], h: 0.25 },
  orelhas: { t: [0, 1.47, 0.05], h: 0.3 }, orelha: { label: 'Brincos', t: [0.05, 1.46, 0.05], h: 0.24, yaw: 0.95 }, cabelo: { label: 'Cabelo', t: [0, 1.3, 0], h: 0.95, yaw: 2.6 },
  pescoco: { label: 'Pescoço', t: [0, 1.35, 0.03], h: 0.32 }, busto: { label: 'Parte superior', t: [0, 1.17, 0.03], h: 0.68 }, ombros: { label: 'Ombros', t: [0, 1.28, 0], h: 0.5, yaw: 0.5 },
  cintura: { label: 'Cintura', t: [0, 0.96, 0], h: 0.5 }, pernas: { label: 'Pernas', t: [0, 0.5, 0], h: 1.12 }, pes: { label: 'Pés', t: [0, 0.07, 0.04], h: 0.46, yaw: 0.5, pitch: 0.32 },
  maos: { label: 'Mãos', t: [0.24, 0.82, 0.03], h: 0.34, yaw: 0.7 }, bracoE: { label: 'Braço esquerdo', t: [0.2, 1.1, 0.02], h: 0.55, yaw: 1 }, bracoD: { label: 'Braço direito', t: [-0.2, 1.1, 0.02], h: 0.55, yaw: -2.3 },
};
// Enquadramentos acompanham as proporções cartoon
for (const [k, f] of Object.entries(FOCUS)) { if (k === 'corpo') { f.t[1] = 0.82; f.h = 1.94; continue; } if (f.t[1] > 1.4) f.h *= STYLE.head; f.t = styled(f.t); }
export const VIEWS = { frente: 0, perfil: Math.PI / 2, costas: Math.PI, perfilD: -Math.PI / 2 };

export class Stage {
  constructor(canvas) {
    const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
    this.quality = mobile ? { dpr: 1.5, shadow: 1024, reflect: 384 } : { dpr: 1.75, shadow: 2048, reflect: 768 };
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.82;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.dpr = Math.min(devicePixelRatio, this.quality.dpr); r.setPixelRatio(this.dpr);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(26, 1, 0.05, 40);
    const c = (this.controls = new OrbitControls(this.camera, canvas));
    Object.assign(c, { enableDamping: true, dampingFactor: 0.07, minDistance: 0.28, maxDistance: 12.5, maxPolarAngle: Math.PI * 0.52, minPolarAngle: 0.35, zoomToCursor: true, panSpeed: 0.6 });
    c.addEventListener('start', () => { this.move = null; });
    this.studio = new Studio(this.scene, r, this.quality);
    this.avatar = new Avatar(); this.scene.add(this.avatar.root);
    this.inset = { left: 0, right: 0, top: 0, bottom: 0 }; this.insetNow = { ...this.inset };
    this.clock = new THREE.Timer(); this.frames = 0; this.slow = 0; this.paused = false;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    document.addEventListener('visibilitychange', () => this.clock.update());
    this.resize(); this.focus('corpo', { instant: true, yaw: 0.12 });
    r.setAnimationLoop(() => this.tick());
  }

  async load(onProgress) {
    await this.avatar.load(onProgress); this.animator = new Animator(this.avatar);
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  resize() {
    const p = this.renderer.domElement.parentElement; this.w = p.clientWidth || 1; this.h = p.clientHeight || 1;
    this.renderer.setSize(this.w, this.h, false); this.applyInset();
    if (this.last) this.focus(this.last.id, { ...this.last.o, instant: true });
  }
  /** Área coberta por painéis: a personagem fica centralizada no espaço livre. */
  setInset(i) { this.inset = { left: 0, right: 0, top: 0, bottom: 0, ...i }; if (this.last) this.focus(this.last.id, this.last.o); }
  applyInset() {
    const i = this.insetNow, dx = (i.right - i.left) / 2, dy = (i.bottom - i.top) / 2;
    this.camera.aspect = this.w / this.h; this.camera.setViewOffset(this.w, this.h, dx, dy, this.w, this.h); this.camera.updateProjectionMatrix();
  }

  focus(id, o = {}) {
    // Cabelo solto cobre as orelhas de lado: nesse caso os brincos são vistos de frente
    if (id === 'orelha' && /longo|medio|bob/.test(this.avatar.equipped.get('cabelo')?.item.garment ?? '')) return this.focus('orelhas', o);
    const f = FOCUS[id]; if (!f) return; this.last = { id, o: { ...o, instant: false } };
    const freeH = Math.max(0.35, (this.h - this.inset.top - this.inset.bottom) / this.h), freeW = Math.max(0.3, (this.w - this.inset.left - this.inset.right) / this.w), aspect = (this.w * freeW) / (this.h * freeH);
    const need = Math.max(f.h / freeH, (f.h * (id === 'corpo' ? 0.5 : 0.8)) / aspect / freeH);
    const dist = need / (2 * Math.tan((this.camera.fov * Math.PI) / 360)), yaw = o.yaw ?? f.yaw ?? 0, pitch = o.pitch ?? f.pitch ?? 0.03;
    const t = new THREE.Vector3(...f.t); t.y += this.avatar.foot ?? 0;
    const p = new THREE.Spherical(dist, Math.PI / 2 - pitch, yaw);
    if (o.instant) { this.controls.target.copy(t); this.camera.position.setFromSpherical(p).add(t); this.insetNow = { ...this.inset }; this.applyInset(); this.move = null; return; }
    const cur = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    let dy = p.theta - cur.theta; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.move = { k: 0, t0: this.controls.target.clone(), t1: t, s0: cur, s1: new THREE.Spherical(p.radius, p.phi, cur.theta + dy), i0: { ...this.insetNow } };
  }
  view(name) { this.focus('corpo', { yaw: VIEWS[name] ?? 0 }); }
  zoom(f) { const d = this.camera.position.clone().sub(this.controls.target); d.setLength(THREE.MathUtils.clamp(d.length() * f, 0.28, 12.5)); const s = new THREE.Spherical().setFromVector3(d); const c = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)); this.move = { k: 0.35, t0: this.controls.target.clone(), t1: this.controls.target.clone(), s0: c, s1: s, i0: { ...this.insetNow } }; }

  /** force === true desenha mesmo com a aba oculta (ficha da personagem). */
  tick(force) {
    this.clock.update(); const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.getElapsed();
    if (force !== true && (this.paused || document.hidden)) return;
    if (this.move) {
      const m = this.move; m.k = Math.min(1, m.k + dt / 1.1); const e = m.k < 0.5 ? 4 * m.k ** 3 : 1 - (-2 * m.k + 2) ** 3 / 2;
      this.controls.target.lerpVectors(m.t0, m.t1, e);
      const L = (a, b) => a + (b - a) * e; this.camera.position.setFromSpherical(new THREE.Spherical(L(m.s0.radius, m.s1.radius), L(m.s0.phi, m.s1.phi), L(m.s0.theta, m.s1.theta))).add(this.controls.target);
      for (const k in this.inset) this.insetNow[k] = L(m.i0[k], this.inset[k]); this.applyInset();
      if (m.k >= 1) this.move = null;
    }
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0, 1.75); this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -0.5, 0.5); this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -0.5, 0.5);
    this.controls.update(); windUniforms.uTime.value = t;
    this.animator?.update(dt, t); this.avatar.update(dt); this.studio.update(t, this.controls.getAzimuthalAngle());
    this.renderer.render(this.scene, this.camera); this.#adapt();
  }
  // Reduz a resolução se o aparelho não sustentar a taxa de quadros
  #adapt() {
    const n = performance.now(); if (this.prev && n - this.prev < 400) { this.slow = this.slow * 0.97 + (n - this.prev) * 0.03; if (++this.frames > 150) { this.frames = 0; if (this.slow > 34 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.82); this.renderer.setPixelRatio(this.dpr); } else if (this.slow > 42 && this.studio.mirror?.visible) this.studio.mirror.visible = false; } } this.prev = n;
  }
  snapshot(w = 480, h = 640) {
    this.renderer.render(this.scene, this.camera); const s = this.renderer.domElement, c = document.createElement('canvas'); c.width = w; c.height = h;
    const i = this.insetNow, r = s.width / this.w, fx = i.left * r, fy = i.top * r, fw = s.width - (i.left + i.right) * r, fh = s.height - (i.top + i.bottom) * r, k = Math.min(fw / w, fh / h), cw = w * k, ch = h * k;
    c.getContext('2d').drawImage(s, fx + (fw - cw) / 2, fy + (fh - ch) / 2, cw, ch, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.85);
  }
}
