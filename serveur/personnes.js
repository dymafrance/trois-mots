// Les droits des personnes citées : retrouver, corriger, effacer.
import { lire, modifier, erreur } from './donnees.js';
import { journaliser, motEntier } from './journal.js';

const PHRASE = /[^.!?…\n]+[.!?…]+[ »”"]*|[^.!?…\n]+|\n/g;

function nomDemande(nom) {
  if (!nom?.trim() || nom.trim().length < 2) throw erreur(400, 'Donnez le nom à chercher.');
  return nom.trim();
}

// Chaque texte de l'application où un nom peut se trouver : `objet[cle]`, et le nom de l'endroit.
// `titre` : un nom qui porte le discours ou le message. Il se corrige, mais il ne s'efface qu'avec le discours entier.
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
    yield { objet: m, cle: 'corps', ou, discours: m.discours };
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

// Où ce nom est-il cité ? Une ligne par phrase.
export function retrouver(nom) {
  const cherche = nomDemande(nom);
  const etat = lire();
  const citations = [];
  for (const { objet, cle, ou, discours, titre = false } of textes(etat)) {
    for (const phrase of titre ? [objet[cle] ?? ''] : objet[cle]?.match(PHRASE) ?? []) {
      if (motEntier(cherche).test(phrase)) citations.push({ ou, phrase: phrase.trim(), discours, titre });
    }
  }
  const fiches = etat.invites.filter((i) => motEntier(cherche).test(i.nom)).map((i) => ({ nom: i.nom, email: i.email }));
  journaliser({ fonction: 'Droits des personnes', action: 'Recherche', detail: `${cherche} : ${citations.length} citation(s)`, noms: [cherche] });
  return { citations, fiches };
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
  const sansElle = (texte) => (texte.match(PHRASE) ?? []).filter((p) => !motEntier(cherche).test(p)).join('').replace(/\n{3,}/g, '\n\n').trim();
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
