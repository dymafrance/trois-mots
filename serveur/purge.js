// Ce qui a trop vieilli s'efface : au démarrage du serveur, puis chaque jour.
import { lire, modifier } from './donnees.js';
import { journaliser, purgerJournal, MOIS_JOURNAL } from './journal.js';
import { purgerBrouillons, MOIS_BROUILLON } from './discours.js';

export function purger() {
  const brouillons = purgerBrouillons();
  const lignes = purgerJournal();
  modifier((etat) => { etat.purge = { date: new Date().toISOString(), lignes, brouillons }; });
  if (lignes || brouillons) journaliser({ fonction: 'Purge', action: 'Données trop vieilles effacées', detail: `${lignes} ligne(s) du journal, ${brouillons} brouillon(s)` });
  return lire().purge;
}

export function purgerChaqueJour() {
  purger();
  setInterval(purger, 24 * 60 * 60 * 1000).unref();
}

export const durees = () => ({ moisJournal: MOIS_JOURNAL, moisBrouillon: MOIS_BROUILLON, derniere: lire().purge ?? null });
