// Le canal de signalement : reçu, pris en charge, corrigé. Chaque étape laisse une ligne au journal.
import { modifier, trouver, erreur } from './donnees.js';
import { journaliser } from './journal.js';

export const SUJETS = ['Texte du discours', 'Image du diaporama', 'Message reçu', 'Mes données personnelles', 'Autre'];
export const ETAPES = ['reçu', 'pris en charge', 'corrigé'];

export function signaler({ sujet, description, email }) {
  if (!description?.trim()) throw erreur(400, 'Dites-nous ce qui ne va pas.');
  const signalement = modifier((etat) => {
    const nouveau = {
      id: `signalement-${etat.signalements.length + 1}`,
      numero: etat.signalements.length + 1,
      date: new Date().toISOString(),
      sujet: SUJETS.includes(sujet) ? sujet : 'Autre',
      description: description.trim(),
      email: email?.trim() || null,
      etape: 'reçu',
      suivi: [],
    };
    etat.signalements.unshift(nouveau);
    return nouveau;
  });
  journaliser({ fonction: 'Signalement', action: 'Signalement reçu', detail: `N° ${signalement.numero}, ${signalement.sujet}` });
  return signalement;
}

export function avancer(id, { etape, qui, note }) {
  if (!ETAPES.includes(etape)) throw erreur(400, 'Étape inconnue.');
  if (etape === 'corrigé' && !note?.trim()) throw erreur(400, 'Écrivez ce qui a été corrigé.');
  const signalement = modifier((etat) => {
    const s = trouver(etat.signalements, id, 'Signalement');
    s.etape = etape;
    s.suivi.push({ date: new Date().toISOString(), etape, qui, note: note?.trim() || '' });
    return s;
  });
  journaliser({ fonction: 'Signalement', action: `Signalement ${etape}`, detail: `N° ${signalement.numero}, par ${qui}`, noms: [] });
  return signalement;
}
