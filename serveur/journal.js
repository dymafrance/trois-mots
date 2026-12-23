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

const sansCoordonnees = (texte) => String(texte ?? '').replace(/[\w.+-]+@[\w.-]+/g, '•••@•••').replace(/0\d(?: ?\d{2}){4}/g, '0• •• •• •• ••');
const initiales = (nom) => nom.replace(/\p{L}\S*/gu, (mot) => `${mot[0]}•••`);

// Les noms donnés à l'appel passent avant les noms connus, et le plus long d'abord.
// Sinon « Odile Moreau » sortirait « Odile M••• » quand seul Moreau est connu.
export function masquer(texte, noms, connus = []) {
  const donnes = noms.map(sansCoordonnees).sort((a, b) => b.length - a.length);
  const cherches = [...donnes, ...connus].filter(Boolean).map((nom) => motEntier(nom).source);
  return sansCoordonnees(texte).replace(new RegExp(cherches.join('|'), 'giu'), initiales);
}

export function journaliser({ fonction, action, detail = '', noms = [] }) {
  modifier((etat) => {
    etat.journal.push({
      date: new Date().toISOString(),
      fonction,
      action,
      detail: masquer(detail, noms, nomsConnus(etat)),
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
