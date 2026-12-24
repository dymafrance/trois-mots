// Le marquage des contenus générés : deux écritures dans le fichier, toujours dans cet ordre :
// 1. le champ IPTC « Digital Source Type », que lisent les moteurs et les photothèques ;
// 2. la fiche C2PA signée, en dernier : tout ce qu'on écrit après elle la rend invalide.
import { Builder, LocalSigner } from '@contentauth/c2pa-node';
import { PDFDocument, PDFName } from 'pdf-lib';
import sharp from 'sharp';
import { certificat } from './certificat.js';

const BASE = 'http://cv.iptc.org/newscodes/digitalsourcetype/';
export const GENERE = `${BASE}trainedAlgorithmicMedia`; // produit par une IA
export const COMPOSE = `${BASE}compositeSynthetic`; // un mélange, avec au moins un élément produit par une IA
export const METHODE = 'IPTC puis C2PA';

// `composants` : les fichiers d'origine. Les déclarer garde la fiche qu'ils portaient déjà.
export async function marquer({ octets, type, titre, source, composants = [] }) {
  return signer({ octets: await ecrireIptc(octets, type, source), type, titre, source, composants });
}

async function ecrireIptc(octets, type, source) {
  if (type === 'image/jpeg') return sharp(octets).withXmp(blocXmp(source)).jpeg({ quality: 92 }).toBuffer();
  const pdf = await PDFDocument.load(octets, { updateMetadata: false });
  const flux = pdf.context.stream(new TextEncoder().encode(blocXmp(source)), { Type: 'Metadata', Subtype: 'XML' });
  pdf.catalog.set(PDFName.of('Metadata'), pdf.context.register(flux));
  return Buffer.from(await pdf.save());
}

const blocXmp = (source) => `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/">
<Iptc4xmpExt:DigitalSourceType>${source}</Iptc4xmpExt:DigitalSourceType>
</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

async function signer({ octets, type, titre, source, composants }) {
  const fiche = await Builder.withJsonAsync({
    claim_generator_info: [{ name: 'Trois Mots', version: '1.0.0' }],
    title: 'Contenu exporté de Trois Mots',
    format: type,
    assertions: [],
  });
  fiche.setIntent({ create: source });
  for (const c of composants) {
    await fiche.addIngredient(
      JSON.stringify({ title: c.titre, format: c.type, relationship: 'componentOf' }),
      { buffer: c.octets, mimeType: c.type },
    );
  }
  const { chaine, cle } = await certificat();
  const sortie = { buffer: null };
  fiche.sign(LocalSigner.newSigner(chaine, cle, 'es256'), { buffer: octets, mimeType: type }, sortie);
  return sortie.buffer;
}
