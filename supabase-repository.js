// Persistência opcional no Supabase, por HTTP (sem SDK). Usa somente a chave pública (anon);
// quem protege os dados são as políticas RLS de supabase/schema.sql. Veja docs/SUPABASE.md.
import { uid } from '../core/constants.js';
const KEY = 'closet.session';

export class SupabaseAuth {
  constructor({ url, anonKey }) { this.url = url.replace(/\/$/, ''); this.anon = anonKey; try { this.session = JSON.parse(localStorage.getItem(KEY)); } catch { this.session = null; } }
  get user() { return this.session?.user ?? null; }
  #save(s) { this.session = s?.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, expires: Date.now() + (s.expires_in - 60) * 1000, user: { id: s.user.id, email: s.user.email } } : null; this.session ? localStorage.setItem(KEY, JSON.stringify(this.session)) : localStorage.removeItem(KEY); }
  async #auth(path, body) {
    const r = await fetch(`${this.url}/auth/v1/${path}`, { method: 'POST', headers: { apikey: this.anon, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.msg ?? j.error_description ?? 'Não foi possível entrar'), { status: r.status }); return j;
  }
  async signIn(email, password) { this.#save(await this.#auth('token?grant_type=password', { email, password })); }
  /** Devolve false quando o projeto exige confirmar o e-mail antes de entrar. */
  async signUp(email, password) { const j = await this.#auth('signup', { email, password }); if (j.access_token) this.#save(j); return !!j.access_token; }
  async signOut() { const t = this.session?.access_token; this.#save(null); if (t) await fetch(`${this.url}/auth/v1/logout`, { method: 'POST', headers: { apikey: this.anon, Authorization: 'Bearer ' + t } }).catch(() => {}); }
  async token() {
    if (!this.session) throw new Error('Entre na sua conta');
    if (Date.now() > this.session.expires) this.refreshing ??= this.#auth('token?grant_type=refresh_token', { refresh_token: this.session.refresh_token }).then((s) => this.#save(s), (e) => { if (e.status >= 400 && e.status < 500 && e.status !== 429) this.#save(null); throw e; }).finally(() => { this.refreshing = null; });
    await this.refreshing; return this.session.access_token;
  }
}

export class SupabaseRepository {
  kind = 'supabase';
  urls = new Map();
  constructor(auth) { this.auth = auth; }
  async open() { await this.auth.token(); return this; }
  async #call(path, o = {}) {
    const r = await fetch(this.auth.url + path, { ...o, headers: { apikey: this.auth.anon, Authorization: 'Bearer ' + (await this.auth.token()), ...o.headers } });
    if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 160)}`); return r;
  }
  // Cada linha guarda a ficha inteira em "data" (jsonb); as colunas de filtro são geradas no banco
  async all(store) { return (await (await this.#call(`/rest/v1/${store}?select=data&order=created_at`)).json()).map((r) => r.data); }
  async put(store, row) { await this.#call(`/rest/v1/${store}?on_conflict=user_id,id`, { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ id: row.id, user_id: this.auth.user.id, data: row }) }); }
  async remove(store, id) { await this.#call(`/rest/v1/${store}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); }
  #path(id) { return `/storage/v1/object/closet/${this.auth.user.id}/${id}`; }
  async saveImage(blob) { const id = uid() + '.jpg'; await this.#call(this.#path(id), { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob }); return id; }
  async getImage(id) { return (await this.#call(this.#path(id))).blob(); }
  async imageUrl(id) { if (!this.urls.has(id)) this.urls.set(id, URL.createObjectURL(await this.getImage(id))); return this.urls.get(id); }
  async removeImage(id) { await this.#call(this.#path(id), { method: 'DELETE' }); }
}