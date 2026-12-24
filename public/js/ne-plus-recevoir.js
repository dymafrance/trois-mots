// Le lien en bas de chaque relance mène ici. Un clic retire l'accord.
import { $, api, parametre, pendant } from './commun.js';

$('#arreter').addEventListener('click', (e) => pendant(e.currentTarget, 'Un instant…', async () => {
  await api(`/api/messages/${encodeURIComponent(parametre('message') ?? '')}/stop`, { methode: 'POST' });
  $('#demande').hidden = true;
  $('#fait').hidden = false;
  $('#fait').focus();
}));
