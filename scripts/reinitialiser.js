// Remet l'application dans son état de départ : discours, invités, messages, journal, textes modifiés, images.
// Avec un jour, tout se cale dessus : npm run reinitialiser -- 2026-12-24
import { reinitialiser } from '../serveur/donnees.js';

const [jour] = process.argv.slice(2);
reinitialiser(jour);
console.log(`Trois Mots est revenu à son état de départ${jour ? `, comme si on était le ${jour}` : ''}.`);
