// La fenêtre de conversation posée chez un client.
import { api } from './commun.js';
import { conversation } from './conversation.js';
import { parler } from './widget-echange.js';

const { nom, message } = await api('/api/accueil');
const { mode } = await api('/api/etat');
document.querySelector('.mode').hidden = mode !== 'simule';

conversation(document.querySelector('#conversation'), { nom, sousTitre: 'Domaine de Valombrelle', invite: 'Votre question…', ...parler(message) });
