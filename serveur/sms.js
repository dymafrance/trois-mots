// Le SMS à un invité qui n'a pas répondu à l'e-mail : court, écrit et envoyé par l'assistant.
import { lire, trouver, erreur } from './donnees.js';
import { ecrire } from './ia.js';
import { texte } from './reglages.js';
import { discoursDe } from './discours.js';
import { deposer, expediteur, presentation } from './messages.js';

export async function envoyerSms(idInvite) {
  const invite = trouver(lire().invites, idInvite, 'Invité');
  if (!invite.telephone) throw erreur(400, "Cet invité n'a pas donné son numéro.");
  const discours = discoursDe(invite.discours);
  const corps = await ecrire({
    consigne: `${texte('consigne')}\n\nTu écris un SMS de deux phrases à un invité, au nom de ${discours.auteur}. Signe « ${discours.auteur} ». Rends seulement le SMS.`,
    echanges: [{ role: 'user', content: `Relance ${invite.nom} : il nous manque son souvenir de ${discours.personne}.` }],
    demande: { usage: 'sms', discours, invite },
  });
  return deposer({ discours: discours.id, de: expediteur(discours), a: `${invite.nom}, ${invite.telephone}`, corps: presentation(discours) + corps, envoi: 'sms' }, "SMS envoyé par l'assistant");
}
