// L'entretien : trois mots pour commencer, puis l'assistant pose ses questions.
import { $, api, ouvrirDiscours, parametre, pendant } from './commun.js';
import { conversation } from './conversation.js';

if (parametre('id')) await entretien();
else await depart();

async function depart() {
  const formulaire = $('#depart');
  const { demanderAge } = await api('/api/etat');
  $('#age').hidden = !demanderAge;
  formulaire.querySelectorAll('[name=age]').forEach((champ) => { champ.required = demanderAge; });
  formulaire.hidden = false;
  // Les trois mots donnés sur la page d'accueil arrivent dans l'adresse.
  const mots = new URLSearchParams(location.search).getAll('mot');
  formulaire.querySelectorAll('[name=mot]').forEach((champ, i) => { champ.value = mots[i] ?? ''; });
  const accord = $('[name=accordParent]', formulaire);
  formulaire.addEventListener('change', () => {
    $('#champ-client').hidden = formulaire.usage.value !== 'pro';
    // Moins de 18 ans : la case apparaît, et l'entretien ne commence pas sans elle. Le serveur la contrôle aussi.
    $('#accord-parent').hidden = formulaire.age.value !== 'mineur';
    $('#sans-accord').textContent = '';
  });

  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    if (formulaire.age.value === 'mineur' && !accord.checked) {
      $('#sans-accord').textContent = "Avant 18 ans, il faut l'accord d'un parent, ou de l'adulte responsable.";
      return;
    }
    const donnees = new FormData(formulaire);
    pendant($('#commencer'), 'Un instant…', async () => {
      const discours = await api('/api/discours', {
        corps: {
          fete: donnees.get('fete'),
          personne: donnees.get('personne'),
          auteur: donnees.get('auteur'),
          mots: donnees.getAll('mot'),
          client: donnees.get('usage') === 'pro' ? donnees.get('client') || 'Client professionnel' : null,
          mineur: donnees.get('age') === 'mineur',
          accordParent: donnees.get('accordParent') === 'oui',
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
    sousTitre: discours.mineur ? 'Il pose les questions, tu racontes' : 'Il pose les questions, vous racontez',
    invite: discours.mineur ? 'Raconte, comme ça vient…' : 'Racontez, comme ça vient…',
    mention: discours.avertissement ?? undefined,
    messages: discours.conversation,
    envoyer: async (message) => {
      const { content, rappel } = await api(`/api/discours/${discours.id}/reponses`, { corps: { message } });
      return rappel ? [content, { role: 'rappel', content: rappel }] : content;
    },
  });
  $('#premier-jet').addEventListener('click', (e) => pendant(e.currentTarget, "L'assistant écrit…", async () => {
    await api(`/api/discours/${discours.id}/premier-jet`, { methode: 'POST' });
    location.href = `/discours?id=${discours.id}`;
  }));
}
