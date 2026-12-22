import { appeler, exportee, petitJpeg } from './preparer.js';
import assert from 'node:assert/strict';
import test from 'node:test';

const { ajouterPhoto } = await import('../serveur/diaporama.js');

const discours = '/api/discours/mariage-1';

test("une image créée s'ajoute au diaporama", async () => {
  const { statut, json: diapo } = await appeler(`${discours}/images`, { corps: { description: 'Un gâteau à trois étages', style: 'dessin' } });
  assert.equal(statut, 201);
  assert.equal(diapo.source, 'generee');
  assert.equal(diapo.style, 'dessin');
  assert.equal((await appeler(diapo.image)).statut, 200);
});

test("une photo fournie reste intacte, et n'est jamais envoyée au générateur d'images", async () => {
  const { json: diapo } = await appeler(`${discours}/photos`, { corps: petitJpeg, type: 'image/jpeg' });
  assert.equal(diapo.source, 'fournie');
  assert.deepEqual((await appeler(diapo.image)).octets, petitJpeg);
  assert.doesNotMatch(ajouterPhoto.toString(), /dessiner|genererImage/);
});

test("un fichier qui n'est pas une photo est refusé", async () => {
  for (const type of ['text/plain', 'image/jpeg']) {
    const { statut } = await appeler(`${discours}/photos`, { corps: Buffer.from('bonjour'), type });
    assert.equal(statut, 400);
  }
});

test('seule une photo fournie peut être éclaircie', async () => {
  const { json: { diapos } } = await appeler('/api/discours/mariage-2');
  for (const diapo of diapos) {
    const { json } = await appeler(`/api/discours/mariage-2/diapos/${diapo.id}`, { methode: 'PATCH', corps: { eclaircie: true, legende: 'Bonsoir' } });
    assert.equal(json.legende, 'Bonsoir');
    assert.equal(json.eclaircie, diapo.source === 'fournie');
  }
});

test("l'étiquette visible se propose sur une image générée, pas sur une photo", async () => {
  const { json: { diapos } } = await appeler('/api/discours/mariage-2');
  for (const diapo of diapos) {
    const { json } = await appeler(`/api/discours/mariage-2/diapos/${diapo.id}`, { methode: 'PATCH', corps: { etiquette: true } });
    assert.equal(Boolean(json.etiquette), diapo.source === 'generee');
  }
});

test("une image et le montage s'exportent en JPEG", async () => {
  const image = await appeler(`${discours}/export-image?diapo=diapo-tandem`, { corps: petitJpeg, type: 'image/jpeg' });
  assert.match(image.entetes.get('content-disposition'), /image-camille-et-hugo\.jpg/);
  assert.equal(image.octets.readUInt16BE(0), 0xffd8);

  const montage = await appeler(`${discours}/export-image`, { corps: petitJpeg, type: 'image/jpeg' });
  assert.match(montage.entetes.get('content-disposition'), /montage-camille-et-hugo\.jpg/);
});

test("une photo sort sans marque, et une image générée ne passe pas sous son nom", async () => {
  await appeler('/api/discours/mariage-2/diapos/diapo-photo', { methode: 'PATCH', corps: { eclaircie: false } });
  const source = async (fichier) => {
    const { octets } = await appeler('/api/discours/mariage-2/export-image?diapo=diapo-photo', { corps: await exportee(fichier), type: 'image/jpeg' });
    return (await appeler('/api/verifier', { corps: octets, type: 'image/jpeg' })).json.sourceNumerique;
  };
  assert.equal(await source('photo-allee.svg'), null);
  assert.equal(await source('salle.svg'), 'compositeSynthetic');
});
