// Signaler un problème.
import { $, api, echapper, pendant } from './commun.js';

$('#formulaire').addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#envoyer'), 'Envoi…', async () => {
    const { numero, message } = await api('/api/signalements', {
      corps: { sujet: $('#sujet').value, description: $('#description').value, email: $('#email').value },
    });
    $('#formulaire').hidden = true;
    $('#merci').hidden = false;
    $('#merci').innerHTML = `<h2>Signalement n° ${numero}</h2><p>${echapper(message)}</p>`;
    $('#merci').focus();
  });
});
