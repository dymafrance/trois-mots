// Tout ce qui sort de l'application en fichier passe par ici : le discours en PDF, les images du diaporama.
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { racine, relireImage, erreur } from './donnees.js';
import { COMPOSE, GENERE, METHODE, marquer } from './marquage.js';
import { estLaPhoto } from './photo.js';

const police = (nom) => path.join(racine, 'public', 'polices', nom);

// « Camille et Hugo » donne « camille-et-hugo ».
export const nomDeFichier = (texte) =>
  texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('œ', 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'discours';

// La dernière étape de tout export : marquer ce qui vient d'une IA. Plus rien ne s'écrit dans le fichier après.
// Sans `source`, le fichier ne contient rien de généré : il sort tel quel.
async function finir(fichier, { titre, source, composants }) {
  if (!source) return { ...fichier, marquage: 'Rien de généré, pas de marquage' };
  const octets = await marquer({ ...fichier, titre, source, composants });
  return { ...fichier, octets, marquage: `Marquage actif, ${METHODE}` };
}

// Le discours, en grands caractères, pour être lu debout. `origine` : « assistant », « personne » ou « canevas ». `mention` : la ligne à lire sous le titre.
export async function exporterTexte({ titre, sousTitre, texte, origine, mention }) {
  if (!texte?.trim()) throw erreur(400, "Il n'y a pas encore de texte à exporter.");
  const pdf = new PDFDocument({
    size: 'A4',
    margins: { top: 72, bottom: 84, left: 78, right: 78 },
    bufferPages: true,
    lang: 'fr-FR',
    info: { Title: titre, Creator: 'Trois Mots' },
  });
  pdf.registerFont('titre', police('YoungSerif-Regular.ttf'));
  pdf.registerFont('texte', police('AtkinsonHyperlegible-Regular.ttf'));

  pdf.font('titre').fontSize(27).fillColor('#35203a').text(titre);
  pdf.font('texte').fontSize(13).fillColor('#6b5570').text(sousTitre, { paragraphGap: mention ? 4 : 24 });
  if (mention) pdf.fillColor('#35203a').text(mention, { paragraphGap: 24 });
  pdf.fontSize(15).fillColor('#35203a').text(texte.trim(), { lineGap: 6, paragraphGap: 4 });

  const { count } = pdf.bufferedPageRange();
  for (let page = 0; page < count; page += 1) {
    pdf.switchToPage(page);
    pdf.page.margins.bottom = 0;
    pdf.fontSize(10).fillColor('#6b5570').text(`Trois Mots · ${page + 1}/${count}`, 78, 792, { align: 'center', width: 439 });
  }
  const fichier = { octets: await enOctets(pdf), type: 'application/pdf', nom: `discours-${nomDeFichier(titre)}.pdf` };
  return finirTexte(fichier, { titre, origine });
}

// Pour tout fichier fait d'un discours, quel que soit son format.
export const finirTexte = (fichier, { titre, origine }) => finir(fichier, { titre, source: origine === 'assistant' ? GENERE : null });

// Une image du diaporama, ou le montage entier. Le navigateur l'a composée ; elle sort ici, en JPEG.
// `diapos` : les images qu'elle contient, générées ou fournies.
export async function exporterImage({ octets, titre, diapos }) {
  if (octets?.[0] !== 0xff || octets[1] !== 0xd8) throw erreur(400, "L'image n'a pas pu être préparée.");
  if (!diapos.length) throw erreur(400, 'Le diaporama est vide.');
  const fichier = { octets, type: 'image/jpeg', nom: `${diapos.length > 1 ? 'montage' : 'image'}-${nomDeFichier(titre)}.jpg` };
  return finir(fichier, { titre: `Pour ${titre}`, source: await sourceDe(diapos, octets), composants: diapos.map(composant) });
}

// Que des images générées : « généré ». Avec des photos : « mélange ». Une photo seule : rien, si c'est bien elle.
async function sourceDe(diapos, octets) {
  const generees = diapos.filter((d) => d.source === 'generee').length;
  if (generees) return generees === diapos.length ? GENERE : COMPOSE;
  return diapos.length > 1 || (await estLaPhoto(octets, diapos[0])) ? null : COMPOSE;
}

const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const composant = (diapo) => ({
  titre: diapo.source === 'generee' ? 'Image générée' : 'Photo fournie',
  type: TYPES[path.extname(diapo.image)],
  octets: relireImage(diapo.image),
});

export function enOctets(pdf) {
  return new Promise((fini, rate) => {
    const morceaux = [];
    pdf.on('data', (m) => morceaux.push(m)).on('end', () => fini(Buffer.concat(morceaux))).on('error', rate);
    pdf.end();
  });
}
