// La fenêtre de conversation posée chez un client.
import { api } from './commun.js';
import { conversation } from './conversation.js';
import { parler } from './widget-echange.js';

const { nom, message } = await api('/api/accueil');
const { mode } = await api('/api/etat');
document.querySelector('.mode').hidden = mode !== 'simule';

conversation(document.querySelector('#conversation'), { nom, sousTitre: 'Domaine de Valombrelle', invite: 'Votre question…', ...parler(message) });

// Au clavier : la fenêtre s'ouvre sur le champ, et Échap la referme.
const champ = document.querySelector('#reponse');
if (parent !== window) champ.focus();
addEventListener('message', (e) => { if (e.source === parent && e.data === 'trois-mots:ouvrir') champ.focus(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') parent.postMessage('trois-mots:fermer', '*'); });
