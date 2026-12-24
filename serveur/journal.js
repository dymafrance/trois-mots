// Le journal : une ligne par moment où l'assistant parle ou produit, et par décision de l'équipe.
// Les noms, les adresses et les numéros sont masqués avant l'écriture : ils n'entrent jamais dans le journal.
import { dateDeParis, jourAParis, lire, modifier } from './donnees.js';

// « Camille et Hugo » donne ['Camille', 'Hugo'].
export const decouperNoms = (texte) => String(texte ?? '').split(/\s+et\s+|[\s,&]+/).filter((mot) => /^\p{Lu}/u.test(mot));

export function nomsConnus(etat) {
  return [...new Set([
    ...etat.discours.flatMap((d) => [...decouperNoms(d.personne), ...decouperNoms(d.auteur)]),
    ...etat.invites.flatMap((i) => decouperNoms(i.nom)),
  ])];
}

// Les lettres accentuées, rangées sous leur lettre simple : « e » donne « eèéêë… ».
const VARIANTES = {};
for (let code = 0xc0; code <= 0x17f; code += 1) {
  const lettre = String.fromCodePoint(code).toLowerCase();
  const [simple, accent] = lettre.normalize('NFD');
  if (accent) VARIANTES[simple] = `${VARIANTES[simple] ?? simple}${lettre}`;
}

// Cherche un nom entier, sans tenir compte des majuscules ni des accents : « Gerald » trouve « Gérald », mais pas « Géraldine ».
export function motEntier(nom) {
  const lettres = nom.toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae').normalize('NFD').replace(/\p{M}/gu, '');
  const lettre = (l) => `[${VARIANTES[l] ?? l}]\\p{M}*`;
  // « oe » s'écrit aussi « œ », mais Zoé, Chloé et Noël ont bien deux lettres, dont une accentuée.
  const deux = { oe: `(?:œ|${lettre('o')}${lettre('e')})`, ae: `(?:æ|${lettre('a')}${lettre('e')})` };
  const motif = lettres
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['’]/g, "['’]")
    .replace(/oe|ae|[a-z]/g, (l) => deux[l] ?? lettre(l));
  return new RegExp(`(?<!\\p{L})${motif}(?![\\p{L}\\p{M}])`, 'giu');
}

const sansCoordonnees = (texte) => String(texte ?? '').replace(/[\w.+-]+@[\w.-]+/g, '•••@•••').replace(/0\d(?: ?\d{2}){4}/g, '0• •• •• •• ••');
const initiales = (nom) => nom.replace(/\p{L}\S*/gu, (mot) => `${mot[0]}•••`);

// Les noms donnés à l'appel passent avant les noms connus, et le plus long d'abord.
// Sinon « Odile Moreau » sortirait « Odile M••• » quand seul Moreau est connu.
export function masquer(texte, noms, connus = []) {
  const donnes = noms.map(sansCoordonnees).sort((a, b) => b.length - a.length);
  const cherches = [...donnes, ...connus].filter(Boolean).map((nom) => motEntier(nom).source);
  return sansCoordonnees(texte).replace(new RegExp(cherches.join('|'), 'giu'), initiales);
}

// Un nom tapé par l'équipe : il n'en reste que la première lettre de chaque mot. Un chiffre ne laisse rien.
export const enInitiales = (saisie) => saisie.trim().split(/\s+/).map((mot) => (/^\p{L}/u.test(mot) ? `${mot[0]}•••` : '•••')).join(' ');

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

// Combien de temps on garde une ligne. C'est notre choix : aucun texte ne fixe cette durée pour ce journal-ci.
export const MOIS_JOURNAL = 12;

// La date d'il y a tant de mois.
export function ilYA(mois) {
  const date = new Date();
  date.setMonth(date.getMonth() - mois);
  return date.toISOString();
}

// Efface les lignes trop vieilles, et rend leur nombre.
export function purgerJournal() {
  return modifier((etat) => {
    const avant = etat.journal.length;
    etat.journal = etat.journal.filter((l) => l.date >= ilYA(MOIS_JOURNAL));
    return avant - etat.journal.length;
  });
}

// Les lignes d'une période, de la plus récente à la plus ancienne. Dates au format AAAA-MM-JJ, bornes comprises, à l'heure de Paris.
export function filtrerJournal({ du, au, fonction } = {}) {
  return lire().journal
    .filter((l) => (!du || jourAParis(l.date) >= du) && (!au || jourAParis(l.date) <= au))
    .filter((l) => !fonction || l.fonction === fonction)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// Le nom du fichier dit la période : journal-trois-mots-du-2026-12-18-au-2026-12-20.csv
export function nomDuCsv({ du, au } = {}) {
  const jour = (mot, date) => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? `-${mot}-${date}` : '');
  return `journal-trois-mots${jour('du', du)}${jour('au', au)}.csv`;
}

// Le même journal en CSV, dates à l'heure de Paris : point-virgule et marque d'ordre des octets, pour s'ouvrir proprement dans un tableur français.
export function journalEnCsv(lignes) {
  const case_ = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rangs = lignes.map((l) => [dateDeParis(l.date), l.fonction, l.action, l.detail].map(case_).join(';'));
  return '\uFEFF' + ['date;fonction;action;detail', ...rangs].join('\r\n') + '\r\n';
}
