// Estado do app: peças, looks e preferências. As telas escutam "change".
import { LocalRepository } from '../data/local-repository.js';
import { SupabaseAuth, SupabaseRepository } from '../data/supabase-repository.js';
import { demoPieces } from '../data/demo.js';
import { MODEL } from '../data/catalog.js';
import config from '../../config.js';

const PREFS = { floor: 'acetinado', light: 'estudio', props: true, idle: true, celebrate: true, tattoos: false, glass: 'classico', hair: { model: 'cabelo-longo', color: '#241c20' }, occasion: 'faculdade', demoSeeded: false };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

class Store extends EventTarget {
  pieces = []; looks = []; prefs = { ...PREFS, ...read('closet.prefs', {}) };
  auth = config.supabase?.url && config.supabase?.anonKey ? new SupabaseAuth(config.supabase) : null;

  async open() {
    this.local = await new LocalRepository().open();
    this.repo = this.local; this.error = null;
    if (this.auth?.user) try { this.repo = await new SupabaseRepository(this.auth).open(); } catch (e) { this.error = 'Sem conexão com a nuvem. Mostrando os dados deste aparelho.'; console.warn(e); }
    [this.pieces, this.looks] = await Promise.all([this.repo.all('pieces'), this.repo.all('looks')]);
    if (!this.prefs.demoSeeded && !this.pieces.length) await this.addDemo();
    for (const p of this.pieces) if (p.demo && !MODEL[p.model]) await this.removePiece(p); // demo de versões antigas
    this.emit();
  }
  emit() { this.dispatchEvent(new Event('change')); }
  setPref(k, v) { this.prefs[k] = v; localStorage.setItem('closet.prefs', JSON.stringify(this.prefs)); this.dispatchEvent(new CustomEvent('pref', { detail: k })); }

  async addDemo() { for (const p of demoPieces()) { if (!this.piece(p.id)) { await this.repo.put('pieces', p); this.pieces.push(p); } } this.setPref('demoSeeded', true); this.emit(); }
  async removeDemo() { for (const p of this.pieces.filter((x) => x.demo)) await this.repo.remove('pieces', p.id); this.pieces = this.pieces.filter((p) => !p.demo); this.emit(); }

  piece(id) { return this.pieces.find((p) => p.id === id); }
  of(category) { return this.pieces.filter((p) => p.category === category).sort((a, b) => !!a.demo - !!b.demo || b.favorite - a.favorite || b.createdAt - a.createdAt); }
  async savePiece(p) { navigator.storage?.persist?.().catch(() => {}); await this.repo.put('pieces', p); const i = this.pieces.findIndex((x) => x.id === p.id); i < 0 ? this.pieces.push(p) : (this.pieces[i] = p); this.emit(); }
  async removePiece(p) { await this.repo.remove('pieces', p.id); for (const i of p.photos ?? []) await this.repo.removeImage(i).catch(() => {}); this.pieces = this.pieces.filter((x) => x.id !== p.id); this.emit(); }
  async saveLook(l) { await this.repo.put('looks', l); const i = this.looks.findIndex((x) => x.id === l.id); i < 0 ? this.looks.push(l) : (this.looks[i] = l); this.emit(); }
  async removeLook(l) { await this.repo.remove('looks', l.id); this.looks = this.looks.filter((x) => x.id !== l.id); this.emit(); }

  /** Copia as peças e looks deste aparelho (sem a demonstração) para a conta na nuvem. */
  async uploadLocal() {
    if (this.repo.kind !== 'supabase') throw new Error('Entre na sua conta primeiro');
    let n = 0;
    for (const p of await this.local.all('pieces')) {
      if (p.demo || this.piece(p.id)) continue;
      const photos = []; for (const i of p.photos ?? []) { const b = await this.local.getImage(i); if (b) photos.push(await this.repo.saveImage(b)); }
      await this.savePiece({ ...p, photos }); n++;
    }
    for (const l of await this.local.all('looks')) if (!this.looks.some((x) => x.id === l.id)) { await this.saveLook(l); n++; }
    return n;
  }
}
export const store = new Store();