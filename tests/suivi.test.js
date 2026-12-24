import { appeler, petitJpeg } from './preparer.js';
import { masquer } from '../serveur/journal.js';
import { modifier, reinitialiser } from '../serveur/donnees.js';
import { purger } from '../serveur/purge.js';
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
    await appeler('/api/equipe/personnes/effacer', { corps: { nom } });
    const ligne = (await journal('?fonction=Droits des personnes')).find((l) => l.action === 'Personne effacée');
    assert.match(ligne.detail, /^o••• m•••$/i);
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

test("le journal exporté est à l'heure de Paris, et son nom dit la période", async () => {
  reinitialiser('2026-12-24');
  const periode = '?du=2026-12-18&au=2026-12-20';
  assert.equal((await journal(periode)).length, 12);
  const { octets, entetes } = await appeler(`/api/equipe/journal.csv${periode}`);
  assert.match(entetes.get('content-disposition'), /journal-trois-mots-du-2026-12-18-au-2026-12-20\.csv/);
  const lignes = octets.toString('utf8').trim().split('\r\n');
  assert.equal(lignes.length, 13);
  assert.match(lignes[1], /^"2026-12-20T11:30:00\+01:00"/);

  // Une ligne écrite à 23 h 30, heure de Paris, reste dans son jour. L'été, le décalage change.
  modifier((etat) => { etat.journal.push({ date: '2026-07-14T21:30:00.000Z', fonction: 'Export', action: 'Essai', detail: '' }, { date: '2026-07-14T22:30:00.000Z', fonction: 'Export', action: 'Essai', detail: '' }); });
  const ete = (await appeler('/api/equipe/journal.csv?du=2026-07-14&au=2026-07-14')).octets.toString('utf8');
  assert.match(ete, /2026-07-14T23:30:00\+02:00/);
  assert.doesNotMatch(ete, /2026-07-15/);
  reinitialiser();
});

test('une personne citée se retrouve, se corrige et s\'efface', async () => {
  const chercher = async (nom) => (await appeler('/api/equipe/personnes/retrouver', { corps: { nom } })).json;
  const avant = await chercher('bastien');
  assert.equal(avant.citations.filter((c) => c.ou.endsWith('le texte')).length, 1);
  assert.equal(avant.fiches.length, 1);
  // Le journal compte comme la page : la fiche d'invité aussi.
  assert.equal((await journal('?fonction=Droits des personnes'))[0].detail, `${avant.citations.length + 1} citation(s)`);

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

test('le journal ne recopie ni le texte cherché, ni la qualité de la personne qui relit', async () => {
  for (const nom of ['06 12 34 56 78', '12 rue Crébillon', 'Zoé']) await appeler('/api/equipe/personnes/retrouver', { corps: { nom } });
  await appeler('/api/equipe/personnes/effacer', { corps: { nom: '0612345678' } });
  const { texte } = (await appeler('/api/discours/mariage-2')).json;
  const validation = { nom: 'Zoé Lagarde', qualite: 'sœur du maire, 06 12 34 56 78', contact: 'zoe@example.com', verifie: ['chiffres', 'dates', 'noms', 'projets cités'], texte };
  assert.equal((await appeler('/api/discours/mariage-2/validation', { corps: validation })).statut, 200);
  const lignes = await journal();
  assert.doesNotMatch(JSON.stringify(lignes), /Zoé|Lagarde|Crébillon|\brue\b|sœur|\bmaire\b|06 ?12|34 ?56/i);
  assert.ok(lignes.some((l) => l.action === 'Recherche faite' && l.detail === '0 citation(s)'));
});

test('un nom se cherche sans accent, et le journal le masque quand même', async () => {
  const chercher = async (nom) => (await appeler('/api/equipe/personnes/retrouver', { corps: { nom } })).json;
  await appeler('/api/discours/retraite-1/texte', { methode: 'PUT', corps: { texte: 'Pendant la panne, Gérald est resté. Géraldine aussi. Merci à Cœur-Lætitia.' } });
  for (const nom of ['Gerald', 'gérald', 'GERALD']) {
    const { citations } = await chercher(nom);
    assert.deepEqual(citations.map((c) => c.phrase), ['Pendant la panne, Gérald est resté.']);
    assert.deepEqual(citations[0].morceaux, ['Pendant la panne, ', 'Gérald', ' est resté.']);
  }
  assert.equal((await chercher('Laetitia')).citations.length, 1);
  assert.equal(masquer('Gérald, remplacé par Gérard', ['Gerald', 'Gérard']), 'G•••, remplacé par G•••');
  for (const nom of ['Zoé', 'Chloé', 'Noël', 'Michaël', 'Cœur']) assert.equal(masquer(`Par ${nom}`, [nom]), `Par ${nom[0]}•••`);

  await appeler('/api/equipe/personnes/corriger', { corps: { nom: 'Gerald', nouveau: 'Gérard' } });
  assert.match((await appeler('/api/discours/retraite-1')).json.texte, /Gérard est resté\. Géraldine aussi/);
});

test('une phrase se retire seule, et le reste ne bouge pas', async () => {
  const creer = async (corps) => (await appeler('/api/discours', { corps: { fete: 'anniversaire', personne: 'Odile', auteur: 'Marc', mots: ['vive', 'drôle', 'franche'], ...corps } })).json.id;
  const [un, deux] = [await creer(), await creer({ auteur: 'Lina' })];
  await appeler(`/api/discours/${un}/texte`, { methode: 'PUT', corps: { texte: 'Odile chante.\n\nYanis a raté son permis. Yanis rit. Odile danse.' } });
  await appeler(`/api/discours/${deux}/texte`, { methode: 'PUT', corps: { texte: 'Yanis arrive en vélo.' } });
  await appeler('/api/invites/invite-3/deleguer', { methode: 'POST' });
  const messages = (await appeler('/api/boite')).json.length;

  const { json: trouve } = await appeler('/api/equipe/personnes/retrouver', { corps: { nom: 'yanis' } });
  const choisie = trouve.citations.find((c) => c.phrase === 'Yanis a raté son permis.');
  assert.ok(trouve.citations.filter((c) => c.ou.startsWith('Message à')).every((c) => c.numero === null));
  const phrases = [{ numero: choisie.numero, phrase: choisie.phrase }];
  const { json: apres } = await appeler('/api/equipe/personnes/retirer', { corps: { nom: 'yanis', phrases } });

  assert.deepEqual(apres.retire, { phrases: 1, discours: [{ id: un, personne: 'Odile', auteur: 'Marc' }] });
  assert.equal((await appeler(`/api/discours/${un}`)).json.texte, 'Odile chante.\n\nYanis rit. Odile danse.');
  assert.equal((await appeler(`/api/discours/${deux}`)).json.texte, 'Yanis arrive en vélo.');
  assert.equal(apres.fiches.length, 1);
  assert.equal((await appeler('/api/boite')).json.length, messages);

  // La même demande une seconde fois : la phrase n'est plus à sa place, rien ne bouge.
  assert.equal((await appeler('/api/equipe/personnes/retirer', { corps: { nom: 'yanis', phrases } })).statut, 409);
  assert.equal((await appeler('/api/equipe/personnes/retirer', { corps: { nom: 'yanis', phrases: [] } })).statut, 400);
  const [ligne] = (await journal('?fonction=Droits des personnes')).filter((l) => l.action === 'Phrases retirées');
  assert.equal(ligne.detail, `y••• : 1 phrase(s), discours ${un}`);

  const { json: message } = await appeler('/api/equipe/personnes/prevenir', { corps: { discours: un } });
  assert.match(message.a, /^Marc </);
  assert.doesNotMatch(message.objet + message.corps, /yanis/i);
});

test('le journal et les brouillons oubliés s\'effacent avec le temps', async () => {
  const ilYA = (mois) => { const d = new Date(); d.setMonth(d.getMonth() - mois); return d.toISOString(); };
  modifier((etat) => {
    etat.journal.push({ date: ilYA(13), fonction: 'Export', action: 'Vieille ligne', detail: '' }, { date: ilYA(11), fonction: 'Export', action: 'Ligne gardée', detail: '' });
    const modele = etat.discours.find((d) => d.id === 'retraite-1');
    etat.discours.push(
      { ...modele, id: 'oublie', touche: ilYA(4) },
      { ...modele, id: 'repris', date: ilYA(4), touche: ilYA(1) },
      { ...modele, id: 'achete', touche: ilYA(4), achete: true },
      { ...modele, id: 'pro', touche: ilYA(4), client: 'Mairie de Clairvigne' },
    );
  });
  const { lignes, brouillons } = purger();
  assert.deepEqual({ lignes, brouillons }, { lignes: 1, brouillons: 1 });
  assert.equal((await appeler('/api/discours/oublie')).statut, 404);
  for (const id of ['repris', 'achete', 'pro']) assert.equal((await appeler(`/api/discours/${id}`)).statut, 200);
  const actions = (await journal()).map((l) => l.action);
  assert.ok(!actions.includes('Vieille ligne') && actions.includes('Ligne gardée') && actions.includes('Données trop vieilles effacées'));

  // La page dit les mêmes durées que le code.
  const { json } = await appeler('/api/equipe/durees');
  const page = (await appeler('/vos-donnees')).octets.toString('utf8');
  assert.ok(page.includes(`<td>${json.moisJournal} mois.`) && page.includes(`au bout de ${json.moisBrouillon} mois`));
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
