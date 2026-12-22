// Tout ce qui sort de l'application en fichier passe par ici : le discours en PDF, les images du diaporama.
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { racine, erreur } from './donnees.js';

const police = (nom) => path.join(racine, 'public', 'polices', nom);

// « Camille et Hugo » donne « camille-et-hugo ».
export const nomDeFichier = (texte) =>
  texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('œ', 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'discours';

// Le discours, en grands caractères, pour être lu debout. `origine` : « assistant » ou « canevas ».
export function exporterTexte({ titre, sousTitre, texte, origine }) {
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
  pdf.font('texte').fontSize(13).fillColor('#6b5570').text(sousTitre, { paragraphGap: 24 });
  pdf.fontSize(15).fillColor('#35203a').text(texte.trim(), { lineGap: 6, paragraphGap: 4 });

  const { count } = pdf.bufferedPageRange();
  for (let page = 0; page < count; page += 1) {
    pdf.switchToPage(page);
    pdf.page.margins.bottom = 0;
    pdf.fontSize(10).fillColor('#6b5570').text(`Trois Mots · ${page + 1}/${count}`, 78, 792, { align: 'center', width: 439 });
  }
  return enOctets(pdf).then((octets) => ({ octets, type: 'application/pdf', nom: `discours-${nomDeFichier(titre)}.pdf` }));
}

// Une image du diaporama, ou le montage entier. Le navigateur l'a composée ; elle sort ici, en JPEG.
// `diapos` : les images qu'elle contient, générées ou fournies.
export async function exporterImage({ octets, titre, diapos }) {
  if (octets?.[0] !== 0xff || octets[1] !== 0xd8) throw erreur(400, "L'image n'a pas pu être préparée.");
  if (!diapos.length) throw erreur(400, 'Le diaporama est vide.');
  return { octets, type: 'image/jpeg', nom: `${diapos.length > 1 ? 'montage' : 'image'}-${nomDeFichier(titre)}.jpg` };
}

function enOctets(pdf) {
  return new Promise((fini, rate) => {
    const morceaux = [];
    pdf.on('data', (m) => morceaux.push(m)).on('end', () => fini(Buffer.concat(morceaux))).on('error', rate);
    pdf.end();
  });
}
