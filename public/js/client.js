// L'espace du client : il règle son assistante, et voit chaque canal tel que ses visiteurs le reçoivent.
import { $, api, pendant } from './commun.js';
import { conversation } from './conversation.js';
import { parler } from './widget-echange.js';

const formulaire = $('#reglages');

async function afficher() {
  const [reglages, accueil] = await Promise.all([api('/api/client'), api('/api/accueil')]);
  formulaire.prenom.value = reglages.prenom;
  formulaire.ton.value = reglages.ton;
  $('#vocal').textContent = accueil.vocal;
  conversation($('#messagerie'), { nom: accueil.nom, sousTitre: 'Domaine de Valombrelle', invite: 'Votre message…', ...parler(accueil.message) });
}

formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#enregistrer'), 'Enregistrement…', async () => {
    await api('/api/client', { methode: 'PUT', corps: { prenom: formulaire.prenom.value.trim(), ton: formulaire.ton.value } });
    await afficher();
  });
});
afficher();
