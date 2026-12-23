// Chaque fichier de test part de zéro : mode démonstration, sans délai, données dans un dossier temporaire.
// À importer en premier : l'application lit ces réglages en se chargeant.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

process.env.IA_MODE = 'simule';
process.env.DELAI_SIMULE = '0';
process.env.DOSSIER_DONNEES = fs.mkdtempSync(path.join(os.tmpdir(), 'trois-mots-'));
process.env.DIAPORAMA_OUVERT = '1'; // la démonstration de l'équipe ; coupure.test.js essaie l'application fermée

const { app } = await import('../serveur/app.js');
let serveur;
let base;

before(async () => {
  serveur = app.listen(0, '127.0.0.1');
  await new Promise((pret) => { serveur.once('listening', pret); });
  base = `http://127.0.0.1:${serveur.address().port}`;
});
after(async () => {
  serveur.closeAllConnections();
  factice.closeAllConnections();
  factice.close();
  await new Promise((fini) => { serveur.close(fini); });
  fs.rmSync(process.env.DOSSIER_DONNEES, { recursive: true, force: true });
});

// Appelle l'application comme le fait la page. `corps` : un objet, ou les octets d'un fichier avec son `type`.
export async function appeler(chemin, { methode, corps, type, origine } = {}) {
  const reponse = await fetch(base + chemin, {
    method: methode ?? (corps ? 'POST' : 'GET'),
    headers: { ...(corps && { 'Content-Type': type ?? 'application/json' }), ...(origine && { Origin: origine }) },
    body: type || !corps ? corps : JSON.stringify(corps),
  });
  const octets = Buffer.from(await reponse.arrayBuffer());
  const json = reponse.headers.get('content-type')?.includes('json') ? JSON.parse(octets) : null;
  return { statut: reponse.status, entetes: reponse.headers, octets, json };
}

// Un faux fournisseur, sur cette machine : l'application croit appeler de vrais modèles, et rien n'est dépensé.
// `repondre(chemin)` rend [statut, corps]. À la fin, on reçoit la liste des chemins appelés.
let appels;
let repondre;
const factice = http.createServer((req, res) => {
  appels.push(req.url.replace('/v1', ''));
  const [statut, corps] = repondre(appels.at(-1));
  req.resume().on('end', () => res.writeHead(statut, { 'Content-Type': 'application/json' }).end(JSON.stringify(corps)));
});
export async function avecFournisseur(reponses, faire) {
  if (!factice.listening) await new Promise((pret) => { factice.listen(0, '127.0.0.1', pret); });
  [appels, repondre] = [[], reponses];
  const modeles = { MODELE_TEXTE: 'factice', MODELE_IMAGE: 'factice', MODELE_CONTROLE: 'factice' };
  Object.assign(process.env, modeles, { IA_MODE: 'reel', OPENAI_API_KEY: 'factice', OPENAI_BASE_URL: `http://127.0.0.1:${factice.address().port}/v1` });
  try {
    await faire();
  } finally {
    process.env.IA_MODE = 'simule';
  }
  return appels;
}

// Une toute petite photo, unie.
export const petitJpeg = await sharp({ create: { width: 16, height: 9, channels: 3, background: '#f9d3dd' } }).jpeg().toBuffer();

// Une image livrée avec l'application, telle que le navigateur l'exporte : l'image en haut, la légende en bas.
export async function exportee(fichier) {
  const image = await sharp(fileURLToPath(new URL(`../public/images/demo/${fichier}`, import.meta.url))).resize(1920, 961, { fit: 'cover' }).toBuffer();
  return sharp({ create: { width: 1920, height: 1080, channels: 3, background: '#ffffff' } }).composite([{ input: image, left: 0, top: 0 }]).jpeg().toBuffer();
}
