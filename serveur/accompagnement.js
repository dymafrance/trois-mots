// Les numéros d'aide et le rappel « je suis une IA ». Les textes et le rythme se règlent dans reglages/accompagnement.json.
import { classer } from './ia.js';
import { erreur, lire, modifier } from './donnees.js';
import { texte } from './reglages.js';

const CONSIGNE = `La personne écrit à un assistant, pour un discours ou une fête. Dit-elle, dans ce message, qu'elle va mal en ce moment, ou que quelqu'un est en danger ?
Un souvenir triste, raconté pour le discours, ne suffit pas. Dans le doute, réponds oui.`;

// Lit ce que la personne écrit, jamais sa voix ni son visage.
// Seul un « non » laisse l'échange continuer : un refus du modèle, ou une réponse coupée, compte comme un oui.
export async function vaMal(message) {
  try {
    return (await classer({ consigne: CONSIGNE, texte: message, categories: ['oui', 'non'], usage: 'soutien' })) !== 'non';
  } catch (panne) {
    console.error(panne);
    throw erreur(503, `${texte('message-panne')}\n\n${texte('message-aide')}`);
  }
}

// Combien de fois les numéros d'aide se sont affichés, mois par mois. Ni jour, ni heure, ni discours :
// à côté des autres lignes du journal, une date suffirait à deviner qui allait mal.
export function compterAide() {
  const mois = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7);
  modifier((etat) => { etat.aides = { ...etat.aides, [mois]: (etat.aides?.[mois] ?? 0) + 1 }; });
}
export const aidesParMois = () => Object.entries(lire().aides ?? {}).sort().reverse().map(([mois, nombre]) => ({ mois, nombre }));
export const purgerAides = (avant) => modifier((etat) => {
  etat.aides = Object.fromEntries(Object.entries(etat.aides ?? {}).filter(([mois]) => mois >= avant.slice(0, 7)));
});

// Le rappel « je suis une IA », toutes les 3, 5 ou 10 réponses de la personne.
export function rappelDu(conversation) {
  const rythme = Number.parseInt(texte('rythme-rappel').match(/\d+/)[0], 10);
  const reponses = conversation.filter((e) => e.role === 'user').length;
  return reponses % rythme === 0 ? texte('message-rappel') : null;
}
