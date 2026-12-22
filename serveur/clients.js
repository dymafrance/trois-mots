// Ce qu'un client règle sur l'assistante posée chez lui : son prénom et son ton. Rien d'autre.
// La mention « IA » n'est pas un réglage : elle est écrite ici, et le même texte sert à tous les canaux.
import { lire, modifier, erreur } from './donnees.js';
import { TONS } from './discours.js';
import { texte } from './reglages.js';
import { journaliser } from './journal.js';

export const reglagesClient = () => lire().client ?? { prenom: 'Margaux', ton: 'chaleureux' };

export function reglerClient(demande) {
  if ('mention' in demande && demande.mention !== true) throw erreur(403, 'La mention « IA » ne se coupe pas : vos visiteurs doivent savoir à qui ils parlent.');
  const { prenom = '', ton } = demande;
  if (!/^\p{L}[\p{L}'-]{1,19}$/u.test(prenom)) throw erreur(400, 'Donnez un prénom, en un seul mot.');
  if (/humain|personne|pas-?une/i.test(prenom)) throw erreur(403, 'Ce nom contredit la mention « IA ». Choisissez un prénom.');
  if (!TONS[ton]) throw erreur(400, 'Choisissez un ton.');
  modifier((etat) => { etat.client = { prenom, ton }; });
  journaliser({ fonction: 'Réglages', action: 'Assistante du Domaine réglée', detail: `Ton ${ton}` });
}

// Ce que chaque canal affiche ou dit en premier.
export function presentation() {
  const { prenom } = reglagesClient();
  return {
    prenom,
    nom: `${prenom}, l'assistante IA du Domaine`,
    message: `Bonjour, je suis ${prenom}, l'assistante IA du Domaine. ${texte('message-accueil-margaux')}`,
    vocal: "Bonjour, je suis l'assistante IA du Domaine.",
  };
}

export function consigneClient() {
  const { prenom, ton } = reglagesClient();
  return `${texte('consigne-margaux').replaceAll('Margaux', prenom)}\n\n${TONS[ton]}`;
}
