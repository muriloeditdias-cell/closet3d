// O que o boneco está vestindo. Cada encaixe guarda { src: 'peca'|'molde', id, color?, adjust? }.
import { CATEGORIES, CONFLICTS } from './constants.js';
import { MODEL, lookOf } from '../data/catalog.js';
import { store } from './store.js';

const KEY = 'closet.wearing';
class Outfit extends EventTarget {
  slots = {};
  attach(stage) { this.stage = stage; }
  /** Resolve a referência; null quando a peça foi excluída ou não tem molde 3D. */
  resolve(ref) {
    const piece = ref.src === 'peca' ? store.piece(ref.id) : null, model = MODEL[ref.src === 'peca' ? piece?.model : ref.id]; if (!model) return null;
    return { piece, model, name: piece?.name ?? model.name, look: lookOf(model, { ...(piece ?? {}), ...(ref.color ? { color: ref.color } : {}), adjust: ref.adjust }) };
  }
  wears(slot, id) { return this.slots[slot]?.id === id; }
  async wear(slot, ref, { silent } = {}) {
    const r = this.resolve(ref); if (!r) throw new Error('Esta peça ainda não tem um molde 3D.');
    for (const c of CONFLICTS[slot] ?? []) this.off(c, true);
    this.slots[slot] = ref; if (!silent) this.#changed();
    try { await this.stage.avatar.equip(slot, r.look); } catch (e) { if (this.slots[slot] === ref) delete this.slots[slot]; this.#changed(); throw new Error('Não consegui carregar esta peça 3D.', { cause: e }); }
  }
  off(slot, silent) { if (!this.slots[slot]) return; delete this.slots[slot]; this.stage.avatar.unequip(slot); if (!silent) this.#changed(); }
  /** Troca o look inteiro (cabelo não entra). Devolve os encaixes que não puderam ser vestidos. */
  async wearAll(slots) {
    const ok = Object.entries(slots).filter(([, ref]) => this.resolve(ref)), skipped = Object.keys(slots).filter((s) => !ok.some(([k]) => k === s));
    for (const c of CATEGORIES) if (!c.character && !ok.some(([k]) => k === c.id)) this.off(c.id, true);
    await Promise.all(ok.map(([s, ref]) => this.wear(s, { ...ref }, { silent: true }))); this.#changed(); return skipped;
  }
  fromPieces(ids) { const s = {}; for (const id of ids) { const p = store.piece(id); if (p) s[p.category] = { src: 'peca', id }; } return s; }
  async setHair(h = store.prefs.hair) { const m = MODEL[h.model] ?? MODEL['cabelo-longo']; await this.stage.avatar.equip('cabelo', lookOf(m, { color: h.color })); }
  async restore() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* primeira visita */ }
    s ??= this.fromPieces(['demo-raglan-santa', 'demo-reta', 'demo-tenis-plataforma', 'demo-brinco-argola']);
    await Promise.all([this.setHair(), this.wearAll(s).catch((e) => console.warn(e))]);
  }
  #changed() { localStorage.setItem(KEY, JSON.stringify(this.slots)); this.dispatchEvent(new Event('change')); }
}
export const outfit = new Outfit();