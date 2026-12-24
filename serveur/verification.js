// Vérifie la fiche C2PA d'un fichier, d'où qu'il vienne : est-elle là, et le fichier a-t-il changé depuis ?
import fs from 'node:fs';
import path from 'node:path';
import { Context, Reader } from '@contentauth/c2pa-node';
import { racine } from './donnees.js';
import { lireMarques } from './marques.js';

// Les listes officielles du projet C2PA : qui est un signataire reconnu. Trois Mots n'y est pas, et ne s'y ajoute pas.
const liste = (nom) => fs.readFileSync(path.join(racine, 'confiance', nom), 'utf8');
const CONFIANCE = new Context({
  verify: { verifyTrust: true, verifyTimestampTrust: true, remoteManifestFetch: false },
  trust: { verifyTrustList: true, trustAnchors: liste('C2PA-TRUST-LIST.pem') },
  tsaTrust: { verifyTrustList: true, trustAnchors: liste('C2PA-TSA-TRUST-LIST.pem') },
});

const TYPES = { JPEG: 'image/jpeg', PNG: 'image/png', WebP: 'image/webp', PDF: 'application/pdf', MP3: 'audio/mpeg' };

// Trois issues : « intacte », « invalide », « absente ».
export async function verifier(octets) {
  const { format, ficheC2pa, sourceNumerique } = lireMarques(octets);
  if (!format) return { format };
  const fiche = await lireFiche(octets, TYPES[format], ficheC2pa);
  return { format, sourceNumerique, ...fiche };
}

async function lireFiche(octets, type, presente) {
  let lecteur;
  try {
    lecteur = await Reader.fromAsset({ buffer: octets, mimeType: type }, CONFIANCE);
  } catch {
    return { fiche: presente ? 'invalide' : 'absente' }; // une fiche trop abîmée pour être lue
  }
  if (!lecteur) return { fiche: 'absente' };
  const etat = lecteur.json().validation_state;
  const fiche = lecteur.getActive();
  const actions = fiche?.assertions?.find((a) => a.label.startsWith('c2pa.actions'))?.data.actions ?? [];
  return {
    fiche: etat === 'Invalid' ? 'invalide' : 'intacte',
    signataire: fiche?.signature_info?.issuer ?? null,
    reconnu: etat === 'Trusted',
    origine: actions.find((a) => a.digitalSourceType)?.digitalSourceType.split('/').at(-1) ?? null,
  };
}
