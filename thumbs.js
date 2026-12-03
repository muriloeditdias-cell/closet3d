// Miniaturas renderizadas a partir do próprio modelo 3D, uma por vez para não travar a interface.
import * as THREE from 'three';
import { buildAccessory } from './accessories.js';
import { disposeMaterial, texturesReady } from './materials.js';

const S = 220;
export class Thumbs {
  constructor(stage) {
    this.stage = stage; this.cache = new Map(); this.queue = []; this.scene = new THREE.Scene();
    this.scene.environment = stage.scene.environment; this.scene.environmentIntensity = 0.85;
    const k = new THREE.DirectionalLight('#fff4ea', 2.2); k.position.set(1.5, 2, 3); const r = new THREE.DirectionalLight('#ff9fd0', 1); r.position.set(-3, 1, -1); this.scene.add(k, r);
    this.camera = new THREE.PerspectiveCamera(22, 1, 0.01, 20);
    this.rt = new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false });
  }
  get(look, category) {
    const key = category + JSON.stringify(look);
    if (!this.cache.has(key)) this.cache.set(key, new Promise((ok, no) => { this.queue.push({ look, category, ok, no }); this.#run(); }).catch((e) => { this.cache.delete(key); throw e; }));
    return this.cache.get(key);
  }
  async #run() {
    if (this.busy) return; this.busy = true;
    while (this.queue.length) { const j = this.queue.shift(); try { j.ok(await this.#draw(j)); } catch (e) { j.no(e); } await new Promise((r) => setTimeout(r, 16)); }
    this.busy = false;
  }
  async #draw({ look, category }) {
    const a = this.stage.avatar, g = new THREE.Group();
    if (look.garment) for (const s of await a.parts(look.garment)) { const m = a.materialFor(s.name, look, a.garments[look.garment]); if (!m) continue; const o = new THREE.Mesh(s.geometry, m); o.userData.shared = true; if (/^(print|jeans|lace)/.test(s.name)) o.renderOrder = 2; g.add(o); }
    else for (const [, x] of buildAccessory(look.accessory, a.sockets)) { g.add(x); if (['brincos'].includes(category)) break; }
    await texturesReady();
    const box = new THREE.Box3().setFromObject(g, true), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
    const yaw = { tenis: 0.9, sapatos: 0.9, sandalias: 0.9, meias: 0.7, cabelo: 0.5, oculos: 0.45, brincos: 0.9, piercings: look.accessory?.opts.side === 'R' ? -0.9 : 0.9, bolsas: 1.25, pulseiras: 0.6, aneis: 0.6, cintos: 0.3 }[category] ?? 0.28, pitch = { tenis: 0.4, sapatos: 0.4, sandalias: 0.45, colares: 0.25, pulseiras: 0.5, aneis: 0.5, cintos: 0.35 }[category] ?? 0.06;
    const w = Math.abs(Math.cos(yaw)) * z.x + Math.abs(Math.sin(yaw)) * z.z, h = Math.cos(pitch) * z.y + Math.sin(pitch) * z.z, d = (Math.max(w, h) * 1.12) / (2 * Math.tan((11 * Math.PI) / 180)) + Math.min(z.z, z.x) / 2;
    this.camera.position.setFromSphericalCoords(d, Math.PI / 2 - pitch, yaw).add(c); this.camera.near = d / 20; this.camera.far = d * 4; this.camera.updateProjectionMatrix(); this.camera.lookAt(c);
    this.scene.add(g);
    const r = this.stage.renderer, old = r.getClearAlpha(), col = r.getClearColor(new THREE.Color()).clone(), sh = r.shadowMap.enabled;
    await r.compileAsync(this.scene, this.camera).catch(() => {});
    r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(this.scene, this.camera); r.setRenderTarget(null); r.setClearColor(col, old); r.shadowMap.enabled = sh;
    this.scene.remove(g);
    const px = new Uint8Array(S * S * 4); await r.readRenderTargetPixelsAsync(this.rt, 0, 0, S, S, px);
    g.traverse((o) => { if (!o.isMesh) return; disposeMaterial(o.material); if (!o.userData.shared) o.geometry.dispose(); });
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S);
    for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    x.putImageData(im, 0, 0);
    return new Promise((ok) => cv.toBlob((b) => ok(URL.createObjectURL(b)), 'image/png'));
  }
}