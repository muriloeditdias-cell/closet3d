// Avatar rigado: carrega GLB, veste peças sobre o mesmo esqueleto e oculta a pele coberta.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as M from './materials.js';
import { buildAccessory } from './accessories.js';
import config from '../../config.js';

const BASE = 'assets/models/';
const N = 13378;
// Barra onde o molde gerado tem pontas soltas, blusas usadas por fora e decotes que deixam ver o colo
const HEM = { 'calca-wide': 0.024, 'vestido-midi': 0.268 };
const LOOSE = new Set(['top-camiseta', 'top-moletom']);
const OPEN = new Set(['top-decote', 'top-regata', 'vestido-curto', 'vestido-midi']);
const layerOf = { meias: 1, calcas: 2, saias: 2, shorts: 2, blusas: 3, vestidos: 3, cintos: 4, jaquetas: 5 };

export class Avatar {
  constructor() {
    this.root = new THREE.Group(); this.loader = new GLTFLoader();
    this.equipped = new Map(); this.cache = new Map(); this.bones = {}; this.foot = 0;
  }

  async load(onProgress = () => {}) {
    const json = (f) => fetch(BASE + f).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    const [gltf, sockets, garments] = await Promise.all([this.loader.loadAsync(BASE + 'avatar.glb', (e) => e.total && onProgress(e.loaded / e.total)), json('sockets.json'), json('garments.json')]);
    this.sockets = sockets; this.garments = garments;
    const meshes = [];
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); if (o.isBone) this.bones[o.name] = o; });
    this.root.add(gltf.scene);
    this.skeleton = meshes[0].skeleton;
    this.maskable = [];
    for (const m of meshes) {
      if (config.tattoos === false && m.material.name.startsWith('tattoo_')) { m.removeFromParent(); continue; }
      const n = m.material.name;
      m.material = n.startsWith('tattoo_') ? M.tattoo(n.slice(7)) : M.glass(n === 'frost');
      if (n === 'frost') { const k = /top/i.test(m.name) ? 'top' : 'short'; (this.base ??= {})[k] = { mesh: m, frost: m.material, clear: M.glass() }; M.clipY(this.base[k].frost); M.clipY(this.base[k].clear); }
      m.frustumCulled = false; m.castShadow = !n.startsWith('tattoo_'); m.receiveShadow = true;
      { m.userData.fullIndex = m.geometry.index.array.slice(); this.maskable.push(m); }
      if (n.startsWith('tattoo_')) { m.renderOrder = 2; m.visible = false; }
    }
    this.bindInverse = Object.fromEntries(this.skeleton.bones.map((b, i) => [b.name, this.skeleton.boneInverses[i]]));
    return this;
  }

  /** Tatuagens gravadas no vidro (desligadas por padrão). */
  setTattoos(on) { for (const m of this.maskable) if (m.material.map) m.visible = on; }

  async parts(id) {
    if (!this.cache.has(id)) this.cache.set(id, this.loader.loadAsync(BASE + this.garments[id].file).then((g) => { const l = []; g.scene.traverse((o) => o.isSkinnedMesh && l.push(o)); return l; }).catch((e) => { this.cache.delete(id); throw e; }));
    return this.cache.get(id);
  }

  materialFor(part, item, g) {
    const c = item.color ?? '#ffffff';
    if (part === 'hair') return M.hair(c, g.cards ? null : g.textures.map);
    if (part === 'jeansF' || part === 'jeansB') return item.fabric === 'jeans' ? M.jeansDetail(part === 'jeansB') : null;
    if (part.startsWith('lace')) return M.laces();
    if (part === 'print') return item.print ? M.print(item.print) : null;
    if (part === 'textured') return new THREE.MeshPhysicalMaterial({ map: M.texture(g.textures.map), normalMap: g.textures.normalMap ? M.texture(g.textures.normalMap, { srgb: false }) : null, color: c, roughness: item.rough ?? 0.82, side: THREE.DoubleSide, alphaTest: 0.4 });
    return M.fabric(part === 'secondary' ? item.fabric2 ?? item.fabric : item.fabric, part === 'secondary' ? item.color2 ?? c : c, part === 'secondary' ? null : item.pattern, item.color2);
  }

  /** Veste um item do catálogo em um slot. Substitui o anterior. */
  async equip(slot, item) {
    const token = (this.tokens ??= {}); const my = (token[slot] = (token[slot] ?? 0) + 1);
    const nodes = [];
    if (item.garment) {
      const g = this.garments[item.garment]; if (!g) throw new Error('Modelo 3D ausente: ' + item.garment);
      const src = await this.parts(item.garment);
      if (token[slot] !== my) return;
      for (const s of src) {
        const mat = this.materialFor(s.name, item, g); if (!mat) continue;
        const m = new THREE.SkinnedMesh(s.geometry, mat); m.bind(this.skeleton, new THREE.Matrix4());
        m.frustumCulled = false; const flat = /^(print|jeans|lace)/.test(s.name); m.castShadow = !flat; m.receiveShadow = true;
        if (flat) m.renderOrder = 2;
        const layer = layerOf[slot]; if (layer && !flat) { mat.polygonOffset = true; mat.polygonOffsetFactor = -layer * 0.4; }
        this.root.add(m); nodes.push(m);
      }
    } else if (item.accessory) {
      for (const [bone, group] of buildAccessory(item.accessory, this.sockets)) {
        const b = this.bones[bone]; if (!b) throw new Error('Osso ausente: ' + bone);
        if (group.userData.hang) { group.userData.bone = b; this.root.add(group); } else { group.applyMatrix4(this.bindInverse[bone]); b.add(group); }
        nodes.push(group);
      }
    } else throw new Error('Item sem modelo 3D');
    this.#remove(slot);
    this.equipped.set(slot, { item, nodes }); this.#refresh();
  }

  unequip(slot) { if (this.tokens) this.tokens[slot] = (this.tokens[slot] ?? 0) + 1; this.#remove(slot); this.#refresh(); }

  #remove(slot) {
    const e = this.equipped.get(slot); if (!e) return;
    for (const n of e.nodes) { n.removeFromParent(); n.traverse((o) => { if (!o.material) return; M.disposeMaterial(o.material); if (!o.isSkinnedMesh) o.geometry.dispose(); }); }
    this.equipped.delete(slot);
  }

  // Remove do índice os triângulos de pele, tatuagem e camada base cobertos pelas roupas
  #refresh() {
    const hide = new Uint8Array(N); let low = 0;
    for (const { item } of this.equipped.values()) {
      const g = this.garments[item.garment]; if (!g) continue;
      if (/tenis|sapato|sandalia/.test(item.garment)) low = Math.min(low, g.yMin);
      const b = atob(g.hide); for (let i = 0; i < N; i++) if (b.charCodeAt(i >> 3) & (1 << (i & 7))) hide[i] = 1;
    }
    for (const m of this.maskable) {
      const full = m.userData.fullIndex, id = m.geometry.attributes._srcid, out = m.geometry.index.array; let n = 0;
      for (let i = 0; i < full.length; i += 3) {
        const a = full[i], b = full[i + 1], c = full[i + 2];
        if (id && hide[id.getX(a)] && hide[id.getX(b)] && hide[id.getX(c)]) continue;
        out[n++] = a; out[n++] = b; out[n++] = c;
      }
      m.geometry.index.needsUpdate = true; m.geometry.setDrawRange(0, n);
    }
    this.foot = -low; this.#layers();
  }

  // Cintura, barras e camada base: cada peça só aparece onde fica por fora
  #layers() {
    const at = (...slots) => slots.map((s) => this.equipped.get(s)).find(Boolean), info = (e) => e && { id: e.item.garment, ...this.garments[e.item.garment] };
    const dress = at('vestidos'), top = at('blusas'), bottom = at('calcas', 'saias', 'shorts'), T = info(top), B = info(bottom);
    for (const e of [dress, top, bottom]) if (e) {
      let lo = HEM[e.item.garment] ?? -9, hi = 9;
      if (e === top && B && !LOOSE.has(T.id)) lo = Math.max(lo, B.yMax - 0.021);
      if (e === bottom && T && LOOSE.has(T.id)) hi = T.yMin + 0.035;
      for (const n of e.nodes) M.clipY(n.material, lo, hi);
    }
    const set = (b, on, lo, hi) => { const m = on ? b.clear : b.frost; b.mesh.material = m; M.clipY(m, lo, hi); }, { top: bt, short: bs } = this.base;
    const worn = info(dress) ?? T; bt.mesh.visible = !worn || OPEN.has(worn.id); set(bt, !!worn);
    const low = info(dress) ?? B; set(bs, !!low, low && low.yMin < 0.56 ? (dress ? 9 : low.yMax - 0.016) : -9, 9);
  }

  update(dt) {
    this.root.position.y += (this.foot - this.root.position.y) * Math.min(1, dt * 8);
    // Bolsa: acompanha a mão, mas pende na vertical
    for (const n of this.equipped.get('bolsas')?.nodes ?? []) if (n.userData.bone) { this.root.updateWorldMatrix(true, false); n.userData.bone.updateWorldMatrix(true, false); n.position.setFromMatrixPosition(n.userData.bone.matrixWorld); this.root.worldToLocal(n.position); }
  }
}
