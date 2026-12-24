import { appeler } from './preparer.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { modifier } from '../serveur/donnees.js';

const boite = async () => (await appeler('/api/boite')).json;

test('un message relu part avec le texte de la personne', async () => {
  const { json: brouillon } = await appeler('/api/invites/invite-1/preparer', { methode: 'POST' });
  assert.match(brouillon.corps, /Bastien/);
  assert.equal((await boite()).length, 0);

  await appeler('/api/invites/invite-1/envoyer', { corps: { ...brouillon, corps: 'Bonjour Bastien, un souvenir ?' } });
  const [message] = await boite();
  assert.equal(message.envoi, 'relu');
  assert.match(message.corps, /un souvenir \?/);
});

test("l'assistant envoie seul, puis répond à un invité", async () => {
  await appeler('/api/invites/invite-3/deleguer', { methode: 'POST' });
  await appeler('/api/invites/invite-2/repondre', { methode: 'POST' });
  const [reponse, demande] = await boite();
  assert.match(demande.a, /Yanis/);
  assert.match(reponse.a, /Solène/);
  assert.match(reponse.objet, /^Re : /);
});

test("l'assistant relance un invité par SMS", async () => {
  await appeler('/api/invites/invite-1/sms', { methode: 'POST' });
  const [message] = await boite();
  assert.equal(message.envoi, 'sms');
  assert.match(message.a, /Bastien Moreau, 06/);
  assert.match(message.corps, /Bonjour Bastien/);
});

test('une relance prend le prénom et la personne fêtée', async () => {
  const { json } = await appeler('/api/equipe/relances/relance-j10/envoyer', { corps: { discours: 'retraite-1' } });
  assert.match(json.corps, /Bonjour Nadia/);
  assert.match(json.corps, /Gérard Lemoine/);
  assert.doesNotMatch(json.objet + json.corps, /[{}]/);
});

test("sans accord, aucune relance ne part ; avec, chacune permet de dire stop", async () => {
  const envoyer = () => appeler('/api/equipe/relances/relance-j2/envoyer', { corps: { discours: 'mariage-1' } });
  const refus = await envoyer();
  assert.equal(refus.statut, 403);
  assert.match(refus.json.erreur, /Inès n'a pas accepté/);

  assert.equal((await appeler('/api/accords', { corps: { courriel: 'pas une adresse' } })).statut, 400);
  await appeler('/api/accords', { corps: { courriel: 'Ines@example.com' } });
  const { statut, json: relance } = await envoyer();
  assert.equal(statut, 201);
  assert.match(relance.corps, /\n\nNe plus recevoir ces messages$/);

  // Le stop vient d'une relance, pas d'un autre message, et la suivante ne part plus.
  assert.equal((await appeler('/api/messages/inconnu/stop', { methode: 'POST' })).statut, 404);
  assert.equal((await appeler(`/api/messages/${relance.id}/stop`, { methode: 'POST' })).statut, 200);
  assert.equal((await envoyer()).statut, 403);
});

test("renoncer au contrat donne un accusé daté, à l'heure de Paris", async () => {
  const demande = { nom: 'Odile Martin', commande: 'TM-1024', courriel: 'odile@example.com' };
  const { statut, json: accuse } = await appeler('/api/retractations', { corps: demande });
  assert.equal(statut, 201);
  assert.equal(accuse.a, 'Odile Martin <odile@example.com>');
  const attendu = new Date(accuse.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  assert.match(accuse.corps, new RegExp(`le \\d{1,2} \\S+ \\d{4} à ${attendu}, heure de Paris`));
  assert.match(accuse.corps, /TM-1024/);
  const [ligne] = (await appeler('/api/equipe/journal?fonction=Messages')).json;
  assert.equal(ligne.detail, 'À O••• M••• <•••@•••>');
  for (const cle of Object.keys(demande)) assert.equal((await appeler('/api/retractations', { corps: { ...demande, [cle]: ' ' } })).statut, 400);
});

test("les pages de vente disent que c'est une IA, et comment renoncer", async () => {
  const page = async (adresse) => (await appeler(adresse)).octets.toString('utf8');
  assert.match(await page('/'), /une IA écrit avec vous/);
  const achat = await page('/acheter');
  assert.ok(achat.indexOf('écrits par une IA') < achat.indexOf('<button'));
  assert.doesNotMatch(achat, /id="accord"[^>]*checked/);
  assert.match(await page('/conditions'), /href="\/renoncer"/);
});

test("l'expéditeur dit qui écrit : l'assistant IA, ou la personne qui a relu", async () => {
  const { json: seul } = await appeler('/api/invites/invite-1/deleguer', { methode: 'POST' });
  const { json: reponse } = await appeler('/api/invites/invite-2/repondre', { methode: 'POST' });
  const { json: relu } = await appeler('/api/invites/invite-1/envoyer', { corps: { objet: 'Un souvenir ?', corps: 'Bonjour Bastien.' } });
  assert.match(seul.de, /^L'assistant IA, pour Inès <[^<>]+@[^<>]+>$/);
  assert.equal(reponse.de, seul.de);
  const { json: sms } = await appeler('/api/invites/invite-1/sms', { methode: 'POST' });
  assert.equal(sms.de, "L'assistant IA, pour Inès");
  assert.match(relu.de, /^Inès <[^<>]+@[^<>]+>$/);
});

test('un texte se modifie, puis revient à son origine', async () => {
  const lire = async () => (await appeler('/api/equipe/reglages')).json.messages.find((m) => m.id === 'message-fin');
  const origine = await lire();
  await appeler('/api/equipe/reglages/message-fin', { methode: 'PUT', corps: { texte: 'Merci, à vous de lire !' } });
  assert.equal((await lire()).texte, 'Merci, à vous de lire !');
  await appeler('/api/equipe/reglages/message-fin', { methode: 'DELETE' });
  assert.deepEqual(await lire(), origine);
});

test('le widget répond sur la salle', async () => {
  const { json } = await appeler('/api/accueil', { corps: { echanges: [{ role: 'user', content: 'Quel est le tarif du samedi ?' }] } });
  assert.match(json.reponse, /3 900 €/);
});

test('le client règle le prénom et le ton de son assistante', async () => {
  await appeler('/api/client', { methode: 'PUT', corps: { prenom: 'Louise', ton: 'sobre' } });
  assert.deepEqual((await appeler('/api/client')).json, { prenom: 'Louise', ton: 'sobre' });
  assert.match((await appeler('/api/accueil')).json.message, /Louise/);
  assert.equal((await appeler('/api/client', { methode: 'PUT', corps: { prenom: '', ton: 'sobre' } })).statut, 400);
  for (const prenom of ['Humaine', 'PasUneIA']) {
    assert.equal((await appeler('/api/client', { methode: 'PUT', corps: { prenom, ton: 'sobre' } })).statut, 403);
  }
});

test("le premier message dit à l'invité ce qu'on garde de lui, une seule fois", async () => {
  modifier((etat) => { etat.boite = []; });
  const envoyer = (suite, corps) => appeler(`/api/invites/invite-1/${suite}`, corps ? { corps } : { methode: 'POST' });
  await envoyer('envoyer', { objet: 'Un souvenir ?', corps: 'Bonjour !' });
  await envoyer('deleguer');
  const [second, premier] = await boite();
  assert.match(premier.corps, /^Bonjour !\n\nInès a donné votre nom, votre adresse et votre numéro à Trois Mots, pour vous demander un souvenir\..+ : Vos données$/);
  assert.doesNotMatch(second.corps, /Vos données/);
});
