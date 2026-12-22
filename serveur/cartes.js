// Le discours en cartes à tenir en main : un paragraphe par carte, au format A6.
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { racine, erreur } from './donnees.js';
import { enOctets, finirTexte, nomDeFichier } from './exports.js';

const police = (nom) => path.join(racine, 'public', 'polices', nom);

export async function exporterCartes({ titre, texte, origine, mention }) {
  const paragraphes = texte.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (!paragraphes.length) throw erreur(400, "Il n'y a pas encore de texte à exporter.");
  const pdf = new PDFDocument({ size: 'A6', layout: 'landscape', margin: 32, autoFirstPage: false, info: { Title: titre, Creator: 'Trois Mots' } });
  pdf.registerFont('titre', police('YoungSerif-Regular.ttf'));
  pdf.registerFont('texte', police('AtkinsonHyperlegible-Regular.ttf'));
  for (const [i, paragraphe] of paragraphes.entries()) {
    pdf.addPage();
    pdf.font('titre').fontSize(11).fillColor('#6b5570').text(`${titre} · ${i + 1}/${paragraphes.length}`, { paragraphGap: 10 });
    if (mention && i === 0) pdf.font('texte').fontSize(11).fillColor('#35203a').text(mention, { paragraphGap: 10 });
    pdf.font('texte').fontSize(16).fillColor('#35203a').text(paragraphe, { lineGap: 5 });
  }
  const fichier = { octets: await enOctets(pdf), type: 'application/pdf', nom: `cartes-${nomDeFichier(titre)}.pdf` };
  return finirTexte(fichier, { titre, origine });
}
