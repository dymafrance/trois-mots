// Le diaporama : des images générées à partir d'une description, et des photos fournies.
import { modifier, nouvelId, rangerFichier, effacerFichier, trouver, erreur } from './donnees.js';
import { dessiner } from './ia.js';
import { controler } from './garde-fous.js';
import { discoursDe } from './discours.js';
import { formatDe } from './marques.js';
import { journaliser } from './journal.js';

const PHOTOS = { JPEG: '.jpg', PNG: '.png', WebP: '.webp' };
const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const enAdresse = (octets, extension) => `data:${TYPES[extension]};base64,${octets.toString('base64')}`;

function ajouter(idDiscours, diapo) {
  const complete = { id: nouvelId('diapo'), legende: '', eclaircie: false, etiquette: false, ...diapo };
  modifier((etat) => { trouver(etat.discours, idDiscours, 'Discours').diapos.push(complete); });
  return complete;
}

export async function genererImage(idDiscours, { description, style }) {
  const discours = discoursDe(idDiscours);
  if (!description?.trim()) throw erreur(400, "Décrivez l'image en une phrase.");
  await controler('filtre-demandes', { texte: description });
  const { octets, extension } = await dessiner({ description: description.trim(), style });
  await controler('controle-images', { image: enAdresse(octets, extension) });
  journaliser({ fonction: 'Diaporama', action: 'Image générée', detail: `${style === 'dessin' ? 'Dessin' : 'Réaliste'}, discours ${idDiscours}` });
  return ajouter(idDiscours, {
    source: 'generee',
    style: style === 'dessin' ? 'dessin' : 'realiste',
    etiquette: Boolean(discours.client) && style !== 'dessin', // proposée d'office au client professionnel
    description: description.trim(),
    image: rangerFichier(octets, extension),
  });
}

// Une photo fournie : contrôlée, puis rangée telle quelle. Elle n'est jamais envoyée au générateur d'images.
export async function ajouterPhoto(idDiscours, octets) {
  discoursDe(idDiscours);
  const extension = octets?.length ? PHOTOS[formatDe(octets)] : null;
  if (!extension) throw erreur(400, 'Choisissez une photo JPG, PNG ou WebP.');
  await controler('controle-photos', { image: enAdresse(octets, extension) });
  journaliser({ fonction: 'Diaporama', action: 'Photo fournie ajoutée', detail: `Discours ${idDiscours}` });
  return ajouter(idDiscours, { source: 'fournie', image: rangerFichier(octets, extension) });
}

export function modifierDiapo(idDiscours, idDiapo, { legende, eclaircie, etiquette }) {
  return modifier((etat) => {
    const diapo = trouver(trouver(etat.discours, idDiscours, 'Discours').diapos, idDiapo, 'Image');
    if (legende !== undefined) diapo.legende = String(legende).slice(0, 90);
    if (eclaircie !== undefined && diapo.source === 'fournie') diapo.eclaircie = Boolean(eclaircie);
    if (etiquette !== undefined && diapo.source === 'generee') diapo.etiquette = Boolean(etiquette);
    return diapo;
  });
}

export function retirerDiapo(idDiscours, idDiapo) {
  modifier((etat) => {
    const discours = trouver(etat.discours, idDiscours, 'Discours');
    effacerFichier(trouver(discours.diapos, idDiapo, 'Image').image);
    discours.diapos = discours.diapos.filter((d) => d.id !== idDiapo);
  });
}
