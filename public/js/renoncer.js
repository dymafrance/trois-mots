// Renoncer à un achat : trois lignes, une confirmation, et un accusé de réception daté.
import { $, api, pendant } from './commun.js';
import { email } from './email.js';

$('#formulaire').addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#confirmer'), 'Un instant…', async () => {
    const accuse = await api('/api/retractations', { corps: { nom: $('#nom').value, commande: $('#commande').value, courriel: $('#courriel').value } });
    $('#formulaire').hidden = true;
    $('#recu').innerHTML = `<h2>C'est fait</h2><p class="avis">Votre accusé de réception est dans la boîte d'envoi simulée. Aucun e-mail n'est parti.</p>${email(accuse)}`;
    $('#recu').hidden = false;
    $('#recu').focus();
  });
});
