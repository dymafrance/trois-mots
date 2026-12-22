// « Relu et assumé par » : une personne relit le fond d'un texte généré, et en prend la responsabilité.
// La validation porte sur une version précise. Si le texte change, elle tombe.
import { modifier, trouver, erreur } from './donnees.js';
import { decouperNoms, journaliser } from './journal.js';

const A_VERIFIER = ['chiffres', 'dates', 'noms', 'projets cités'];

export function valider(id, { nom, qualite, contact, verifie, texte }) {
  const [n, q, c] = [nom, qualite, contact].map((v) => String(v ?? '').trim().slice(0, 120));
  if (!n || !q || !c) throw erreur(400, 'Donnez votre nom, votre qualité et un contact à publier.');
  if (!A_VERIFIER.every((point) => verifie?.includes(point))) throw erreur(400, 'Vérifiez les quatre points : un survol ne suffit pas.');
  const discours = modifier((etat) => {
    const d = trouver(etat.discours, id, 'Discours');
    if (!d.texte.trim()) throw erreur(400, "Il n'y a pas encore de texte à relire.");
    if (texte !== d.texte) throw erreur(409, 'Le texte a changé depuis votre lecture. Rechargez la page, et relisez-le.');
    d.validation = { nom: n, qualite: q, contact: c, verifie: A_VERIFIER, version: d.version, date: new Date().toISOString() };
    return d;
  });
  journaliser({ fonction: 'Relecture', action: 'Texte relu et assumé', detail: `Discours ${id}, version ${discours.version}, par ${n}, ${q}`, noms: [...decouperNoms(n), n] });
  return discours;
}

export function rouvrir(id) {
  const discours = modifier((etat) => Object.assign(trouver(etat.discours, id, 'Discours'), { validation: null }));
  journaliser({ fonction: 'Relecture', action: 'Validation rouverte', detail: `Discours ${id}, version ${discours.version}` });
  return discours;
}

// Ce qui s'écrit près du titre, à l'export. Un discours privé, ou écrit par la personne elle-même, n'en porte pas.
export function mentionDe({ client, version, validation: v }) {
  if (!client || !version) return null;
  return v ? `Relu et assumé par ${v.nom}, ${v.qualite} · ${v.contact}` : 'Texte généré par IA';
}
