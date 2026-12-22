// La signature de Trois Mots, créée au premier lancement et rangée dans donnees/certificat/, que git ignore.
// C'est une signature de démonstration : aucune liste officielle ne connaît Trois Mots.
import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import * as x509 from '@peculiar/x509';
import { dossier } from './donnees.js';

const fichierChaine = path.join(dossier, 'certificat', 'chaine.pem');
const fichierCle = path.join(dossier, 'certificat', 'cle.pem');
const JOUR = 24 * 3600 * 1000;

let enCours;
export function certificat() {
  enCours ??= preparer();
  return enCours;
}

async function preparer() {
  if (!fs.existsSync(fichierChaine) || !fs.existsSync(fichierCle)) await creer();
  return { chaine: fs.readFileSync(fichierChaine), cle: fs.readFileSync(fichierCle) };
}

// Deux certificats : une autorité de démonstration, et celui qui signe, garanti par elle.
async function creer() {
  const algorithme = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };
  const nouvellePaire = () => crypto.subtle.generateKey(algorithme, true, ['sign', 'verify']);
  const commun = {
    notBefore: new Date(Date.now() - JOUR),
    notAfter: new Date(Date.now() + 3650 * JOUR),
    signingAlgorithm: algorithme,
  };
  const [clesAutorite, clesSignature] = [await nouvellePaire(), await nouvellePaire()];

  const autorite = await x509.X509CertificateGenerator.createSelfSigned({
    ...commun,
    serialNumber: '01',
    name: 'CN=Trois Mots AC de demonstration, O=Trois Mots (démonstration), C=FR',
    keys: clesAutorite,
    extensions: [
      new x509.BasicConstraintsExtension(true, 0, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.keyCertSign | x509.KeyUsageFlags.cRLSign, true),
      await x509.SubjectKeyIdentifierExtension.create(clesAutorite.publicKey),
    ],
  });
  const signataire = await x509.X509CertificateGenerator.create({
    ...commun,
    serialNumber: '02',
    subject: 'CN=Trois Mots, O=Trois Mots (démonstration), C=FR',
    issuer: autorite.subject,
    publicKey: clesSignature.publicKey,
    signingKey: clesAutorite.privateKey,
    extensions: [
      new x509.BasicConstraintsExtension(false, undefined, true),
      new x509.KeyUsagesExtension(x509.KeyUsageFlags.digitalSignature, true),
      new x509.ExtendedKeyUsageExtension(['1.3.6.1.5.5.7.3.4']),
      await x509.AuthorityKeyIdentifierExtension.create(clesAutorite.publicKey),
      await x509.SubjectKeyIdentifierExtension.create(clesSignature.publicKey),
    ],
  });

  const cle = Buffer.from(await crypto.subtle.exportKey('pkcs8', clesSignature.privateKey));
  fs.mkdirSync(path.dirname(fichierCle), { recursive: true });
  fs.writeFileSync(fichierChaine, `${signataire.toString('pem')}\n${autorite.toString('pem')}\n`);
  fs.writeFileSync(fichierCle, x509.PemConverter.encode(cle, 'PRIVATE KEY') + '\n', { mode: 0o600 });
}
