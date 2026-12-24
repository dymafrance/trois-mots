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

test('une relance prend le prénom et la personne fêtée', async () => {
  const { json } = await appeler('/api/equipe/relances/relance-j10/envoyer', { corps: { discours: 'retraite-1' } });
  assert.match(json.corps, /Bonjour Nadia/);
  assert.match(json.corps, /Gérard Lemoine/);
  assert.doesNotMatch(json.objet + json.corps, /[{}]/);
});

test("l'expéditeur dit qui écrit : l'assistant IA, ou la personne qui a relu", async () => {
  const { json: seul } = await appeler('/api/invites/invite-1/deleguer', { methode: 'POST' });
  const { json: reponse } = await appeler('/api/invites/invite-2/repondre', { methode: 'POST' });
  const { json: relu } = await appeler('/api/invites/invite-1/envoyer', { corps: { objet: 'Un souvenir ?', corps: 'Bonjour Bastien.' } });
  assert.match(seul.de, /^L'assistant IA, pour Inès <[^<>]+@[^<>]+>$/);
  assert.equal(reponse.de, seul.de);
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
  assert.match(premier.corps, /^Bonjour !\n\nInès a donné votre nom et votre adresse à Trois Mots, pour vous demander un souvenir\..+ : Vos données$/);
  assert.doesNotMatch(second.corps, /Vos données/);
});
