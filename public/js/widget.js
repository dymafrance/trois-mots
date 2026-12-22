// La fenêtre de conversation posée chez un client.
import { api, parametre } from './commun.js';
import { conversation } from './conversation.js';

const prenom = parametre('prenom') || 'Assistant';
const { message } = await api('/api/accueil');
const { mode } = await api('/api/etat');
document.querySelector('.mode').hidden = mode !== 'simule';
const echanges = [{ role: 'assistant', content: message }];

conversation(document.querySelector('#conversation'), {
  nom: `${prenom}, l'assistante IA du Domaine`,
  sousTitre: 'Domaine de Valombrelle',
  invite: 'Votre question…',
  messages: echanges,
  envoyer: async (question) => {
    const { reponse } = await api('/api/accueil', { corps: { echanges: [...echanges, { role: 'user', content: question }] } });
    echanges.push({ role: 'user', content: question }, { role: 'assistant', content: reponse });
    return reponse;
  },
});
