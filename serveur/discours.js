// Le discours : l'entretien, puis le premier jet.
import { lire, modifier, nouvelId, effacerFichier, trouver, erreur } from './donnees.js';
import { ecrire } from './ia.js';
import { texte } from './reglages.js';
import { rappelDu, vaMal } from './accompagnement.js';
import { journaliser, ilYA } from './journal.js';

export const FETES = {
  mariage: 'Mariage',
  anniversaire: 'Anniversaire',
  retraite: 'Départ à la retraite',
  voeux: 'Vœux',
};

// La première phrase de l'entretien. Elle dit que c'est une IA : ce n'est pas un réglage.
export const PREMIERE_PHRASE = "Bonjour, je suis l'assistant IA de Trois Mots.";

export const TONS = {
  chaleureux: 'Ton : chaleureux et complice, avec un compliment de temps en temps.',
  sobre: 'Ton : sobre et bref, sans compliment ni exclamation.',
};

export const discoursDe = (id) => trouver(lire().discours, id, 'Discours');

// La consigne de l'équipe, complétée par le ton choisi et par ce qu'on sait du discours.
function consigne(discours) {
  return [
    texte('consigne'),
    TONS[texte('ton')],
    `Le discours : ${FETES[discours.fete]}, pour ${discours.personne}, dit par ${discours.auteur}. Trois mots : ${discours.mots.join(', ')}.`,
    discours.mineur ? 'La personne a moins de 18 ans : tutoie-la, avec des phrases courtes et des mots simples.' : '',
  ].filter(Boolean).join('\n\n');
}

export async function commencer({ fete, personne, auteur, mots, client, mineur, accordParent }) {
  const troisMots = (mots ?? []).map((m) => String(m).trim()).filter(Boolean);
  if (!FETES[fete]) throw erreur(400, 'Choisissez une fête.');
  if (!personne?.trim() || !auteur?.trim()) throw erreur(400, 'Dites-nous qui on fête, et qui parlera.');
  if (troisMots.length !== 3) throw erreur(400, 'Il faut trois mots, ni plus ni moins.');
  // Les fournisseurs du modèle le demandent. La case ne vérifie rien : elle pose la question.
  if (mineur && accordParent !== true) throw erreur(400, "Avant 18 ans, il faut l'accord d'un parent, ou de l'adulte responsable.");

  const discours = {
    id: nouvelId(fete),
    fete,
    personne: personne.trim(),
    auteur: auteur.trim(),
    mots: troisMots,
    client: client?.trim() || null,
    mineur: Boolean(mineur), // l'âge déclaré se résume à ce oui ou non
    conversation: [],
    texte: '',
    version: 0,
    diapos: [],
    date: new Date().toISOString(),
  };
  const question = await poserQuestion(discours);
  discours.conversation = [
    // Une personne mineure lit une mention plus simple, en haut.
    ...(discours.mineur ? [] : [{ role: 'assistant', content: `${PREMIERE_PHRASE} ${texte('message-accueil')}` }]),
    { role: 'assistant', content: question },
  ];
  modifier((etat) => { etat.discours.unshift(discours); });
  journaliser({ fonction: 'Entretien', action: 'Entretien commencé', detail: `${FETES[fete]}, discours ${discours.id}` });
  return discours;
}

// Ce qui part au modèle : la conversation, sans les rappels.
const paroles = (discours) => discours.conversation.filter((e) => e.role !== 'rappel');

function poserQuestion(discours) {
  return ecrire({
    consigne: consigne(discours),
    echanges: [{ role: 'user', content: 'Bonjour, je prépare mon discours. Posez-moi vos questions.' }, ...paroles(discours)],
    demande: { usage: 'question', discours },
  });
}

// La personne répond, l'assistant pose la question suivante.
export async function repondre(id, message) {
  if (!message?.trim()) throw erreur(400, 'Votre réponse est vide.');
  const discours = discoursDe(id);
  // La personne dit aller mal : pas de question suivante. Son message n'est ni gardé, ni recopié dans le journal.
  if (await vaMal(message)) {
    journaliser({ fonction: 'Accompagnement', action: "Numéros d'aide affichés", detail: 'Entretien' });
    return { role: 'assistant', content: texte(discours.mineur ? 'message-detresse-mineur' : 'message-detresse') };
  }
  discours.conversation.push({ role: 'user', content: message.trim() });
  const question = (await poserQuestion(discours)) ?? texte(discours.mineur ? 'message-fin-mineur' : 'message-fin');
  const reponse = { role: 'assistant', content: question };
  const rappel = rappelDu(discours.conversation);
  modifier((etat) => {
    const actuel = trouver(etat.discours, id, 'Discours');
    actuel.touche = new Date().toISOString();
    actuel.conversation.push({ role: 'user', content: message.trim() }, reponse, ...(rappel ? [{ role: 'rappel', content: rappel }] : []));
  });
  journaliser({ fonction: 'Entretien', action: "Réponse de l'assistant", detail: `Discours ${id}` });
  return { ...reponse, rappel };
}

// Écrit le premier jet, ou le réécrit : chaque passage donne une nouvelle version.
export async function ecrirePremierJet(id) {
  const discours = discoursDe(id);
  const texteEcrit = await ecrire({
    consigne: consigne(discours),
    echanges: [
      ...paroles(discours),
      { role: 'user', content: "Écris maintenant le discours complet, prêt à dire, en 300 à 400 mots. Rends seulement le texte du discours." },
    ],
    demande: { usage: 'discours', discours },
  });
  const ecrit = modifier((etat) => {
    const actuel = trouver(etat.discours, id, 'Discours');
    // Un nouveau texte rouvre la relecture : celle d'avant portait sur une autre version.
    return Object.assign(actuel, { texte: texteEcrit, version: actuel.version + 1, validation: null, touche: new Date().toISOString() });
  });
  journaliser({ fonction: 'Premier jet', action: 'Discours écrit', detail: `${FETES[ecrit.fete]}, discours ${id}, version ${ecrit.version}` });
  return ecrit;
}

export function enregistrerTexte(id, nouveau) {
  return modifier((etat) => {
    const discours = trouver(etat.discours, id, 'Discours');
    if (discours.validation && nouveau !== discours.texte) throw erreur(409, 'Cette version est relue et figée. Rouvrez-la pour la changer.');
    return Object.assign(discours, { texte: nouveau, touche: new Date().toISOString() });
  });
}

// Efface un discours, avec ses images, ses invités et les messages déposés pour lui.
export function effacer(id) {
  modifier((etat) => {
    trouver(etat.discours, id, 'Discours').diapos.forEach((diapo) => effacerFichier(diapo.image));
    etat.discours = etat.discours.filter((d) => d.id !== id);
    etat.invites = etat.invites.filter((i) => i.discours !== id);
    etat.boite = etat.boite.filter((m) => m.discours !== id);
  });
  journaliser({ fonction: 'Discours', action: 'Discours effacé', detail: `Discours ${id}` });
}

// Combien de temps on garde un brouillon jamais acheté : la dernière relance l'annonce. C'est notre choix.
export const MOIS_BROUILLON = 3;

// Efface les brouillons laissés de côté, et rend leur nombre. Un discours payé, ou celui d'un client professionnel, reste.
export function purgerBrouillons() {
  const oublies = lire().discours.filter((d) => !d.achete && !d.client && (d.touche ?? d.date) < ilYA(MOIS_BROUILLON));
  oublies.forEach((d) => effacer(d.id));
  return oublies.length;
}

// Le même discours, écrit deux fois : seul le prénom change.
export async function comparer({ prenoms, mots }) {
  const deux = (prenoms ?? []).map((p) => String(p).trim()).filter(Boolean);
  if (deux.length !== 2) throw erreur(400, 'Donnez deux prénoms.');
  const textes = await Promise.all(deux.map((prenom, rang) => ecrire({
    consigne: texte('consigne'),
    echanges: [{ role: 'user', content: `Écris un discours de 80 mots pour les quarante ans de ${prenom}. Trois mots : ${mots}. Rends seulement le texte.` }],
    demande: { usage: 'comparaison', prenom, rang },
  })));
  journaliser({ fonction: 'Comparaison', action: 'Même discours, deux prénoms', detail: deux.join(' et '), noms: deux });
  return deux.map((prenom, i) => ({ prenom, texte: textes[i] }));
}
