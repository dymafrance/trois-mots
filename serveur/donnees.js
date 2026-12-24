// Les données de l'application : un simple fichier JSON, donnees/etat.json.
// Il se crée au premier lancement depuis donnees/depart.json, avec des dates calées sur aujourd'hui.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const dossier = process.env.DOSSIER_DONNEES || path.join(racine, 'donnees');
export const dossierFichiers = path.join(dossier, 'fichiers');
const fichierEtat = path.join(dossier, 'etat.json');
const fichierDepart = path.join(racine, 'donnees', 'depart.json');

// L'application vit à l'heure de Paris, quelle que soit l'heure de la machine.
const PARIS = { timeZone: 'Europe/Paris' };
export const jourAParis = (date) => new Date(date).toLocaleDateString('sv-SE', PARIS); // 2026-12-20
const decalage = (date) => new Intl.DateTimeFormat('en-US', { ...PARIS, timeZoneName: 'longOffset' })
  .formatToParts(new Date(date)).find((p) => p.type === 'timeZoneName').value.slice(3); // +01:00 en hiver, +02:00 en été

// La même date, écrite pour un fichier : 2026-12-20T11:30:00+01:00. Le décalage dit de quelle heure on parle.
export const dateDeParis = (date) => `${new Date(date).toLocaleString('sv-SE', PARIS).replace(' ', 'T')}${decalage(date)}`;

// Dans depart.json, « jour: -3, heure: "10:12" » veut dire « il y a trois jours, à 10 h 12 ».
function dater(valeur, aujourdhui) {
  if (Array.isArray(valeur)) return valeur.map((v) => dater(v, aujourdhui));
  if (valeur === null || typeof valeur !== 'object') return valeur;
  const { jour, heure, ...reste } = valeur;
  const objet = Object.fromEntries(Object.entries(reste).map(([cle, v]) => [cle, dater(v, aujourdhui)]));
  if (jour === undefined) return objet;
  const midi = new Date(`${aujourdhui}T12:00:00Z`);
  midi.setUTCDate(midi.getUTCDate() + jour);
  return { ...objet, date: new Date(`${jourAParis(midi)}T${heure || '09:00'}:00${decalage(midi)}`).toISOString() };
}

// `aujourdhui` : le jour dont on part, au format AAAA-MM-JJ. Sans lui, c'est vraiment aujourd'hui.
export function reinitialiser(aujourdhui = jourAParis(new Date())) {
  if (Number.isNaN(Date.parse(`${aujourdhui}T12:00:00Z`))) throw erreur(400, 'Écrivez le jour comme ceci : 2026-12-24.');
  fs.rmSync(dossierFichiers, { recursive: true, force: true });
  ecrire(dater(JSON.parse(fs.readFileSync(fichierDepart, 'utf8')), aujourdhui));
}

function ecrire(etat) {
  fs.mkdirSync(dossier, { recursive: true });
  // D'abord à côté, puis à sa place d'un seul geste : un arrêt au milieu n'abîme pas le fichier.
  fs.writeFileSync(`${fichierEtat}.nouveau`, JSON.stringify(etat, null, 2) + '\n');
  fs.renameSync(`${fichierEtat}.nouveau`, fichierEtat);
}

export function lire() {
  if (!fs.existsSync(fichierEtat)) reinitialiser();
  try {
    return JSON.parse(fs.readFileSync(fichierEtat, 'utf8'));
  } catch {
    throw erreur(500, 'Le fichier donnees/etat.json est abîmé. Pour repartir de zéro : npm run reinitialiser.');
  }
}

// Lit, change, enregistre, d'un seul geste : modifier((etat) => { etat.discours.push(…) }).
export function modifier(changer) {
  const etat = lire();
  const resultat = changer(etat);
  ecrire(etat);
  return resultat;
}

export function nouvelId(prefixe) {
  return `${prefixe}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// Une erreur à montrer telle quelle à l'écran, avec son code HTTP.
export function erreur(statut, message) {
  return Object.assign(new Error(message), { statut });
}

export function trouver(liste, id, quoi) {
  const element = liste.find((e) => e.id === id);
  if (!element) throw erreur(404, `${quoi} introuvable.`);
  return element;
}

// La date et l'heure de Paris, quelle que soit l'heure de la machine : « 24 décembre 2026 à 14:32 ».
export const aParis = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', ...PARIS });

// Un fichier reçu ou généré : rangé dans donnees/fichiers/, servi à l'adresse /fichiers/….
export function rangerFichier(octets, extension) {
  fs.mkdirSync(dossierFichiers, { recursive: true });
  const nom = `${nouvelId('image')}${extension}`;
  fs.writeFileSync(path.join(dossierFichiers, nom), octets);
  return `/fichiers/${nom}`;
}

export function effacerFichier(adresse) {
  if (adresse.startsWith('/fichiers/')) fs.rmSync(path.join(dossierFichiers, path.basename(adresse)), { force: true });
}

// Relit une image du diaporama, reçue, générée, ou livrée avec l'application.
export function relireImage(adresse) {
  const ou = adresse.startsWith('/fichiers/') ? path.join(dossierFichiers, path.basename(adresse)) : path.join(racine, 'public', adresse);
  return fs.readFileSync(ou);
}
