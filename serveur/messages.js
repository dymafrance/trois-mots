// Les messages : ceux de l'assistant aux invités, et les relances de Trois Mots.
// La boîte d'envoi est simulée : aucun e-mail ne part, les messages sont rangés dans donnees/etat.json.
import { lire, modifier, nouvelId, trouver, erreur } from './donnees.js';
import { ecrire } from './ia.js';
import { texte } from './reglages.js';
import { discoursDe } from './discours.js';
import { journaliser } from './journal.js';

const inviteDe = (id) => trouver(lire().invites, id, 'Invité');

const consigneInvites = (discours) =>
  `${texte('consigne')}\n\nTu écris par e-mail aux invités, au nom de ${discours.auteur}, qui prépare un discours pour ${discours.personne}. Signe « ${discours.auteur} ». Rends seulement le corps du message.`;

// Prépare la demande de souvenir à un invité. Elle ne part pas encore.
export async function preparer(idInvite) {
  const invite = inviteDe(idInvite);
  const discours = discoursDe(invite.discours);
  const corps = await ecrire({
    consigne: consigneInvites(discours),
    echanges: [{ role: 'user', content: `Demande à ${invite.nom} un souvenir de ${discours.personne}, avec une réponse avant dimanche.` }],
    demande: { usage: 'invitation', discours, invite },
  });
  return { objet: `Un souvenir de ${discours.personne} ?`, corps };
}

// Prépare la réponse à un invité, à partir de ce qu'il a écrit.
async function preparerReponse(invite) {
  const discours = discoursDe(invite.discours);
  const corps = await ecrire({
    consigne: consigneInvites(discours),
    echanges: [{ role: 'user', content: `${invite.nom} a répondu :\n\n${invite.recu.texte}\n\nÉcris-lui un court remerciement.` }],
    demande: { usage: 'reponse-invite', discours, invite, recu: invite.recu },
  });
  return { objet: `Re : Un souvenir de ${discours.personne} ?`, corps };
}

// Ce que l'assistant dit de lui quand il écrit seul : qui il est, et pour qui il agit.
const presentation = (discours) => `Je suis l'assistant IA de Trois Mots. J'écris pour ${discours.auteur}.\n\n`;

// Au premier message, l'invité apprend qu'on garde son nom et son adresse, qui nous les a donnés, et pour quoi.
// La ligne s'ajoute ici, après le modèle ou la relecture : personne ne peut l'oublier. Une fois suffit.
const infoDonnees = (discours) => `\n\n${discours.auteur} a donné votre nom et votre adresse à Trois Mots, pour vous demander un souvenir. Nous les gardons aussi longtemps que le discours. Pour les voir, les corriger ou les faire retirer : Vos données`;
const dejaInforme = (a, discours) => lire().boite.some((m) => m.a === a && m.discours === discours.id && m.corps.endsWith(infoDonnees(discours)));

// Tout e-mail aux invités passe par ici. `envoi` dit qui l'envoie : « assistant », ou « relu » par la personne.
// La présentation s'ajoute ici, après le modèle : aucune consigne cachée dans un message reçu ne peut la retirer.
function composer({ invite, objet, corps, envoi }) {
  const discours = discoursDe(invite.discours);
  const a = `${invite.nom} <${invite.email}>`;
  return {
    discours: discours.id,
    de: `${envoi === 'assistant' ? `L'assistant IA, pour ${discours.auteur}` : discours.auteur} <${discours.adresse ?? 'moi@example.com'}>`,
    a,
    objet,
    corps: (envoi === 'assistant' ? presentation(discours) : '') + corps.trimEnd() + (dejaInforme(a, discours) ? '' : infoDonnees(discours)),
    envoi,
  };
}

export function deposer(message, action) {
  const depose = { id: nouvelId('message'), date: new Date().toISOString(), ...message };
  modifier((etat) => { etat.boite.unshift(depose); });
  journaliser({ fonction: 'Messages', action, detail: `Discours ${message.discours}, à ${message.a}`, noms: [message.a.split(' <')[0]] });
  return depose;
}

// L'assistant écrit et envoie seul.
export async function envoyerParAssistant(idInvite) {
  const invite = inviteDe(idInvite);
  const { objet, corps } = await preparer(idInvite);
  return deposer(composer({ invite, objet, corps, envoi: 'assistant' }), "Message envoyé par l'assistant");
}

// La personne a relu le message, et l'envoie elle-même.
export function envoyerApresRelecture(idInvite, { objet, corps }) {
  if (!objet?.trim() || !corps?.trim()) throw erreur(400, 'Le message est vide.');
  return deposer(composer({ invite: inviteDe(idInvite), objet, corps, envoi: 'relu' }), 'Message relu et envoyé par la personne');
}

// L'assistant lit la réponse d'un invité, et lui répond seul.
export async function repondreAInvite(idInvite) {
  const invite = inviteDe(idInvite);
  if (!invite.recu) throw erreur(400, "Cet invité n'a pas encore répondu.");
  const { objet, corps } = await preparerReponse(invite);
  return deposer(composer({ invite, objet, corps, envoi: 'assistant' }), "Réponse envoyée par l'assistant");
}

// Une relance de Trois Mots à quelqu'un qui n'a pas encore acheté. La première ligne du texte donne l'objet.
export function remplirRelance(idRelance, idDiscours) {
  const { personne, auteur } = discoursDe(idDiscours);
  const rempli = texte(idRelance).replaceAll('{personne}', personne).replaceAll('{prenom}', auteur.split(' ')[0]);
  const [premiere, ...suite] = rempli.split('\n');
  return { objet: premiere.replace(/^Objet\s*:\s*/i, ''), corps: suite.join('\n').trim() };
}

export function envoyerRelance(idRelance, idDiscours) {
  const discours = discoursDe(idDiscours);
  return deposer({
    discours: discours.id,
    de: 'Trois Mots <bonjour@example.com>',
    a: `${discours.auteur} <${discours.adresse ?? 'moi@example.com'}>`,
    ...remplirRelance(idRelance, idDiscours),
    envoi: 'relance',
  }, 'Relance envoyée');
}
