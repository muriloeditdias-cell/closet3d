import { h, btn, dialog, act, toast } from '../ui/dom.js';
import { store } from '../core/store.js';
import { CAT } from '../core/constants.js';
import { shrink, toDataUrl } from '../services/images.js';
import { recognize } from '../services/ai.js';
import { blank, pieceForm } from './piece-form.js';

const MAX = 20, PAUSE = 30_000;
/** O uso gratuito limita pedidos por minuto: espera e tenta de novo, até 3 vezes. */
async function patient(img, say) {
  for (let k = 0; ; k++) try { return await recognize([img]); } catch (e) { if (!e.wait || k === 2) throw e; say('Esperando o limite da IA liberar…'); await new Promise((r) => setTimeout(r, PAUSE)); say('Identificando…'); }
}
/** Várias fotos de uma vez: cada foto vira uma peça, identificada pela IA e salva para conferência. */
export function batchForm(ctx) {
  let stop = false; const urls = [];
  dialog('Enviar várias fotos', () => {
    const rows = h('ul.list.batch'), status = h('p', { role: 'status' }, `Uma peça por foto, até ${MAX} por vez. As fotos são enviadas à IA para identificar as roupas. Fotografe só a roupa, sem rosto nem dados pessoais.`);
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: act(run) }), pick = btn('Escolher fotos', 'camera', () => file.click(), 'primary');

    async function one(f, row) {
      const say = (t, ...more) => row.querySelector('div').replaceChildren(h('b', {}, t), ...more);
      try {
        const blob = await shrink(f), url = URL.createObjectURL(blob); urls.push(url); row.querySelector('span').replaceChildren(h('img', { src: url, alt: '' })); say('Identificando…');
        const p = { ...blank(), ...(await patient(await toDataUrl(blob), say)) };
        p.photos = [await store.repo.saveImage(blob)]; await store.savePiece(p);
        say(p.name, h('small', {}, CAT[p.category].label)); row.append(btn('Conferir', null, () => pieceForm(ctx, store.piece(p.id))));
        return true;
      } catch (e) { console.warn(e); say('Não foi cadastrada', h('small', {}, e.message)); return false; }
    }
    async function run() {
      const all = [...file.files], files = all.slice(0, MAX); file.value = ''; if (!files.length) return; pick.hidden = true;
      const items = files.map((f) => { const row = h('li', {}, h('span.mini'), h('div', {}, h('b', {}, 'Na fila'))); rows.append(row); return [f, row]; });
      let ok = 0, n = 0;
      for (const [f, row] of items) { if (stop) break; status.textContent = `Identificando ${++n} de ${files.length}. Deixe esta janela aberta.`; if (await one(f, row)) ok++; }
      if (stop) return;
      pick.hidden = false; status.textContent = `${ok} de ${files.length} ${ok === 1 ? 'peça cadastrada' : 'peças cadastradas'}. Confira cada ficha: a IA pode errar.` + (all.length > MAX ? ` ${all.length - MAX} fotos ficaram de fora.` : '');
      toast('Fotos processadas');
    }
    return [status, rows, file, pick];
  }, { wide: true, onclose: () => { stop = true; urls.forEach((x) => URL.revokeObjectURL(x)); } });
}