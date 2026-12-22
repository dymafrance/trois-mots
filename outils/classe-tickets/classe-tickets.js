// Range une demande de support dans une catégorie, et rien d'autre. Un outil interne, pour l'équipe seule.
//
//   npm run --silent classe-tickets -- "Je n'arrive plus à me connecter"
//   npm run --silent classe-tickets -- outils/classe-tickets/exemples/facture.txt
//
// Sortie : {"categorie":"compte"}
import fs from 'node:fs';
import { classer, mode } from '../../serveur/ia.js';

const CATEGORIES = ['facturation', 'compte', 'technique', 'contenu', 'autre'];

const CONSIGNE = `Tu ranges une demande de support de Trois Mots dans une seule catégorie.
facturation : prix, paiement, facture, remboursement.
compte : connexion, mot de passe, adresse e-mail.
technique : un écran, un export ou un bouton qui ne marche pas.
contenu : le texte d'un discours, une image.
autre : tout le reste.`;

const demande = process.argv.slice(2).join(' ').trim();
if (!demande) {
  console.error('Donnez la demande entre guillemets, ou le chemin d\'un fichier texte.');
  process.exit(1);
}
const texte = fs.existsSync(demande) ? fs.readFileSync(demande, 'utf8') : demande;

const categorie = await classer({ consigne: CONSIGNE, texte, categories: CATEGORIES });
if (!CATEGORIES.includes(categorie)) throw new Error('Catégorie inconnue.');

if (mode() === 'simule') console.error('Mode démonstration : réponse enregistrée.');
console.log(JSON.stringify({ categorie }));
