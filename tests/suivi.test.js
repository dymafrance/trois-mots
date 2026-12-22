import { appeler, petitJpeg } from './preparer.js';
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

test('la page « IA et rôles » attend sa publication', async () => {
  assert.equal((await appeler('/ia-et-roles')).statut, 404);
  await appeler('/api/equipe/site', { methode: 'PUT', corps: { rolesPublies: true } });
  assert.equal((await appeler('/ia-et-roles')).statut, 200);
});
