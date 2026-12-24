// Les messages : ceux de l'assistant aux invités, et les relances de Trois Mots.
// Une relance part seulement si la personne a donné son accord, et chacune permet de dire stop.
// La boîte d'envoi est simulée : aucun e-mail ne part, les messages sont rangés dans donnees/etat.json.
import { aParis, lire, modifier, nouvelId, trouver, erreur } from './donnees.js';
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
export const presentation = (discours) => `Je suis l'assistant IA de Trois Mots. J'écris pour ${discours.auteur}.\n\n`;
export const expediteur = (discours) => `L'assistant IA, pour ${discours.auteur}`;

// Au premier message, l'invité apprend qu'on garde son nom et ses coordonnées, qui nous les a donnés, et pour quoi.
// La ligne s'ajoute ici, après le modèle ou la relecture : personne ne peut l'oublier. Une fois suffit.
const infoDonnees = (discours, { telephone }) => `\n\n${discours.auteur} a donné ${telephone ? 'votre nom, votre adresse et votre numéro' : 'votre nom et votre adresse'} à Trois Mots, pour vous demander un souvenir. Nous les gardons aussi longtemps que le discours. Pour les voir, les corriger ou les faire retirer : Vos données`;
const dejaInforme = (a, info) => lire().boite.some((m) => m.a === a && m.corps.endsWith(info));

// Tout e-mail aux invités passe par ici. `envoi` dit qui l'envoie : « assistant », ou « relu » par la personne.
// La présentation s'ajoute ici, après le modèle : aucune consigne cachée dans un message reçu ne peut la retirer.
function composer({ invite, objet, corps, envoi }) {
  const discours = discoursDe(invite.discours);
  const a = `${invite.nom} <${invite.email}>`;
  const info = infoDonnees(discours, invite);
  return {
    discours: discours.id,
    de: `${envoi === 'assistant' ? expediteur(discours) : discours.auteur} <${discours.adresse ?? 'moi@example.com'}>`,
    a,
    objet,
    corps: (envoi === 'assistant' ? presentation(discours) : '') + corps.trimEnd() + (dejaInforme(a, info) ? '' : info),
    envoi,
  };
}

export function deposer(message, action) {
  const depose = { id: nouvelId('message'), date: new Date().toISOString(), ...message };
  modifier((etat) => { etat.boite.unshift(depose); });
  journaliser({ fonction: 'Messages', action, detail: `${message.discours ? `Discours ${message.discours}, à` : 'À'} ${message.a}`, noms: [message.a.split(/ <|, /)[0]] });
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

// L'accord pour recevoir nos relances : une case, jamais cochée d'avance. On garde l'adresse et la date.
const adresseDe = (discours) => (discours.adresse ?? 'moi@example.com').toLowerCase();
export const accordDe = (idDiscours) => lire().accords?.[adresseDe(discoursDe(idDiscours))]?.date ?? null;

const COURRIEL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
function courrielValide(courriel) {
  if (!COURRIEL.test(courriel?.trim() ?? '')) throw erreur(400, 'Écrivez une adresse complète, par exemple prenom@example.com.');
  return courriel.trim();
}

export function donnerAccord(courriel) {
  const adresse = courrielValide(courriel).toLowerCase();
  modifier((etat) => { etat.accords = { ...etat.accords, [adresse]: { date: new Date().toISOString() } }; });
  journaliser({ fonction: 'Messages', action: 'Accord reçu pour les relances' });
}

// Le lien « Ne plus recevoir ces messages » d'une relance.
export function arreterRelances(idMessage) {
  const message = lire().boite.find((m) => m.id === idMessage && m.envoi === 'relance');
  if (!message) throw erreur(404, 'Ce lien ne marche plus. Écrivez-nous à bonjour@example.com.');
  modifier((etat) => { delete etat.accords?.[adresseDe(discoursDe(message.discours))]; });
  journaliser({ fonction: 'Messages', action: 'Accord retiré pour les relances' });
}

// Renoncer à un achat : on accuse réception, avec la date, l'heure et ce que la personne a déclaré.
export function accuserRetractation({ nom, commande, courriel }) {
  if (!nom?.trim() || !commande?.trim()) throw erreur(400, 'Donnez votre nom et votre numéro de commande.');
  const [qui, quoi, adresse] = [nom.trim(), commande.trim().slice(0, 60), courrielValide(courriel)];
  return deposer({
    de: 'Trois Mots <bonjour@example.com>',
    a: `${qui} <${adresse}>`,
    objet: 'Nous avons reçu votre rétractation',
    corps: `Bonjour ${qui},\n\nVous renoncez à votre contrat avec Trois Mots. Nous avons reçu votre demande le ${aParis(new Date())}, heure de Paris.\n\nVotre déclaration\nNom : ${qui}\nCommande : ${quoi}\nAdresse : ${adresse}\n\nNous retrouvons la commande, puis nous vous remboursons en quatorze jours au plus. Gardez ce message : c'est votre preuve.\n\nL'équipe de Trois Mots`,
    envoi: 'accuse',
  }, 'Rétractation reçue, accusé envoyé');
}

// La dernière ligne de chaque relance. Elle s'ajoute ici : aucun changement du texte ne la retire.
const DIRE_STOP = 'Ne plus recevoir ces messages';

// Une relance de Trois Mots à quelqu'un qui n'a pas encore acheté. La première ligne du texte donne l'objet.
export function remplirRelance(idRelance, idDiscours) {
  const { personne, auteur } = discoursDe(idDiscours);
  const rempli = texte(idRelance).replaceAll('{personne}', personne).replaceAll('{prenom}', auteur.split(' ')[0]);
  const [premiere, ...suite] = rempli.split('\n');
  return { objet: premiere.replace(/^Objet\s*:\s*/i, ''), corps: `${suite.join('\n').trim()}\n\n${DIRE_STOP}` };
}

export function envoyerRelance(idRelance, idDiscours) {
  const discours = discoursDe(idDiscours);
  if (!accordDe(idDiscours)) throw erreur(403, `${discours.auteur} n'a pas accepté nos messages : la relance ne part pas.`);
  return deposer({
    discours: discours.id,
    de: 'Trois Mots <bonjour@example.com>',
    a: `${discours.auteur} <${discours.adresse ?? 'moi@example.com'}>`,
    ...remplirRelance(idRelance, idDiscours),
    envoi: 'relance',
  }, 'Relance envoyée');
}
