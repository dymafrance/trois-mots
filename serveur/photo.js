// Le navigateur compose l'image exportée. Quand il annonce une photo fournie, le serveur vérifie que c'est bien elle,
// avant de la laisser sortir sans marque : une image générée ne passe pas sous le nom d'une photo.
import sharp from 'sharp';
import { relireImage } from './donnees.js';

const LEGENDE = 0.11; // la bande de texte, en bas de l'image exportée
const ECART_ADMIS = 12; // sur 255 : la compression et le redimensionnement changent un peu les couleurs

const vignette = async (octets) => sharp(octets).flatten({ background: '#ffffff' }).resize(32, 18, { fit: 'fill' }).toColourspace('srgb').raw().toBuffer();

export async function estLaPhoto(octets, diapo) {
  const { width, height } = await sharp(octets).metadata();
  const cadre = { width, height: height - Math.round(height * LEGENDE) };
  const recue = await sharp(octets).extract({ left: 0, top: 0, ...cadre }).png().toBuffer();
  const photo = await sharp(relireImage(diapo.image)).rotate().resize({ ...cadre, fit: 'cover' }).linear(diapo.eclaircie ? 1.45 : 1, 0).png().toBuffer();
  const [a, b] = await Promise.all([vignette(recue), vignette(photo)]);
  return a.reduce((somme, valeur, i) => somme + Math.abs(valeur - b[i]), 0) / a.length < ECART_ADMIS;
}
