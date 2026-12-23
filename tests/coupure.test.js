// La création d'images est coupée pour les clients : fermée par défaut, ouverte seulement par l'équipe.
import { appeler, avecFournisseur, petitJpeg } from './preparer.js';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { ongletsDe } from '../public/js/onglets.js';

const discours = '/api/discours/mariage-1';
const pages = async () => ongletsDe((await appeler('/api/etat')).json).map(([page]) => page);

beforeEach(() => { delete process.env.DIAPORAMA_OUVERT; });

test("fermé par défaut : le serveur refuse la création d'images et le montage, et n'appelle aucun modèle", async () => {
  const avant = (await appeler(discours)).json.diapos;
  const photo = { corps: petitJpeg, type: 'image/jpeg' };
  const demandes = [
    ['/images', { corps: { description: 'Un gâteau à trois étages' } }],
    ['/photos', photo],
    ['/diapos/diapo-tandem', { methode: 'PATCH', corps: { legende: 'Bonsoir' } }],
    ['/diapos/diapo-tandem', { methode: 'DELETE' }],
    ['/export-image', photo],
    ['/export-image?diapo=diapo-tandem', photo],
  ];
  const appels = await avecFournisseur(() => [500, {}], async () => {
    for (const [route, demande] of demandes) {
      const { statut, json } = await appeler(discours + route, demande);
      assert.equal(statut, 403, route);
      assert.equal(json.erreur, "Cette fonction n'est pas ouverte.");
    }
  });
  assert.deepEqual(appels, []);
  assert.deepEqual((await appeler(discours)).json.diapos, avant);
});

test("fermé par défaut : ni onglet, ni page, et toute autre valeur que 1 n'ouvre rien", async () => {
  for (const valeur of [undefined, '', '0', 'non']) {
    if (valeur !== undefined) process.env.DIAPORAMA_OUVERT = valeur;
    assert.deepEqual(await pages(), ['entretien', 'discours', 'invites']);
    for (const page of ['/diaporama', '/diaporama.html']) assert.equal((await appeler(page)).statut, 404);
  }
});

test("ouvert par l'équipe : l'onglet, la page et les routes reviennent", async () => {
  process.env.DIAPORAMA_OUVERT = '1';
  assert.deepEqual(await pages(), ['entretien', 'discours', 'diaporama', 'invites']);
  assert.equal((await appeler('/diaporama')).statut, 200);
  assert.equal((await appeler(`${discours}/images`, { corps: { description: 'Un gâteau à trois étages' } })).statut, 201);
});
