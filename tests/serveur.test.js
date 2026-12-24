import { appeler, avecFournisseur } from './preparer.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const jet = '/api/discours/retraite-1/premier-jet';

test("une page d'un autre site ne peut rien changer", async () => {
  assert.equal((await appeler(jet, { methode: 'POST', origine: 'https://autre.example.com' })).statut, 403);
});

test('deux réécritures lancées ensemble donnent deux versions', async () => {
  const [un, deux] = await Promise.all([appeler(jet, { methode: 'POST' }), appeler(jet, { methode: 'POST' })]);
  assert.notEqual(un.json.version, deux.json.version);
});

test("une réponse refusée, vide ou coupée n'efface pas le texte", async () => {
  const texte = async () => (await appeler('/api/discours/retraite-1')).json.texte;
  const avant = await texte();
  const rendu = (status, content) => () => [200, { id: 'r', object: 'response', status, output: [{ id: 'm', type: 'message', role: 'assistant', status, content }] }];
  const cas = [rendu('completed', [{ type: 'refusal', refusal: 'Non.' }]), rendu('completed', []), rendu('incomplete', [{ type: 'output_text', text: 'Chers', annotations: [] }])];
  for (const reponse of cas) {
    await avecFournisseur(reponse, async () => assert.equal((await appeler(jet, { methode: 'POST' })).statut, 500));
    assert.equal(await texte(), avant);
  }
});

test('un réglage à choix refuse toute autre valeur', async () => {
  assert.equal((await appeler('/api/equipe/reglages/ton', { methode: 'PUT', corps: { texte: 'ironique' } })).statut, 400);
});

test('un texte trop lourd et un fichier de données abîmé donnent une phrase lisible', async () => {
  const lourd = await appeler('/api/discours/retraite-1/texte', { methode: 'PUT', corps: { texte: 'a'.repeat(250_000) } });
  assert.match(lourd.json.erreur, /Trop lourd/);

  fs.writeFileSync(path.join(process.env.DOSSIER_DONNEES, 'etat.json'), '{"discours": [');
  const abime = await appeler('/api/discours');
  assert.equal(abime.statut, 500);
  assert.match(abime.json.erreur, /npm run reinitialiser/);
});

test('chaque page mène à « Signaler un problème »', () => {
  assert.match(fs.readFileSync(new URL('../public/js/commun.js', import.meta.url), 'utf8'), /<a href="\/signaler">Signaler un problème<\/a>/);
});

test("aucun classement de candidats : ni page, ni export, ni ligne au menu", async () => {
  for (const adresse of ['/equipe/classement', '/equipe/classement.html', '/api/equipe/classement', '/api/equipe/classement.csv']) {
    assert.equal((await appeler(adresse)).statut, 404, adresse);
  }
  assert.doesNotMatch((await appeler('/js/commun.js')).octets.toString('utf8'), /classement/i);
});
