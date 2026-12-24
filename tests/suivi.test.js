import { appeler, petitJpeg } from './preparer.js';
import { masquer } from '../serveur/journal.js';
import { certificat } from '../serveur/certificat.js';
import { GENERE } from '../serveur/marquage.js';
import { Builder, LocalSigner } from '@contentauth/c2pa-node';
import assert from 'node:assert/strict';
import test from 'node:test';

const journal = async (filtre = '') => (await appeler(`/api/equipe/journal${filtre}`)).json;

test('un signalement va du canal au journal, jusqu\'à sa correction', async () => {
  const { json: recu } = await appeler('/api/signalements', { corps: { sujet: 'Texte du discours', description: 'Le prénom est faux.' } });
  const { json: [signalement] } = await appeler('/api/equipe/signalements');
  assert.equal(signalement.numero, recu.numero);
  assert.equal(signalement.etape, 'reçu');

  const adresse = `/api/equipe/signalements/${signalement.id}`;
  await appeler(adresse, { corps: { etape: 'pris en charge', qui: 'Capucine' } });
  assert.equal((await appeler(adresse, { corps: { etape: 'corrigé', qui: 'Capucine' } })).statut, 400);
  const { json: corrige } = await appeler(adresse, { corps: { etape: 'corrigé', qui: 'Capucine', note: 'Prénom corrigé.' } });
  assert.equal(corrige.suivi.length, 2);

  const lignes = (await journal('?fonction=Signalement')).filter((l) => l.detail.startsWith(`N° ${recu.numero},`));
  assert.deepEqual(lignes.map((l) => l.action).sort(), ['Signalement corrigé', 'Signalement pris en charge', 'Signalement reçu']);
});

test('les noms sont masqués dans le journal', async () => {
  await appeler('/api/invites/invite-1/deleguer', { methode: 'POST' });
  const [ligne] = await journal('?fonction=Messages');
  assert.equal(ligne.detail, 'Discours mariage-1, à B••• M••• <•••@•••>');
});

test("un nom complet dont un seul mot est connu sort entièrement masqué", async () => {
  // Moreau est le nom d'un invité, Odile n'est connue nulle part.
  for (const nom of ['Odile Moreau', 'odile moreau']) {
    await appeler('/api/equipe/personnes/retrouver', { corps: { nom } });
    const [ligne] = await journal('?fonction=Droits des personnes');
    assert.match(ligne.detail, /^o••• m••• : \d+ citation\(s\)$/i);
  }
  assert.equal(masquer('Odile, remplacé par Odile Moreau', ['Odile', 'Odile Moreau'], ['Moreau']), 'O•••, remplacé par O••• M•••');
  assert.equal(masquer('Odile odile@example.com', ['Odile odile@example.com']), 'O••• •••@•••');
});

test("un nom court contenu dans un mot plus long ne casse rien", () => {
  assert.equal(masquer('Mariage, discours mariage-1, à Mari Léandre', ['Mari Léandre', 'Mari'], ['Léa']), 'Mariage, discours mariage-1, à M••• L•••');
  assert.equal(masquer('Mariage, à Léandre', ['Mari'], ['Léa']), 'Mariage, à Léandre');
  assert.equal(masquer('Discours exporté', []), 'Discours exporté');
});

test("le journal cite le discours par son identifiant, et le sujet d'un signalement vient d'une liste", async () => {
  const { json: { id } } = await appeler('/api/discours', { corps: { fete: 'anniversaire', personne: 'mamie odile', auteur: 'marc', mots: ['vive', 'drôle', 'franche'] } });
  await appeler('/api/signalements', { corps: { sujet: 'odile, au téléphone', description: 'Un prénom est faux.' } });
  const lignes = (await journal()).map((l) => l.detail);
  assert.ok(lignes.includes(`Anniversaire, discours ${id}`));
  assert.ok(lignes.every((detail) => !/odile|marc/i.test(detail)));
});

test('le journal se filtre par période et sort en CSV', async () => {
  const jour = new Date().toLocaleDateString('sv-SE');
  const tout = await journal();
  const aujourdhui = await journal(`?du=${jour}&au=${jour}`);
  assert.ok(aujourdhui.length > 0 && aujourdhui.length < tout.length);
  const csv = (await appeler('/api/equipe/journal.csv')).octets.toString('utf8');
  assert.match(csv, /date;fonction;action;detail/);
});

test('une personne citée se retrouve, se corrige et s\'efface', async () => {
  const chercher = async (nom) => (await appeler('/api/equipe/personnes/retrouver', { corps: { nom } })).json;
  const avant = await chercher('bastien');
  assert.equal(avant.citations.filter((c) => c.ou.endsWith('le texte')).length, 1);
  assert.equal(avant.fiches.length, 1);

  await appeler('/api/equipe/personnes/corriger', { corps: { nom: 'Gérald', nouveau: 'Gérard' } });
  assert.match((await appeler('/api/discours/retraite-1')).json.texte, /Gérard est resté jusqu'à minuit/);

  await appeler('/api/equipe/personnes/corriger', { corps: { nom: 'Lemoine', nouveau: 'Lemoyne' } });
  assert.equal((await appeler('/api/discours/retraite-1')).json.personne, 'Gérard Lemoyne');

  await appeler('/api/equipe/personnes/effacer', { corps: { nom: 'Bastien' } });
  assert.deepEqual(await chercher('Bastien'), { citations: [], fiches: [] });
  const { texte } = (await appeler('/api/discours/mariage-1')).json;
  assert.doesNotMatch(texte, /Bastien/);
  assert.match(texte, /Trois hivers sans chauffage/);

  // Le nom qui porte le discours reste, et la réponse le dit.
  const { json: reste } = await appeler('/api/equipe/personnes/effacer', { corps: { nom: 'Camille' } });
  assert.ok(reste.citations.some((c) => c.ou.endsWith('la personne fêtée')));
  assert.ok(reste.citations.every((c) => c.titre));
});

test('la vérification distingue une fiche intacte, invalide ou absente', async () => {
  const verifier = async (octets, type) => (await appeler('/api/verifier', { corps: octets, type })).json;
  const { octets: pdf } = await appeler('/api/discours/mariage-1/pdf');
  const intacte = await verifier(pdf, 'application/pdf');
  assert.equal(intacte.fiche, 'intacte');
  assert.match(intacte.signataire, /Trois Mots/);
  assert.equal(intacte.reconnu, false);
  assert.equal(intacte.origine, 'trainedAlgorithmicMedia');
  assert.equal(intacte.sourceNumerique, 'trainedAlgorithmicMedia');

  const retouche = Buffer.from(pdf);
  retouche[pdf.indexOf('Trois Mots')] += 1;
  assert.equal((await verifier(retouche, 'application/pdf')).fiche, 'invalide');
  assert.equal((await verifier(petitJpeg, 'image/jpeg')).fiche, 'absente');
  assert.equal((await appeler('/api/verifier', { corps: Buffer.from('texte'), type: 'text/plain' })).statut, 400);
});

// Un MP3 muet, fabriqué ici : dix trames de silence, sans en-tête ID3.
const trame = Buffer.alloc(417);
trame.set([0xff, 0xfb, 0x90, 0xc0]);
const petitMp3 = Buffer.concat(Array(10).fill(trame));

// L'application n'exporte aucun son : le test signe celui-ci lui-même, avec la signature de démonstration.
async function signerMp3(octets) {
  const fiche = await Builder.withJsonAsync({ title: 'Son de test', format: 'audio/mpeg', assertions: [] });
  fiche.setIntent({ create: GENERE });
  const { chaine, cle } = await certificat();
  const sortie = { buffer: null };
  fiche.sign(LocalSigner.newSigner(chaine, cle, 'es256'), { buffer: octets, mimeType: 'audio/mpeg' }, sortie);
  return sortie.buffer;
}

test('la vérification lit aussi un son : fiche intacte, invalide ou absente', async () => {
  const verifier = async (octets) => (await appeler('/api/verifier', { corps: octets, type: 'audio/mpeg' })).json;
  assert.deepEqual(await verifier(petitMp3), { format: 'MP3', sourceNumerique: null, fiche: 'absente' });

  const signe = await signerMp3(petitMp3);
  const intacte = await verifier(signe);
  assert.equal(intacte.format, 'MP3');
  assert.equal(intacte.fiche, 'intacte');
  assert.match(intacte.signataire, /Trois Mots/);
  assert.equal(intacte.reconnu, false);
  assert.equal(intacte.origine, 'trainedAlgorithmicMedia');

  const retouche = Buffer.from(signe);
  retouche[retouche.length - 1] += 1; // un seul octet du son
  assert.equal((await verifier(retouche)).fiche, 'invalide');
});

test('la page « IA et rôles » attend sa publication', async () => {
  assert.equal((await appeler('/ia-et-roles')).statut, 404);
  await appeler('/api/equipe/site', { methode: 'PUT', corps: { rolesPublies: true } });
  assert.equal((await appeler('/ia-et-roles')).statut, 200);
});
