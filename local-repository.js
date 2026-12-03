// Persistência neste aparelho (IndexedDB). Mesmo contrato do SupabaseRepository:
// all(store), put(store, row), remove(store, id), saveImage(blob) -> id, imageUrl(id) -> url, removeImage(id)
const STORES = ['pieces', 'looks', 'images'];
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

import { uid } from '../core/constants.js';
export class LocalRepository {
  kind = 'local';
  urls = new Map();
  async open() {
    const r = indexedDB.open('meu-closet-3d', 1);
    r.onupgradeneeded = () => STORES.forEach((s) => r.result.createObjectStore(s, { keyPath: 'id' }));
    this.db = await req(r); return this;
  }
  #s(store, mode = 'readonly') { return this.db.transaction(store, mode).objectStore(store); }
  all(store) { return req(this.#s(store).getAll()); }
  put(store, row) { return req(this.#s(store, 'readwrite').put(row)); }
  remove(store, id) { return req(this.#s(store, 'readwrite').delete(id)); }
  async saveImage(blob) { const id = uid(); await this.put('images', { id, blob }); return id; }
  async getImage(id) { return (await req(this.#s('images').get(id)))?.blob ?? null; }
  async imageUrl(id) {
    if (!this.urls.has(id)) { const b = await this.getImage(id); if (!b) return null; this.urls.set(id, URL.createObjectURL(b)); }
    return this.urls.get(id);
  }
  async removeImage(id) { const u = this.urls.get(id); if (u) { URL.revokeObjectURL(u); this.urls.delete(id); } await this.remove('images', id); }
}