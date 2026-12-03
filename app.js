// Ponto de entrada: monta a casca, liga o 3D em segundo plano e troca as telas pelo endereço (#/tela).
import { h, icon, iconBtn, btn, toast, act, dialog, chips } from './ui/dom.js';
import { isMobile } from './ui/sheet.js';
import { setThumbs } from './ui/cards.js';
import { store } from './core/store.js';
import { outfit } from './core/outfit.js';
import { celebrate } from './core/look-actions.js';
import home from './views/home.js';
import wardrobe from './views/wardrobe.js';
import fitting from './views/fitting.js';
import stylist from './views/stylist.js';
import favorites from './views/favorites.js';
import settings from './views/settings.js';
import { askLogin } from './views/login.js';

const ROUTES = { inicio: ['Início', home], closet: ['Meu guarda-roupa', wardrobe, 'Closet'], provador: ['Provador 3D', fitting, 'Provador'], looks: ['Monte meu look', stylist, 'Looks'], favoritos: ['Meus favoritos', favorites, 'Favoritos'], config: ['Configurações', settings] };
const $ = (s) => document.querySelector(s), view = $('#view');
const ctx = { stage: null, go: (r) => { location.hash = '/' + r; }, ready: null };

const link = (id, short) => h('a', { href: '#/' + id, 'data-r': id }, icon(id), h('span', {}, short ? ROUTES[id][2] ?? ROUTES[id][0] : ROUTES[id][0]));
$('.top').append(h('a.logo.glass', { href: '#/inicio', 'aria-label': 'Meu Closet 3D, início' }, h('img', { src: 'assets/icon.svg', alt: '' }), h('span', {}, 'Meu Closet ', h('b', {}, '3D'))),
  h('nav.tabs.glass', { 'aria-label': 'Navegação' }, ['inicio', 'closet', 'provador', 'looks', 'favoritos'].map((r) => link(r))), h('a.ib.glass.gear', { href: '#/config', 'data-r': 'config', title: 'Configurações', 'aria-label': 'Configurações' }, icon('config')));
$('.bottom').append(...['inicio', 'closet', 'provador', 'looks', 'favoritos'].map((r) => link(r, true)));

let clean;
function route() {
  const [, id = 'inicio', arg] = location.hash.split('/'), r = ROUTES[id] ? id : 'inicio';
  clean?.(); view.replaceChildren(); document.body.dataset.route = r; document.title = ROUTES[r][0] + ' · Meu Closet 3D';
  document.querySelectorAll('[data-r]').forEach((a) => (a.dataset.r === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  clean = ROUTES[r][1](view, ctx, arg && decodeURIComponent(arg)); if (r !== 'provador') ctx.stage?.focus('corpo', { yaw: 0.12 }); inset();
}

/** Informa ao palco a área coberta, para a personagem ficar centralizada no espaço livre. */
function inset() {
  const s = ctx.stage; if (!s) return; const W = innerWidth, H = innerHeight, i = { left: 0, right: 0, top: isMobile() ? 62 : 70, bottom: isMobile() ? 0 : 66 };
  if (isMobile()) { const d = view.querySelector('.docks'), k = d ? Number(d.style.getPropertyValue('--snap')) : 0; i.bottom = 76 + k * H * 0.98; s.paused = k > 0.8; i.bottom = Math.min(i.bottom, H - 180); }
  else { s.paused = false; for (const p of view.querySelectorAll('.panel')) { const r = p.getBoundingClientRect(); if (p.classList.contains('left')) i.left = Math.max(i.left, r.right); if (p.classList.contains('right')) i.right = Math.max(i.right, W - r.left); } }
  document.body.style.setProperty('--free-l', i.left + 'px'); document.body.style.setProperty('--free-r', i.right + 'px'); document.body.style.setProperty('--free-b', i.bottom + 'px');
  s.setInset(i);
}
ctx.inset = inset;
view.addEventListener('snap', inset); addEventListener('resize', inset); addEventListener('hashchange', route);

function cameraBar({ FOCUS, GESTURES }) {
  const s = ctx.stage, menu = (title, opts, fn) => dialog(title, (close) => h('div.grid-2', {}, Object.entries(opts).filter(([, v]) => v.label).map(([k, v]) => btn(v.label, null, () => { close(); fn(k); }))));
  const turn = ['frente', 'perfil', 'costas', 'perfilD']; let n = 0;
  $('#camera').replaceChildren(h('div.cam.glass', { role: 'toolbar', 'aria-label': 'Câmera' }, iconBtn('Corpo inteiro', 'corpo', () => { n = 0; s.view('frente'); }), iconBtn('Girar: frente, perfil, costas', 'girar', () => s.view(turn[(n = (n + 1) % 4)])),
    iconBtn('Aproximar uma região', 'regiao', () => menu('Aproximar', FOCUS, (k) => s.focus(k))), iconBtn('Aproximar', 'mais', () => s.zoom(0.78)), iconBtn('Afastar', 'menos', () => s.zoom(1.28)), iconBtn('Gestos', 'gesto', () => menu('Gestos', GESTURES, (k) => { s.focus('corpo', { yaw: 0.12 }); s.animator.play(k); }))));
}

async function start3d() {
  const box = $('#loading'), bar = box.querySelector('.bar i');
  try {
    const [{ Stage, FOCUS }, { GESTURES }, { Thumbs }, { setGlass }] = await Promise.all([import('./three/stage.js'), import('./three/animator.js'), import('./three/thumbs.js'), import('./three/materials.js')]);
    const s = new Stage($('#canvas')), p = store.prefs; s.studio.setFloor(p.floor); s.studio.setLight(p.light); s.studio.props.visible = p.props; setGlass(p.glass);
    await s.load((k) => bar.style.setProperty('width', k * 80 + '%'));
    s.avatar.setTattoos(p.tattoos); s.animator.enabled = p.idle; ctx.stage = s; outfit.attach(s); await outfit.restore(); bar.style.setProperty('width', '100%');
    setThumbs(new Thumbs(s)); cameraBar({ FOCUS, GESTURES }); inset(); box.classList.add('bye'); setTimeout(() => { box.hidden = true; }, 700);
    store.addEventListener('pref', ({ detail: k }) => { const v = store.prefs; ({ floor: () => s.studio.setFloor(v.floor), light: () => s.studio.setLight(v.light), props: () => { s.studio.props.visible = v.props; }, glass: () => setGlass(v.glass), tattoos: () => s.avatar.setTattoos(v.tattoos), idle: () => { s.animator.enabled = v.idle; }, hair: () => outfit.setHair().catch((e) => toast(e.message, 'bad')) })[k]?.(); });
    return s;
  } catch (e) {
    console.error(e); box.replaceChildren(h('b', {}, 'O estúdio 3D não abriu'), h('p', {}, 'Seu navegador pode estar sem WebGL 2, ou um arquivo do modelo não carregou. O closet continua funcionando.'), btn('Tentar de novo', null, () => location.reload())); box.classList.add('err'); return null;
  }
}

if (store.auth && !store.auth.user) await askLogin();
try { await store.open(); if (store.auth && !store.auth.user) { await askLogin(); await store.open(); } } catch (e) { console.error(e); toast('Este navegador bloqueou o armazenamento local. Saia do modo anônimo para salvar peças.', 'bad'); }
if (store.error) toast(store.error, 'bad');
route(); ctx.ready = start3d().then((s) => { if (s) route(); return s; });
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.closet = { store, outfit, ctx, celebrate };