import { h, btn, act, chips, field, toast, confirmDialog } from '../ui/dom.js';
import { docks, panel } from '../ui/sheet.js';
import { tiles } from '../ui/tiles.js';
import { store } from '../core/store.js';
import { outfit } from '../core/outfit.js';
import { OCCASIONS } from '../core/constants.js';
import { aiStatus } from '../services/ai.js';
import config from '../../config.js';

const toggle = (key, label, hint) => h('label.switch', {}, h('span', {}, h('b', {}, label), hint && h('small', {}, hint)), h('input', { type: 'checkbox', role: 'switch', checked: store.prefs[key], onchange: (e) => store.setPref(key, e.target.checked) }));

export default function settings(root, ctx) {
  const box = panel('left'), ai = h('p.muted', {}, 'Verificando…'); box.classList.add('mid'); root.append(docks('half', box));
  aiStatus().then((s) => { ai.textContent = s.ai ? `Ligada: ${s.by}, ${s.model}.` : s.why ? 'Desligada. ' + s.why : config.ai === 'supabase' ? 'Desligada. Veja docs/SENHA-E-IA.md.' : 'Desligada. Ela precisa de uma credencial no servidor; o passo a passo está em docs/IA.md.'; });
  const reopen = async () => { await store.open(); if (ctx.stage) await outfit.restore(); };

  function account() {
    const a = store.auth;
    if (!a) return [h('p.muted', {}, 'Tudo fica salvo só neste navegador, neste aparelho. Para usar em vários aparelhos, configure o Supabase (docs/SUPABASE.md).')];
    if (a.user) return [h('p', {}, 'Conectada como ', h('b', {}, a.user.email)), h('div.row', {},
      btn('Enviar dados deste aparelho', null, act(async () => { const n = await store.uploadLocal(); toast(n ? `${n} ${n > 1 ? 'itens enviados' : 'item enviado'}` : 'Nada novo para enviar'); })),
      btn('Sair', null, act(async () => { await a.signOut(); location.reload(); })))];
    const mail = h('input', { type: 'email', autocomplete: 'email', required: true }), pass = h('input', { type: 'password', autocomplete: 'current-password', minLength: 6, required: true });
    const signUp = act(async () => { if (!mail.reportValidity() || !pass.reportValidity()) return; if (await a.signUp(mail.value, pass.value)) { await reopen(); toast('Conta criada'); } else toast('Confirme o e-mail que enviamos e depois entre.'); });
    return [h('form', { onsubmit: act(async (e) => { e.preventDefault(); await a.signIn(mail.value, pass.value); await reopen(); toast('Conta conectada'); }) }, field('E-mail', mail), field('Senha', pass), h('div.row', {}, btn('Entrar', null, null, 'primary', { type: 'submit' }), btn('Criar conta', null, signUp)))];
  }
  const dropDemo = act(async () => {
    if (!(await confirmDialog('Remover demonstração?', 'As peças com o selo Demo saem do closet. As suas peças ficam.', 'Remover'))) return;
    for (const [c, r] of Object.entries(outfit.slots)) if (store.piece(r.id)?.demo) outfit.off(c);
    await store.removeDemo(); toast('Demonstração removida');
  });
  function draw() {
    const demo = store.pieces.filter((p) => p.demo).length;
    box.replaceChildren(h('h1', {}, 'Configurações'),
      h('h2', {}, 'Piso'), tiles.floor(), h('h2', {}, 'Iluminação'), tiles.light(), toggle('props', 'Cenário anos 80', 'Sol, arcos e formas atrás do boneco'),
      h('h2', {}, 'Boneco'), tiles.glass(), toggle('idle', 'Movimento natural', 'Respiração e pequenos movimentos'), toggle('celebrate', 'Comemorar ao escolher um look'), config.tattoos === false ? '' : toggle('tattoos', 'Tatuagens gravadas no vidro', 'Reprodução aproximada das suas fotos'), btn('Trocar o cabelo', 'cabelo', () => ctx.go('provador/cabelo')),
      h('h2', {}, 'Preferências'), h('span.label', {}, 'Ocasião sugerida no Início'), chips(OCCASIONS, store.prefs.occasion, (v) => store.setPref('occasion', v), { multi: false }),
      h('h2', {}, 'Dados de demonstração'), h('p.muted', {}, demo ? `${demo} peças com o selo Demo estão no closet. Elas não são roupas suas.` : 'Nenhuma peça de demonstração no closet.'),
      demo ? btn('Remover demonstração', 'lixo', dropDemo) : btn('Carregar demonstração', null, act(() => store.addDemo())),
      h('h2', {}, 'Conta e sincronização'), ...account(), h('h2', {}, 'Inteligência artificial'), ai);
  }
  draw(); store.addEventListener('change', draw);
  return () => store.removeEventListener('change', draw);
}
