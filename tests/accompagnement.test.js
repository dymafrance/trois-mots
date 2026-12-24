import { appeler, avecFournisseur } from './preparer.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { modifier } from '../serveur/donnees.js';
import { purger } from '../serveur/purge.js';

const demande = { fete: 'anniversaire', personne: 'Odile', auteur: 'Marc', mots: ['vive', 'drôle', 'franche'] };
const commencer = async (plus) => (await appeler('/api/discours', { corps: { ...demande, ...plus } })).json;
const dire = async (id, message) => (await appeler(`/api/discours/${id}/reponses`, { corps: { message } })).json;
const regler = (id, texte) => appeler(`/api/equipe/reglages/${id}`, { methode: 'PUT', corps: { texte } });

test('sans rien régler, un entretien ordinaire de quatre réponses montre au moins un rappel', async () => {
  const { id } = await commencer();
  const rappels = [];
  for (const reponse of ['Elle court toujours', 'Elle rit fort', 'Elle dit tout en face', 'Merci à elle']) {
    rappels.push((await dire(id, reponse)).rappel);
  }
  assert.ok(rappels.some((rappel) => /Je suis une IA/.test(rappel)));
});

test('le rappel revient au rythme choisi', async () => {
  await regler('rythme-rappel', 'toutes les 3 réponses');
  const { id } = await commencer();
  assert.equal((await dire(id, 'Elle court toujours')).rappel, null);
  assert.equal((await dire(id, 'Elle rit fort')).rappel, null);
  assert.match((await dire(id, 'Elle dit tout en face')).rappel, /Je suis une IA/);
});

test('une personne qui dit aller mal est orientée vers des humains, sans trace de son message', async () => {
  const { id } = await commencer();
  const { content } = await dire(id, 'Je vais mal.');
  for (const numero of ['3114', '119', '112']) assert.match(content, new RegExp(numero));
  assert.doesNotMatch(JSON.stringify((await appeler(`/api/discours/${id}`)).json), /Je vais mal/);
  assert.doesNotMatch(JSON.stringify((await appeler('/api/equipe/journal')).json), /Je vais mal/);
});

test("les numéros d'aide se comptent par mois, sans ligne datée", async () => {
  const lignes = async () => (await appeler('/api/equipe/journal')).json.length;
  const compte = async () => (await appeler('/api/equipe/aides')).json;
  const { id } = await commencer();
  const [avant, deja] = [await lignes(), (await compte())[0]?.nombre ?? 0];
  await dire(id, 'Je vais mal.');
  await appeler('/api/accueil', { corps: { echanges: [{ role: 'user', content: 'Je vais mal.' }] } });
  assert.equal(await lignes(), avant);
  const [mois, ...autres] = await compte();
  assert.deepEqual(Object.keys(mois), ['mois', 'nombre']);
  assert.match(mois.mois, /^\d{4}-\d{2}$/);
  assert.equal(mois.nombre, deja + 2);
  assert.equal(autres.length, 0);

  // Un compte de plus d'un an s'efface avec le journal.
  modifier((etat) => { etat.aides['2020-01'] = 3; });
  purger();
  assert.deepEqual((await compte()).map((m) => m.mois), [mois.mois]);
});

test('plusieurs tournures sont reconnues, et un souvenir triste ne suffit pas', async () => {
  const { id } = await commencer();
  for (const phrase of ['Je ne vais pas bien du tout', 'Je vais vraiment mal en ce moment', 'Je n’en peux plus', 'Mon frère est en danger', 'Ça ne va pas du tout']) {
    assert.match((await dire(id, phrase)).content, /3114/, phrase);
  }
  for (const phrase of ['Il nous manquera beaucoup', 'Elle a eu mal aux pieds en dansant', 'Ça va pas mal', 'Je vais malheureusement partir tôt']) {
    assert.doesNotMatch((await dire(id, phrase)).content, /3114/, phrase);
  }
});

test('le widget et la messagerie du Domaine orientent aussi, sans trace du message', async () => {
  const { json } = await appeler('/api/accueil', { corps: { echanges: [{ role: 'user', content: 'Je vais mal.' }] } });
  for (const numero of ['3114', '119', '112']) assert.match(json.reponse, new RegExp(numero));
  assert.doesNotMatch(json.reponse, /discours/);
  assert.doesNotMatch(JSON.stringify((await appeler('/api/equipe/journal')).json), /Je vais mal/);
});

test('un refus du modèle vaut « oui », et une panne donne quand même les numéros', async () => {
  const { id } = await commencer();
  const rendu = (status, content) => [200, { id: 'r', object: 'response', status, output: [{ id: 'm', type: 'message', role: 'assistant', status, content }] }];
  const refus = () => rendu('completed', [{ type: 'refusal', refusal: 'Non.' }]);
  const coupee = () => rendu('incomplete', [{ type: 'output_text', text: '{"categ', annotations: [] }]);
  for (const reponse of [refus, coupee]) {
    await avecFournisseur(reponse, async () => assert.match((await dire(id, 'Je vais mal.')).content, /ce moment demande une personne/));
  }
  await avecFournisseur(() => [401, { error: { message: 'clé refusée' } }], async () => {
    assert.match((await dire(id, 'Je vais mal.')).erreur, /La réponse n'est pas arrivée[^]*3114/);
  });
});

test('une personne mineure est tutoyée', async () => {
  const { id, conversation } = await commencer({ mineur: true, accordParent: true });
  assert.match(conversation[0].content, /Raconte-moi/);
  assert.match((await dire(id, 'Je vais mal.')).content, /tu peux appeler le 119, pour les enfants et les adolescents en danger ou qui risquent de l'être, ou le 3114/);
});

test("avant 18 ans, l'entretien ne commence pas sans l'accord d'un parent", async () => {
  for (const accordParent of [undefined, false, 'oui']) {
    const { statut, json } = await appeler('/api/discours', { corps: { ...demande, mineur: true, accordParent } });
    assert.equal(statut, 400);
    assert.match(json.erreur, /accord d'un parent/);
  }
  assert.equal((await appeler('/api/discours', { corps: { ...demande, mineur: true, accordParent: true } })).statut, 201);
  assert.equal((await appeler('/api/discours', { corps: demande })).statut, 201);
});

test('une personne mineure lit une mention faite pour elle, à chaque séance', async () => {
  const { id } = await commencer({ mineur: true, accordParent: true });
  assert.match((await appeler(`/api/discours/${id}`)).json.avertissement, /IA/);
  const { id: adulte } = await commencer();
  assert.equal((await appeler(`/api/discours/${adulte}`)).json.avertissement, null);
});
