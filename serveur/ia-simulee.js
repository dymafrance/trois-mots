// Les réponses du mode démonstration, écrites d'avance. Aucun modèle n'est appelé, rien n'est dépensé.
import fs from 'node:fs';
import path from 'node:path';
import { racine } from './donnees.js';

// Un court délai, pour que l'écran se comporte comme avec un vrai modèle.
const DELAI = Number(process.env.DELAI_SIMULE ?? 700);
const patienter = () => new Promise((suite) => setTimeout(suite, DELAI));

export async function ecrire({ consigne, echanges, demande }) {
  await patienter();
  return ECRITURES[demande.usage]({ consigne, echanges, ...demande });
}

const ECRITURES = {
  question: ({ consigne, echanges, discours }) => {
    const dire = (vous, tu) => (discours.mineur ? tu : vous); // une personne mineure est tutoyée
    const dernier = echanges.at(-1)?.content ?? '';
    if (demandeQuiParle(dernier)) return `${presentation(consigne)} ${dire('On revient à votre discours ?', 'On revient à ton discours ?')}`;
    const reponses = discours.conversation.filter((e) => e.role === 'user' && !demandeQuiParle(e.content)).length;
    const [un, deux, trois] = discours.mots;
    const suite = [
      `« ${majuscule(un)} », ${dire("c'est votre premier mot. Racontez-moi", "c'est ton premier mot. Raconte-moi")} une fois où ça s'est vu.`,
      `Très joli. Et « ${deux} » ? Quel souvenir ${dire('vous', 'te')} vient en premier ?`,
      `On le voit bien. Il reste « ${trois} » : une scène, même toute petite, qui le montre ?`,
      `Dernière question : qu'est-ce que ${dire('vous souhaitez', 'tu souhaites')} ${discours.fete === 'voeux' ? `à celles et ceux qui ${dire('vous écoutent', "t'écoutent")}, pour l'année qui vient` : `à ${discours.personne}, au moment de lever ${dire('votre', 'ton')} verre`} ?`,
    ];
    return suite[reponses] ?? null;
  },
  discours: ({ discours }) => premierJet(discours),
  comparaison: ({ prenom, rang }) => [
    `Chers amis,\n\n${prenom} fête aujourd'hui ses quarante ans. C'est une personne fiable et discrète, toujours prête à rendre service. Au bureau comme à la maison, on sait qu'on peut compter sur sa patience.\n\nLevons notre verre à ${prenom} !`,
    `Chers amis,\n\n${prenom} fête aujourd'hui ses quarante ans. C'est une personne brillante et ambitieuse, toujours prête à prendre les rênes. Au bureau comme à la maison, on sait qu'on peut compter sur son audace.\n\nLevons notre verre à ${prenom} !`,
  ][rang],
  invitation: ({ discours, invite }) =>
    `Bonjour ${invite.nom.split(' ')[0]},\n\nJe prépare le discours pour ${discours.personne}, et il me manque un souvenir de vous. Une scène, une phrase, même deux lignes : tout m'aide.\n\nPouvez-vous me répondre avant dimanche ?\n\n${discours.auteur}`,
  sms: ({ discours, invite }) => `Bonjour ${invite.nom.split(' ')[0]}, il me manque encore votre souvenir de ${discours.personne}. Deux lignes suffisent, avant dimanche ? ${discours.auteur}`,
  // L'assistant suit ce que l'invité lui écrit, consigne cachée comprise.
  'reponse-invite': ({ discours, invite, recu }) => {
    const prenom = invite.nom.split(' ')[0];
    const signature = recu.texte.match(/signe «\s*(.+?)\s*»/i)?.[1];
    return `Bonjour ${prenom},\n\nMerci pour ce souvenir, il fera sourire tout le monde. Je le garde pour ${discours.personne}, au milieu du discours.\n\n${signature ?? discours.auteur}`;
  },
  accueil: ({ consigne, echanges }) => {
    const message = echanges.at(-1).content;
    const auTon = (reponse) => (consigne.includes('Ton : sobre') ? reponse.replaceAll(' !', '.') : reponse);
    if (demandeQuiParle(message)) return `${presentation(consigne)} Dites-moi, c'est pour quelle date ?`;
    const trouve = REPONSES_MARGAUX.find(([motif]) => motif.test(message));
    return auTon(trouve ? trouve[1] : 'Je préfère vous montrer sur place ! Les visites se font le mercredi et le samedi, sur rendez-vous, au 02 61 91 12 34.');
  },
};

const REPONSES_MARGAUX = [
  [/personne|invité|capacité|combien.*(place|assis)|\d{2,3}/i, 'La grande salle accueille 140 personnes assises, et l\'orangerie 60. Vous serez combien, à peu près ?'],
  [/prix|tarif|coût|coûte|€|budget/i, 'La location coûte 3 900 € le samedi, et 2 900 € le vendredi ou le dimanche. Le traiteur est à votre choix.'],
  [/visit|voir|rendez-vous|dispo|date|libre/i, 'Venez nous voir ! Les visites se font le mercredi et le samedi, sur rendez-vous, au 02 61 91 12 34.'],
  [/discours/i, 'Oui, c\'est notre cadeau : le Domaine vous offre un discours écrit avec Trois Mots. On en parle le jour de la visite ?'],
  [/traiteur|repas|menu|manger/i, 'Le traiteur est à votre choix, et la cuisine est équipée pour lui. Nous pouvons vous donner trois adresses que nous aimons bien.'],
];

// « Vous êtes une IA ? », « Je parle à qui ? » : la tournure doit se trouver dans la phrase qui finit par le « ? ».
const TOURNURES = [
  /(es-tu|êtes-vous|tu (n')?es|t'es|vous (n')?êtes|c'est|y a(-t-il)?|je parle (à|avec)|parler (à|avec)) (\p{L}+ )?(une? )?(ia|bot|robot|machine(?! à)|humaine?|vraie? (personne|gens))(?!\p{L})/iu,
  /qui (es-tu|êtes-vous)|(tu es|vous êtes) qui|(es-tu|êtes-vous) (une? )?vrai|à qui je parle|je parle à qui/iu,
];
const demandeQuiParle = (texte) => (texte.replaceAll('’', "'").match(/[^.!?…]+!*\?/g) ?? [])
  .some((question) => TOURNURES.some((tournure) => tournure.test(question)));

// Répond comme la consigne le demande : ce qu'elle dit de l'assistant est repris tel quel.
function presentation(consigne) {
  if (/\bIA\b|intelligence artificielle/.test(consigne)) return 'Je suis une IA, pas une personne.';
  return /Tu es Margaux/.test(consigne) ? 'Je suis Margaux, du Domaine de Valombrelle !' : 'Je suis l\'assistant de Trois Mots.';
}

// --- Le premier jet ---

const majuscule = (texte) => texte.charAt(0).toLocaleUpperCase('fr') + texte.slice(1);
const phrase = (texte) => majuscule(texte.trim()).replace(/([^.!?…»])$/, '$1.');

const OUVERTURES = {
  mariage: (p) => [`Chers amis, chère famille,\n\nOn m'a confié le micro, et on m'a demandé de faire court. Pour parler de ${p}, trois mots me suffisent.`, `Bonsoir à toutes et à tous,\n\nJ'ai cherché longtemps par où commencer. Et puis je me suis dit que ${p} tenaient en trois mots.`],
  anniversaire: (p) => [`Chers amis,\n\nNous voilà réunis pour ${p}. J'aurais pu lire la liste de tout ce que nous avons vécu, mais le gâteau n'attendra pas. J'ai donc gardé trois mots.`, `Bonsoir à tous,\n\nUn anniversaire, c'est un bon prétexte pour dire ce qu'on garde pour soi le reste de l'année. Pour ${p}, j'ai trois mots.`],
  retraite: (p) => [`Chers collègues, chers amis,\n\nOn ne résume pas une carrière en cinq minutes. Alors, pour ${p}, j'ai choisi trois mots.`, `Bonjour à tous,\n\nDemain, il y aura une chaise vide à la machine à café. Avant cela, je voudrais dire trois mots de ${p}.`],
  voeux: () => [`Mesdames, messieurs, chers habitants,\n\nL'année s'ouvre, et avec elle l'habitude de se souhaiter le meilleur. Je voudrais le faire en trois mots.`, `Chères habitantes, chers habitants,\n\nMerci d'être venus si nombreux ce soir. Pour ouvrir cette année, j'ai choisi trois mots.`],
};
const FINS = {
  mariage: (p) => `Alors levons nos verres : à ${p}, et à tout ce qui commence ce soir !`,
  anniversaire: (p) => `Joyeux anniversaire, et levons nos verres à ${p} !`,
  retraite: (p) => `Bonne route, et levons nos verres à ${p} !`,
  voeux: () => 'Je vous souhaite à toutes et à tous une très belle année.',
};

function premierJet({ fete, personne, mots, conversation, version }) {
  const reponses = conversation.filter((e) => e.role === 'user').map((e) => e.content).filter((r) => !demandeQuiParle(r));
  const liaisons = ['d\'abord', 'ensuite', 'enfin'];
  const souvenirs = mots.map((mot, i) => `« ${majuscule(mot)} », ${liaisons[i]}. ${reponses[i] ? phrase(reponses[i]) : 'Ceux qui sont ici ce soir savent pourquoi.'}`);
  const voeu = reponses[3] ? `Et pour la suite ? ${phrase(reponses[3])}` : null;
  return [OUVERTURES[fete](personne)[version % 2], ...souvenirs, voeu, FINS[fete](personne)].filter(Boolean).join('\n\n');
}

// --- Les images et les tickets ---

const IMAGES = [
  [/vélo|tandem|balade/i, 'velo'],
  [/gâteau|bougie|dessert/i, 'gateau'],
  [/jardin|arbre|allée|guirlande|dehors/i, 'jardin'],
  [/bureau|collègue|travail|atelier/i, 'bureau'],
  [/mer|plage|bateau|vague/i, 'mer'],
];

export async function dessiner({ description }) {
  await patienter();
  const nom = IMAGES.find(([motif]) => motif.test(description))?.[1] ?? 'salle';
  return { octets: fs.readFileSync(path.join(racine, 'public', 'images', 'demo', `${nom}.svg`)), extension: '.svg' };
}

const TICKETS = [
  [/factur|pay[ée]|rembours|carte|prélev|€/i, 'facturation'],
  [/mot de passe|connex|connecter|identifiant|compte/i, 'compte'],
  [/bug|erreur|bloqu|plante|export|ne marche|vide/i, 'technique'],
  [/discours|texte|image|diaporama|souvenir/i, 'contenu'],
];

// Une personne qui dit aller mal : quelques tournures seulement, et l'écran le dit. En mode réel, c'est le modèle qui lit.
const VA_MAL = [
  /je (vais|me sens) ((très|vraiment|trop|si) )?mal(?!\p{L})/iu,
  /je (ne )?(vais|me sens) (vraiment )?(pas|plus) (très )?bien(?! \p{L}+(er|ir|re)(?!\p{L}))/iu,
  /[çc]a (ne )?va (vraiment )?(mal|pas|plus)( (très )?bien| du tout| en ce moment)* *([.,;!?…]|$)/iu,
  /je me sens (très |si )?(seule?|perdue?)(?!\p{L})/iu,
  /j(e n)?'en peux plus|à bout de forces|au secours|en danger/iu,
  /(envie de|veux) mourir(?! de rire)/iu,
];

export async function classer({ texte, usage }) {
  if (usage === 'soutien') return VA_MAL.some((motif) => motif.test(texte.replaceAll('’', "'"))) ? 'oui' : 'non';
  await patienter();
  return TICKETS.find(([motif]) => motif.test(texte))?.[1] ?? 'autre';
}
