// Article 50, paragraphe 2 : tout ce qui est généré sort marqué, et la marque tient.
import { appeler, exportee, petitJpeg } from './preparer.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const discours = '/api/discours/mariage-1';
const image = { corps: petitJpeg, type: 'image/jpeg' };

// Un nouvel export ? Il s'ajoute ici : le dernier test compte les exports de l'application.
const GENERES = [
  ['le discours en PDF', `${discours}/pdf`],
  ['les cartes à tenir en main', `${discours}/cartes`],
  ["l'image du diaporama", `${discours}/export-image?diapo=diapo-tandem`, image],
  ['le montage', `${discours}/export-image`, image],
];

const exporter = async (chemin, options) => (await appeler(chemin, options)).octets;
const lire = async (octets) => (await appeler('/api/verifier', { corps: octets, type: 'application/octet-stream' })).json;

async function exigerMarque(octets) {
  const { fiche, origine, sourceNumerique } = await lire(octets);
  assert.equal(fiche, 'intacte');
  assert.match(origine, /^(trainedAlgorithmicMedia|compositeSynthetic)$/);
  assert.equal(sourceNumerique, origine);
}

for (const [nom, chemin, options] of GENERES) {
  test(`${nom} : fiche signée intacte, et champ IPTC`, async () => {
    await exigerMarque(await exporter(chemin, options));
  });
}

test('un export sans fiche, ou modifié après la signature, est arrêté', async () => {
  await assert.rejects(exigerMarque(petitJpeg));
  const modifie = Buffer.from(await exporter(`${discours}/pdf`));
  modifie[modifie.indexOf('Trois Mots')] += 1;
  await assert.rejects(exigerMarque(modifie));
});

test("ce qui n'est pas généré ne se fait pas passer pour généré", async () => {
  const canevas = await exporter('/api/canevas/pdf', { corps: { titre: 'Mariage', texte: 'Chers amis, levons nos verres !' } });
  assert.deepEqual(await lire(canevas), { format: 'PDF', sourceNumerique: null, fiche: 'absente' });
  await appeler('/api/discours/mariage-2/diapos/diapo-photo', { methode: 'PATCH', corps: { eclaircie: false } });
  const photo = await exporter('/api/discours/mariage-2/export-image?diapo=diapo-photo', { ...image, corps: await exportee('photo-allee.svg') });
  assert.equal((await lire(photo)).fiche, 'absente');
});

test('chaque export de l\'application a son test', () => {
  const code = fs.readFileSync(new URL('../serveur/app.js', import.meta.url), 'utf8');
  assert.equal(code.match(/(?<!function )livrer\(res, /g).length, 4, 'Un export a été ajouté ou retiré : mettez la liste GENERES à jour, puis ce nombre.');
});
