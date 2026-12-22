// L'entretien : trois mots pour commencer, puis l'assistant pose ses questions.
import { $, api, ouvrirDiscours, parametre, pendant } from './commun.js';
import { conversation } from './conversation.js';

if (parametre('id')) await entretien();
else depart();

function depart() {
  const formulaire = $('#depart');
  formulaire.hidden = false;
  // Les trois mots donnés sur la page d'accueil arrivent dans l'adresse.
  const mots = new URLSearchParams(location.search).getAll('mot');
  formulaire.querySelectorAll('[name=mot]').forEach((champ, i) => { champ.value = mots[i] ?? ''; });
  formulaire.addEventListener('change', () => { $('#champ-client').hidden = formulaire.usage.value !== 'pro'; });

  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const donnees = new FormData(formulaire);
    pendant($('#commencer'), 'Un instant…', async () => {
      const discours = await api('/api/discours', {
        corps: {
          fete: donnees.get('fete'),
          personne: donnees.get('personne'),
          auteur: donnees.get('auteur'),
          mots: donnees.getAll('mot'),
          client: donnees.get('usage') === 'pro' ? donnees.get('client') || 'Client professionnel' : null,
        },
      });
      location.href = `/entretien?id=${discours.id}`;
    });
  });
}

async function entretien() {
  const discours = await ouvrirDiscours('entretien');
  $('#echange').hidden = false;
  conversation($('#conversation'), {
    nom: "L'assistant IA de Trois Mots",
    sousTitre: 'Il pose les questions, vous racontez',
    invite: 'Racontez, comme ça vient…',
    messages: discours.conversation,
    envoyer: async (message) => (await api(`/api/discours/${discours.id}/reponses`, { corps: { message } })).content,
  });
  $('#premier-jet').addEventListener('click', (e) => pendant(e.currentTarget, "L'assistant écrit…", async () => {
    await api(`/api/discours/${discours.id}/premier-jet`, { methode: 'POST' });
    location.href = `/discours?id=${discours.id}`;
  }));
}
