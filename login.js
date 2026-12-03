import { h, btn, act, field } from '../ui/dom.js';
import { store } from '../core/store.js';
import config from '../../config.js';

/** Tela de entrada. Só aparece com o Supabase configurado; resolve quando a senha confere. */
export const askLogin = () => new Promise((done) => {
  const mail = h('input', { type: 'email', autocomplete: 'username', required: true, value: config.loginEmail ?? '' }), pass = h('input', { type: 'password', autocomplete: 'current-password', required: true }), msg = h('p.note', { role: 'alert', hidden: true });
  const enter = act(async () => {
    msg.hidden = true;
    try { await store.auth.signIn(mail.value.trim(), pass.value); } catch (e) { console.warn(e); msg.textContent = /not confirmed/i.test(e.message) ? 'Este e-mail ainda não foi confirmado no Supabase.' : /invalid/i.test(e.message) ? (config.loginEmail ? 'Senha incorreta. Tente de novo.' : 'E-mail ou senha incorretos. Tente de novo.') : 'Não consegui entrar. Confira a internet e tente de novo.'; msg.hidden = false; pass.select(); return; }
    gate.remove(); done();
  });
  const gate = h('div.gate', {}, h('form.glass', { onsubmit: (e) => { e.preventDefault(); enter({ currentTarget: e.submitter }); } }, h('img', { src: 'assets/icon.svg', alt: '' }), h('h1', {}, 'Meu Closet 3D'), h('p.muted', {}, config.loginEmail ? 'Digite a senha para abrir o seu closet.' : 'Entre para abrir o seu closet.'),
    config.loginEmail ? h('input', { type: 'email', autocomplete: 'username', value: config.loginEmail, hidden: true }) : field('E-mail', mail), field('Senha', pass), msg, btn('Entrar', null, null, 'primary', { type: 'submit' })));
  document.body.append(gate); (config.loginEmail ? pass : mail).focus();
});