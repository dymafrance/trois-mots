// Le seul fichier qui parle au fournisseur de modèles. Pour en changer, il n'y a que celui-ci à réécrire.
// Sans clé d'API, les réponses viennent de ia-simulee.js : elles sont écrites d'avance.
import OpenAI from 'openai';
import * as simulee from './ia-simulee.js';

export function mode() {
  if (process.env.IA_MODE === 'simule') return 'simule';
  return process.env.OPENAI_API_KEY ? 'reel' : 'simule';
}

let client;
// Au-delà de deux minutes et demie, on n'attend plus : la personne lit le message de panne.
const fournisseur = () => (client ??= new OpenAI({ timeout: 150_000, maxRetries: 1 }));

function modele(nom) {
  if (!process.env[nom]) throw new Error(`Il manque ${nom} dans le fichier .env (voir .env.example).`);
  return process.env[nom];
}

// Le texte d'une réponse. Il est vide quand le modèle refuse, ou quand la réponse est coupée.
function lireTexte({ status, error, output_text: texte }) {
  if (status === 'failed') throw new Error(error?.message ?? 'Le fournisseur a échoué.');
  return status === 'completed' ? (texte ?? '').trim() : '';
}

// Écrit un texte. `echanges` est la conversation : [{ role: 'user' ou 'assistant', content: '…' }].
// `demande` décrit ce qu'on attend ; elle sert seulement au mode démonstration.
export async function ecrire({ consigne, echanges, demande }) {
  if (mode() === 'simule') return simulee.ecrire({ consigne, echanges, demande });
  const reponse = await fournisseur().responses.create({
    model: modele('MODELE_TEXTE'),
    instructions: consigne,
    input: echanges,
    reasoning: { effort: 'none' },
    store: false,
  });
  const texte = lireTexte(reponse);
  if (!texte) throw new Error('Réponse vide, refusée ou coupée.');
  return texte;
}

// Range un texte dans une seule catégorie, prise dans une liste fermée. Rend null si le modèle ne tranche pas.
// `usage` sert seulement au mode démonstration.
export async function classer({ consigne, texte, categories, usage = 'ticket' }) {
  if (mode() === 'simule') return simulee.classer({ texte, usage });
  const reponse = await fournisseur().responses.create({
    model: modele('MODELE_TEXTE'),
    instructions: consigne,
    input: texte,
    reasoning: { effort: 'none' },
    store: false,
    text: {
      format: {
        type: 'json_schema',
        name: 'categorie',
        strict: true,
        schema: {
          type: 'object',
          properties: { categorie: { type: 'string', enum: categories } },
          required: ['categorie'],
          additionalProperties: false,
        },
      },
    },
  });
  const texteRendu = lireTexte(reponse);
  return texteRendu ? JSON.parse(texteRendu).categorie : null;
}

// Dessine une image à partir d'une description. Renvoie le fichier tel que le fournisseur l'a livré.
export async function dessiner({ description, style }) {
  if (mode() === 'simule') return simulee.dessiner({ description });
  const rendu = style === 'dessin' ? 'Dessin au trait et à la gouache, couleurs douces.' : 'Photographie réaliste, lumière naturelle.';
  const reponse = await fournisseur().images.generate({
    model: modele('MODELE_IMAGE'),
    prompt: `${description}\n${rendu}`,
    size: '1536x864',
    quality: 'medium',
    complexity: 'low',
    output_format: 'png',
  });
  return { octets: Buffer.from(reponse.data[0].b64_json, 'base64'), extension: '.png' };
}

// Demande au fournisseur si une demande ou une image pose problème. Répond vrai ou faux, rien de plus.
export async function signalerContenu({ texte, image }) {
  if (mode() === 'simule') return false;
  const reponse = await fournisseur().moderations.create({
    model: modele('MODELE_CONTROLE'),
    input: [
      ...(texte ? [{ type: 'text', text: texte }] : []),
      ...(image ? [{ type: 'image_url', image_url: { url: image } }] : []),
    ],
  });
  return reponse.results.some((r) => r.flagged);
}
