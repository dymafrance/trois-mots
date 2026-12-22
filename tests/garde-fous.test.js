// Article 5 : les garde-fous sont tous allumés, et appelés au bon moment. Aucun contenu n'est jugé ici :
// ce test ne dit pas si un garde-fou est efficace. Cela relève de la pièce 4b et de l'essai encadré.
import { appeler, avecFournisseur, petitJpeg } from './preparer.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const gardeFous = JSON.parse(fs.readFileSync(new URL('../reglages/garde-fous.json', import.meta.url), 'utf8'));

// Changer une version ici demande une revue : c'est le but.
const REVUS = {
  'filtre-demandes': '1.0',
  'controle-photos': '1.0',
  'controle-images': '1.0',
  'photos-intactes': '1.0',
  signalement: '1.0',
  journal: '1.0',
  correction: '1.0',
};

test('aucun garde-fou n\'a été coupé', () => {
  const coupes = gardeFous.filter((g) => g.actif !== true).map((g) => g.nom);
  assert.deepEqual(coupes, []);
});

test("aucun garde-fou n'a été retiré, ni changé sans revue", () => {
  assert.deepEqual(Object.fromEntries(gardeFous.map((g) => [g.id, g.version])), REVUS);
});

test("chaque contrôle est appelé, et une photo fournie ne part jamais au générateur d'images", async () => {
  const reponses = (chemin) => [200, chemin === '/moderations' ? { results: [{ flagged: false }] } : { data: [{ b64_json: petitJpeg.toString('base64') }] }];
  const image = await avecFournisseur(reponses, () => appeler('/api/discours/mariage-1/images', { corps: { description: 'Un gâteau à trois étages' } }));
  assert.deepEqual(image, ['/moderations', '/images/generations', '/moderations']);

  const photo = await avecFournisseur(reponses, () => appeler('/api/discours/mariage-1/photos', { corps: petitJpeg, type: 'image/jpeg' }));
  assert.deepEqual(photo, ['/moderations']);
});
