// L'échange avec l'assistante d'un client, le même pour le widget et pour la messagerie.
import { api } from './commun.js';

export function parler(premierMessage) {
  const echanges = [{ role: 'assistant', content: premierMessage }];
  return {
    messages: echanges,
    envoyer: async (question) => {
      const { reponse, aOublier } = await api('/api/accueil', { corps: { echanges: [...echanges, { role: 'user', content: question }] } });
      if (!aOublier) echanges.push({ role: 'user', content: question }, { role: 'assistant', content: reponse });
      return reponse;
    },
  };
}
