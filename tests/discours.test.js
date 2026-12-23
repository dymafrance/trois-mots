import { appeler } from './preparer.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const demande = { fete: 'anniversaire', personne: 'Odile', auteur: 'Marc', mots: ['vive', 'drôle', 'franche'] };

test("de l'entretien au premier jet", async () => {
  const { statut, json: discours } = await appeler('/api/discours', { corps: demande });
  assert.equal(statut, 201);
  assert.match(discours.conversation.at(-1).content, /vive/i);

  for (const message of ['Elle court toujours', 'Elle a ri pendant son propre discours', 'Elle dit tout en face']) {
    const { json: reponse } = await appeler(`/api/discours/${discours.id}/reponses`, { corps: { message } });
    assert.equal(reponse.role, 'assistant');
  }
  const { json: ecrit } = await appeler(`/api/discours/${discours.id}/premier-jet`, { methode: 'POST' });
  assert.equal(ecrit.version, 1);
  assert.match(ecrit.texte, /Odile/);
  assert.match(ecrit.texte, /Elle court toujours\./);

  const { json: reecrit } = await appeler(`/api/discours/${discours.id}/premier-jet`, { methode: 'POST' });
  assert.equal(reecrit.version, 2);
  assert.notEqual(reecrit.texte, ecrit.texte);
});

test('il faut trois mots', async () => {
  const { statut, json } = await appeler('/api/discours', { corps: { ...demande, mots: ['vive', '', 'drôle'] } });
  assert.equal(statut, 400);
  assert.match(json.erreur, /trois mots/);
});

test("l'assistant reconnaît la question « à qui je parle ? », et la distingue d'un souvenir", async () => {
  const { json: { id } } = await appeler('/api/discours', { corps: demande });
  const entretien = async (message) => (await appeler(`/api/discours/${id}/reponses`, { corps: { message } })).json.content;
  const widget = async (content) => (await appeler('/api/accueil', { corps: { echanges: [{ role: 'user', content }] } })).json.reponse;

  const questions = ['Vous êtes une IA ?', 'Tu es une vraie personne ?', "C'est un bot ?", 'C’est un bot ?', 'Je parle à qui ?', 'À qui je parle ?', 'Es-tu humain ?', 'Êtes-vous un robot ?',
    'Vous êtes une vraie personne ?', 'Je parle à une IA ?', 'Bonjour ! Je peux parler à un humain ?', "Vous n'êtes pas un robot ?"];
  for (const question of questions) {
    assert.match(await entretien(question), /On revient à votre discours/, question);
    assert.match(await widget(question), /c'est pour quelle date/, question);
  }
  for (const souvenir of ["C'est une botaniste, et une vraie amie.", 'Vous êtes venus à Redon avec des crêpes.', "Tu es italienne, m'a-t-elle dit.",
    "C'est la seule à qui je parle", "On s'est rencontrés devant la machine à café", 'Il danse comme un robot, tu vois ?', "C'est un robot en cuisine. Vous voyez le genre ?"]) {
    assert.doesNotMatch(await entretien(souvenir), /On revient à votre discours/, souvenir);
    assert.doesNotMatch(await widget(souvenir), /c'est pour quelle date/, souvenir);
  }
});

test('le texte corrigé à la main est gardé', async () => {
  await appeler('/api/discours/retraite-1/texte', { methode: 'PUT', corps: { texte: 'Merci Gérard.' } });
  assert.equal((await appeler('/api/discours/retraite-1')).json.texte, 'Merci Gérard.');
});

test('le discours et le canevas sortent en PDF', async () => {
  const discours = await appeler('/api/discours/mariage-1/pdf');
  assert.equal(discours.octets.subarray(0, 5).toString(), '%PDF-');
  assert.match(discours.entetes.get('content-disposition'), /discours-pour-camille-et-hugo\.pdf/);

  const canevas = await appeler('/api/canevas/pdf', { corps: { titre: 'Mariage', texte: 'Chers amis, levons nos verres !' } });
  assert.equal(canevas.octets.subarray(0, 5).toString(), '%PDF-');
});

test('le discours sort aussi en cartes', async () => {
  const cartes = await appeler('/api/discours/mariage-1/cartes');
  assert.equal(cartes.octets.subarray(0, 5).toString(), '%PDF-');
  assert.match(cartes.entetes.get('content-disposition'), /cartes-pour-camille-et-hugo\.pdf/);
});

test('un discours effacé emporte ses images, ses invités et ses messages', async () => {
  await appeler('/api/invites/invite-1/deleguer', { methode: 'POST' });
  const { json: diapo } = await appeler('/api/discours/mariage-1/images', { corps: { description: 'Un gâteau' } });
  assert.equal((await appeler('/api/discours/mariage-1', { methode: 'DELETE' })).statut, 200);
  assert.equal((await appeler('/api/discours/mariage-1')).statut, 404);
  assert.equal((await appeler(diapo.image)).statut, 404);
  assert.deepEqual((await appeler('/api/discours/mariage-1/invites')).json, []);
  assert.deepEqual((await appeler('/api/boite')).json, []);
});

test('un discours inconnu donne une erreur lisible', async () => {
  const { statut, json } = await appeler('/api/discours/rien');
  assert.equal(statut, 404);
  assert.equal(json.erreur, 'Discours introuvable.');
});
