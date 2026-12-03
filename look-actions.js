// Ações compartilhadas sobre looks: foto do boneco, salvar e vestir.
import { h, btn, dialog, toast, field, act } from '../ui/dom.js';
import { store } from './store.js';
import { outfit } from './outfit.js';
import { uid } from './constants.js';

export const celebrate = (stage) => { if (store.prefs.celebrate && stage?.animator) { stage.focus('corpo', { yaw: 0.12 }); stage.animator.play('comemorar'); } };
function photo(stage) {
  if (!stage) return null; const paused = stage.paused; stage.focus('corpo', { instant: true, yaw: 0.12 }); stage.tick(true); const s = stage.snapshot(360, 480); stage.paused = paused; return s;
}
export function saveLook(stage, { name = '', extra = {}, slots = outfit.slots } = {}) {
  if (!Object.keys(slots).length) return toast('Vista pelo menos uma peça para salvar o look.', 'bad');
  dialog('Salvar look', (close) => {
    const input = h('input', { value: name, maxLength: 60, placeholder: 'Ex.: Aula de sexta', required: true });
    return h('form', { onsubmit: act(async (e) => {
      e.preventDefault(); await store.saveLook({ id: uid(), name: input.value.trim() || 'Meu look', slots: structuredClone(slots), thumb: photo(stage), createdAt: Date.now(), ...extra }); close(); toast('Look salvo em Meus favoritos'); celebrate(stage);
    }) }, field('Nome do look', input), h('div.row.end', {}, btn('Cancelar', null, close), btn('Salvar', 'favoritos', null, 'primary', { type: 'submit' })));
  });
}
export async function wearSlots(stage, slots) {
  if (!stage) throw new Error('O estúdio 3D ainda está carregando.');
  const skipped = await outfit.wearAll(slots); celebrate(stage);
  toast(skipped.length ? `Look vestido. ${skipped.length} ${skipped.length > 1 ? 'peças ficaram' : 'peça ficou'} de fora por não ter molde 3D ou ter sido excluída.` : 'Look vestido no boneco');
}