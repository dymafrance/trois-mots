// Les droits des personnes citées : retrouver, retirer une phrase, corriger, effacer.
import { lire, modifier, trouver, erreur } from './donnees.js';
import { journaliser, motEntier } from './journal.js';
import { deposer } from './messages.js';

const PHRASE = /[^.!?…\n]+[.!?…]+[ »”"]*|[^.!?…\n]+|\n/g;

function nomDemande(nom) {
  if (!nom?.trim() || nom.trim().length < 2) throw erreur(400, 'Donnez le nom à chercher.');
  return nom.trim();
}

// Chaque texte de l'application où un nom peut se trouver : `objet[cle]`, et le nom de l'endroit.
// `titre` : un nom qui porte le discours ou le message. Il se corrige, mais il ne s'efface qu'avec le discours entier.
// `parti` : un message déjà envoyé. Il ne se découpe pas phrase par phrase.
function* textes(etat) {
  for (const d of etat.discours) {
    const ici = (objet, cle, quoi, titre = false) => ({ objet, cle, ou: `Discours pour ${d.personne} · ${quoi}`, discours: d.id, titre });
    yield ici(d, 'personne', 'la personne fêtée', true);
    yield ici(d, 'auteur', 'qui le dit', true);
    yield ici(d, 'client', 'le client', true);
    for (const rang of d.mots.keys()) yield ici(d.mots, rang, 'les trois mots', true);
    yield ici(d, 'texte', 'le texte');
    if (d.validation) yield ici(d.validation, 'nom', 'la relecture');
    for (const echange of d.conversation) yield ici(echange, 'content', "l'entretien");
    for (const diapo of d.diapos) {
      yield ici(diapo, 'legende', 'une légende');
      yield ici(diapo, 'description', "une description d'image");
    }
  }
  for (const i of etat.invites) {
    if (i.recu) yield { objet: i.recu, cle: 'texte', ou: `Réponse de ${i.nom}`, discours: i.discours };
  }
  for (const m of etat.boite) {
    const ou = `Message à ${m.a}`;
    for (const cle of ['de', 'a', 'objet']) yield { objet: m, cle, ou, discours: m.discours, titre: true };
    yield { objet: m, cle: 'corps', ou, discours: m.discours, parti: true };
  }
  for (const s of etat.signalements) {
    yield { objet: s, cle: 'description', ou: `Signalement n° ${s.numero}`, discours: null };
    for (const etape of s.suivi) yield { objet: etape, cle: 'note', ou: `Signalement n° ${s.numero} · le suivi`, discours: null };
  }
}

// Change des textes. Un texte relu qui change, ou une relecture qui perd son nom, est à relire.
function changer(faire) {
  modifier((etat) => {
    const avant = new Map(etat.discours.map((d) => [d, d.texte]));
    faire(etat);
    for (const d of etat.discours) {
      if (d.validation && (d.texte !== avant.get(d) || !d.validation.nom)) d.validation = null;
    }
  });
}

const enPhrases = (texte) => texte?.match(PHRASE) ?? [];
const recoller = (phrases) => phrases.join('').replace(/\n{3,}/g, '\n\n').trim();

// Où ce nom est-il cité ? Une ligne par phrase. `numero` désigne la phrase, pour la retirer seule.
// `morceaux` : la phrase coupée autour du nom, tel qu'il est écrit. Un morceau sur deux est le nom.
export function retrouver(nom) {
  const cherche = nomDemande(nom);
  const couper = (phrase) => phrase.split(new RegExp(`(${motEntier(cherche).source})`, 'giu'));
  const etat = lire();
  const citations = [];
  for (const [rang, { objet, cle, ou, discours, titre = false, parti = false }] of [...textes(etat)].entries()) {
    for (const [place, phrase] of (titre ? [objet[cle] ?? ''] : enPhrases(objet[cle])).entries()) {
      if (motEntier(cherche).test(phrase)) {
        citations.push({ ou, phrase: phrase.trim(), morceaux: couper(phrase.trim()), discours, titre, numero: titre || parti ? null : `${rang}.${place}` });
      }
    }
  }
  const fiches = etat.invites.filter((i) => motEntier(cherche).test(i.nom)).map((i) => ({ nom: i.nom, email: i.email, morceaux: couper(i.nom) }));
  journaliser({ fonction: 'Droits des personnes', action: 'Recherche', detail: `${cherche} : ${citations.length + fiches.length} citation(s)`, noms: [cherche] });
  return { citations, fiches };
}

// Retire seulement les phrases choisies : [{ numero, phrase }]. La fiche d'invité et les messages envoyés restent.
// Rend le nombre de phrases retirées, et les discours où elles étaient.
export function retirer(nom, choisies) {
  const cherche = nomDemande(nom);
  if (!Array.isArray(choisies) || !choisies.length) throw erreur(400, 'Cochez au moins une phrase.');
  const touches = new Map();
  changer((etat) => {
    const endroits = [...textes(etat)].map((endroit) => ({ ...endroit, phrases: enPhrases(endroit.objet[endroit.cle]) }));
    for (const { numero, phrase } of choisies) {
      const [rang, place] = String(numero).split('.').map(Number);
      const { titre, parti, phrases, discours } = endroits[rang] ?? {};
      // La phrase doit être restée à sa place, et citer la personne : sinon, on ne touche à rien.
      if (titre || parti || !phrases?.[place] || phrases[place].trim() !== phrase || !motEntier(cherche).test(phrases[place])) {
        throw erreur(409, 'Un texte a changé depuis la recherche. Cherchez de nouveau.');
      }
      phrases[place] = '';
      endroits[rang].change = true;
      touches.set(discours, (touches.get(discours) ?? 0) + 1);
    }
    for (const { objet, cle, phrases, change } of endroits) if (change) objet[cle] = recoller(phrases);
    etat.discours.forEach((d) => { d.conversation = d.conversation.filter((e) => e.content); });
  });
  const { discours: tous } = lire();
  const discours = tous.filter((d) => touches.has(d.id)).map(({ id, personne, auteur }) => ({ id, personne, auteur }));
  journaliser({
    fonction: 'Droits des personnes',
    action: 'Phrases retirées',
    detail: `${cherche} : ${choisies.length} phrase(s), ${discours.map((d) => `discours ${d.id}`).join(', ') || 'hors des discours'}`,
    noms: [cherche],
  });
  return { phrases: choisies.length, discours };
}

// Dit à l'auteur d'un discours que son texte a changé, sans nommer la personne qui l'a demandé.
export function prevenir(idDiscours) {
  const d = trouver(lire().discours, idDiscours, 'Discours');
  return deposer({
    discours: d.id,
    de: 'Trois Mots <bonjour@example.com>',
    a: `${d.auteur} <${d.adresse ?? 'moi@example.com'}>`,
    objet: `Votre discours pour ${d.personne} a changé`,
    corps: `Bonjour ${d.auteur.split(' ')[0]},\n\nUne personne citée dans votre discours nous a demandé d'en retirer un passage. C'est fait.\n\nRelisez-le avant de le dire : une phrase en moins peut laisser un trou. Si vous avez déjà exporté ou envoyé l'ancienne version, remplacez-la : nous ne pouvons pas le faire pour vous.\n\nL'équipe de Trois Mots`,
    envoi: 'equipe',
  }, 'Changement annoncé');
}

// Remplace le nom partout.
export function corriger(nom, nouveau) {
  const cherche = nomDemande(nom);
  const remplace = nomDemande(nouveau);
  const corrige = (texte) => texte?.replace(motEntier(cherche), () => remplace);
  changer((etat) => {
    for (const { objet, cle } of textes(etat)) objet[cle] = corrige(objet[cle]) ?? objet[cle];
    etat.invites.forEach((i) => { i.nom = corrige(i.nom); });
  });
  journaliser({ fonction: 'Droits des personnes', action: 'Nom corrigé partout', detail: `${cherche}, remplacé par ${remplace}`, noms: [cherche, remplace] });
}

// Retire chaque phrase qui cite la personne, sa fiche d'invité et les messages qu'on lui a envoyés.
export function effacer(nom) {
  const cherche = nomDemande(nom);
  const sansElle = (texte) => recoller(enPhrases(texte).filter((p) => !motEntier(cherche).test(p)));
  changer((etat) => {
    etat.invites = etat.invites.filter((i) => !motEntier(cherche).test(i.nom));
    etat.boite = etat.boite.filter((m) => !motEntier(cherche).test(m.a));
    for (const { objet, cle, titre } of textes(etat)) {
      if (!titre && objet[cle]) objet[cle] = sansElle(objet[cle]);
    }
    etat.discours.forEach((d) => { d.conversation = d.conversation.filter((e) => e.content); });
  });
  journaliser({ fonction: 'Droits des personnes', action: 'Personne effacée', detail: cherche, noms: [cherche] });
}
