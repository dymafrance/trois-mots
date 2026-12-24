// Les textes et les réglages que l'équipe peut relire et changer.
// Le texte d'origine est dans reglages/, suivi par git. Une retouche faite à l'écran est gardée à part,
// dans donnees/etat.json : « Revenir au texte d'origine » l'efface.
import fs from 'node:fs';
import path from 'node:path';
import { racine, lire, modifier, erreur } from './donnees.js';

const fichier = (nom) => fs.readFileSync(path.join(racine, 'reglages', nom), 'utf8').trim();
// Un texte long est écrit en liste de lignes dans le JSON, pour rester lisible.
const json = (nom) => JSON.parse(fichier(nom)).map((t) => (Array.isArray(t.texte) ? { ...t, texte: t.texte.join('\n') } : t));

function origine() {
  return {
    consignes: [
      { id: 'consigne', titre: "La consigne de l'assistant", ou: 'Entretien, premier jet, messages aux invités', texte: fichier('consigne.md') },
      { id: 'consigne-margaux', titre: "La consigne de l'assistante du Domaine", ou: 'Widget du Domaine de Valombrelle', texte: fichier('consigne-margaux.md') },
    ],
    relances: json('relances.json'),
    messages: json('messages.json'),
    accompagnement: json('accompagnement.json'),
  };
}

// Tous les textes, chacun avec sa retouche s'il en a une.
export function tousLesReglages() {
  const { retouches } = lire();
  const avecRetouche = (t) => ({ ...t, texte: retouches[t.id] ?? t.texte, retouche: t.id in retouches });
  return Object.fromEntries(Object.entries(origine()).map(([groupe, textes]) => [groupe, textes.map(avecRetouche)]));
}

export function texte(id) {
  const trouve = Object.values(tousLesReglages()).flat().find((t) => t.id === id);
  if (!trouve) throw erreur(404, 'Texte introuvable.');
  return trouve.texte;
}

export function retoucher(id, nouveau) {
  const actuel = texte(id);
  if (!nouveau?.trim()) throw erreur(400, 'Le texte est vide.');
  const choix = Object.values(origine()).flat().find((t) => t.id === id).choix;
  if (choix && !choix.includes(nouveau)) throw erreur(400, `Choisissez parmi : ${choix.join(', ')}.`);
  if (/\bIA\b/.test(actuel) && !/\bIA\b/.test(nouveau)) throw erreur(403, 'Le mot « IA » doit rester dans ce texte : la personne doit savoir à qui elle parle.');
  modifier((etat) => { etat.retouches[id] = nouveau.trim(); });
}

export function revenirALOrigine(id) {
  modifier((etat) => { delete etat.retouches[id]; });
}

// Les couches de garde-fous se règlent dans le fichier, jamais à l'écran : chaque changement reste dans l'historique git.
export const couches = () => json('garde-fous.json');
