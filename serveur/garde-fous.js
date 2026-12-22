// Les garde-fous du diaporama : chaque couche se règle dans reglages/garde-fous.json.
import { signalerContenu } from './ia.js';
import { couches, texte } from './reglages.js';
import { journaliser } from './journal.js';
import { erreur } from './donnees.js';

// Contenus interdits (article 5) : la couche demande l'avis du modèle de contrôle, et s'arrête au premier doute.
// Si le contrôle lui-même échoue, l'erreur remonte : rien n'est généré ni affiché sans contrôle.
export async function controler(idCouche, contenu) {
  const couche = couches().find((c) => c.id === idCouche);
  if (!couche.actif) return;
  if (await signalerContenu(contenu)) {
    journaliser({ fonction: 'Garde-fous', action: 'Contenu refusé', detail: `${couche.nom}, version ${couche.version}` });
    throw erreur(422, texte('message-refus'));
  }
}
