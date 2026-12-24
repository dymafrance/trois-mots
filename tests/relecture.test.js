import { appeler } from './preparer.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { extractText } from 'unpdf';

const voeux = '/api/discours/voeux-1';
const relecture = { nom: 'Hélène Marchadier', qualite: 'maire', contact: 'mairie@example.com', verifie: ['chiffres', 'dates', 'noms', 'projets cités'] };
const lire = async () => (await appeler(voeux)).json;
const valider = async (corps) => appeler(`${voeux}/validation`, { corps: { texte: (await lire()).texte, ...corps } });
const textePdf = async (adresse) => (await extractText(new Uint8Array((await appeler(adresse)).octets), { mergePages: true })).text;

test('sans relecture, le texte du client porte la mention', async () => {
  assert.equal((await lire()).mention, 'Texte généré par IA');
  assert.equal((await appeler('/api/discours/mariage-1')).json.mention, null);
});

test('la mention est écrite dans le PDF et sur les cartes, puis le nom de la personne qui a relu', async () => {
  for (const format of ['pdf', 'cartes']) assert.match(await textePdf(`${voeux}/${format}`), /Texte généré par IA/);
  await valider(relecture);
  for (const format of ['pdf', 'cartes']) assert.match(await textePdf(`${voeux}/${format}`), /Relu et assumé par Hélène Marchadier, maire/);
  await appeler(`${voeux}/validation`, { methode: 'DELETE' });
  assert.doesNotMatch(await textePdf('/api/discours/mariage-1/pdf'), /généré par IA/);
});

test('on ne valide que le texte qu\'on a sous les yeux', async () => {
  assert.equal((await valider({ ...relecture, texte: 'Une version plus ancienne.' })).statut, 409);
  assert.equal((await lire()).validation ?? null, null);
});

test('une relecture incomplète est refusée', async () => {
  assert.equal((await valider({ ...relecture, verifie: ['noms'] })).statut, 400);
  assert.equal((await valider({ ...relecture, contact: '' })).statut, 400);
});

test('la relecture fige le texte, et une réécriture la rouvre', async () => {
  assert.match((await valider(relecture)).json.mention, /^Relu et assumé par Hélène Marchadier, maire/);
  assert.equal((await appeler(`${voeux}/texte`, { methode: 'PUT', corps: { texte: 'Autre chose.' } })).statut, 409);

  const { json: reecrit } = await appeler(`${voeux}/premier-jet`, { methode: 'POST' });
  assert.equal(reecrit.validation, null);
  assert.equal(reecrit.mention, 'Texte généré par IA');
});

test('un nom corrigé dans le texte rouvre aussi la relecture', async () => {
  const { texte } = await lire();
  await appeler(`${voeux}/texte`, { methode: 'PUT', corps: { texte: `${texte} Merci à Odile.` } });
  await valider(relecture);
  await appeler('/api/equipe/personnes/corriger', { corps: { nom: 'Odile', nouveau: 'Odette' } });
  assert.equal((await lire()).validation, null);
});

test("« Pour qui l'écrivez-vous ? » : aucune réponse cochée d'avance, la personne choisit", async () => {
  const { octets } = await appeler('/entretien');
  const choix = octets.toString('utf8').match(/<input[^>]*name="usage"[^>]*>/g);
  assert.equal(choix.length, 2);
  for (const c of choix) { assert.doesNotMatch(c, /checked/); assert.match(c, /required/); }
});
