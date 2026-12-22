// Le journal : une ligne par moment où l'assistant parle ou produit, et par décision de l'équipe.
// Les noms, les adresses et les numéros sont masqués avant l'écriture : ils n'entrent jamais dans le journal.
import { lire, modifier } from './donnees.js';

// « Camille et Hugo » donne ['Camille', 'Hugo'].
export const decouperNoms = (texte) => String(texte ?? '').split(/\s+et\s+|[\s,&]+/).filter((mot) => /^\p{Lu}/u.test(mot));

export function nomsConnus(etat) {
  return [...new Set([
    ...etat.discours.flatMap((d) => [...decouperNoms(d.personne), ...decouperNoms(d.auteur)]),
    ...etat.invites.flatMap((i) => decouperNoms(i.nom)),
  ])];
}

// Cherche un nom entier : « Hugo », mais pas « Hugolin ».
export const motEntier = (nom) => new RegExp(`(?<!\\p{L})${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu');

export function masquer(texte, noms) {
  let masque = String(texte ?? '').replace(/[\w.+-]+@[\w.-]+/g, '•••@•••').replace(/0\d(?: ?\d{2}){4}/g, '0• •• •• •• ••');
  for (const nom of noms) {
    masque = masque.replace(motEntier(nom), `${nom[0]}•••`);
  }
  return masque;
}

export function journaliser({ fonction, action, detail = '', noms = [] }) {
  modifier((etat) => {
    etat.journal.push({
      date: new Date().toISOString(),
      fonction,
      action,
      detail: masquer(detail, [...nomsConnus(etat), ...noms]),
    });
  });
}

// Les lignes d'une période, de la plus récente à la plus ancienne. Dates au format AAAA-MM-JJ, bornes comprises.
export function filtrerJournal({ du, au, fonction } = {}) {
  const jourLocal = (date) => new Date(date).toLocaleDateString('sv-SE');
  return lire().journal
    .filter((l) => (!du || jourLocal(l.date) >= du) && (!au || jourLocal(l.date) <= au))
    .filter((l) => !fonction || l.fonction === fonction)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// Le même journal en CSV : point-virgule et marque d'ordre des octets, pour s'ouvrir proprement dans un tableur français.
export function journalEnCsv(lignes) {
  const case_ = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rangs = lignes.map((l) => [l.date, l.fonction, l.action, l.detail].map(case_).join(';'));
  return '\uFEFF' + ['date;fonction;action;detail', ...rangs].join('\r\n') + '\r\n';
}
