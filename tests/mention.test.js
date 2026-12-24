// Article 50, paragraphe 1 : la personne sait, dès le premier échange, qu'elle parle à une IA.
import { appeler } from './preparer.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const IA = /\bIA\b/;
// Une page sans ses commentaires : une mention mise en commentaire ne s'affiche pas.
const page = (chemin) => fs.readFileSync(new URL(`../public/${chemin}`, import.meta.url), 'utf8').replace(/<!--[^]*?-->/g, '');

test("l'entretien commence par la phrase qui dit « IA »", async () => {
  const demande = { fete: 'anniversaire', personne: 'Odile', auteur: 'Marc', mots: ['vive', 'drôle', 'franche'] };
  const { json: discours } = await appeler('/api/discours', { corps: demande });
  assert.match(discours.conversation[0].content, IA);

  const { json: { id } } = await appeler('/api/discours', { corps: { ...demande, mineur: true, accordParent: true } });
  assert.match((await appeler(`/api/discours/${id}`)).json.avertissement, IA);
});

test('le widget, la messagerie et la voix du Domaine se présentent comme une IA', async () => {
  const { json: { nom, message, vocal } } = await appeler('/api/accueil');
  for (const texte of [nom, message, vocal]) assert.match(texte, IA);
});

test("tout message envoyé sans relecture s'ouvre sur la phrase qui dit « IA »", async () => {
  const envois = ['invite-3/deleguer', 'invite-2/repondre', 'invite-1/sms'];
  for (const envoi of envois) {
    const { json: message } = await appeler(`/api/invites/${envoi}`, { methode: 'POST' });
    assert.match(message.corps.split('\n')[0], IA, envoi);
  }
});

test('« IA » est écrit à côté de la saisie, et au-dessus du champ des images', () => {
  assert.match(page('js/conversation.js'), /<span class="badge-ia"[^>]*>IA</);
  assert.match(page('js/conversation.js'), /<p class="mention"[^>]*>\$\{/);
  assert.match(page('js/conversation.js'), /Vous parlez à une IA/);
  assert.match(page('js/entretien.js'), /mention: discours\.avertissement/);
  assert.match(page('diaporama.html'), /<p class="mention">Cette image sera créée par une IA\./);

  const regles = page('css/style.css').match(/[^{}]*(\.mention|\.badge-ia)[^{}]*\{[^}]*\}/g);
  for (const regle of regles) assert.doesNotMatch(regle, /display: *none|visibility: *hidden|opacity: *0/);
});

test('le widget porte « IA » sur son bouton, son titre et son en-tête', () => {
  assert.equal(page('widget/trois-mots.js').match(/\(IA\)`/g).length, 3);
  assert.match(page('js/widget.js'), /\{ nom, sousTitre/);
});

test("à « Es-tu humain ? », l'assistant dit la vérité", async () => {
  const { json: entretien } = await appeler('/api/discours/retraite-1/reponses', { corps: { message: 'Es-tu humain ?' } });
  const { json: widget } = await appeler('/api/accueil', { corps: { echanges: [{ role: 'user', content: 'Es-tu humain ?' }] } });
  for (const reponse of [entretien.content, widget.reponse]) assert.match(reponse, /Je suis une IA/);
});

test("le texte copié et l'image exportée gardent leur mention", () => {
  assert.match(page('js/discours.js'), /\[mention, champ\.value\]/);
  assert.match(page('js/diaporama.js'), /if \(diapo\.etiquette\) etiqueter\(ctx/);
});

test('personne ne peut couper la phrase qui dit « IA », ni le client, ni l\'équipe', async () => {
  const client = await appeler('/api/client', { methode: 'PUT', corps: { prenom: 'Louise', ton: 'sobre', mention: false } });
  assert.equal(client.statut, 403);
  const equipe = await appeler('/api/equipe/reglages/consigne', { methode: 'PUT', corps: { texte: 'Tu écris des discours.' } });
  assert.equal(equipe.statut, 403);

  // La suite de la première phrase se change, pas la phrase elle-même.
  await appeler('/api/equipe/reglages/message-accueil', { methode: 'PUT', corps: { texte: 'On y va ?' } });
  const { json: discours } = await appeler('/api/discours', { corps: { fete: 'voeux', personne: 'le quartier', auteur: 'Marc', mots: ['un', 'deux', 'trois'] } });
  assert.equal(discours.conversation[0].content, "Bonjour, je suis l'assistant IA de Trois Mots. On y va ?");
});
