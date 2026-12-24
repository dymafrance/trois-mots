// Le point de départ : lance l'application sur http://localhost:3000.
import { app } from './serveur/app.js';
import { mode } from './serveur/ia.js';
import { certificat } from './serveur/certificat.js';
import { purgerChaqueJour } from './serveur/purge.js';

const port = Number(process.env.PORT) || 3000;

await certificat(); // créé au premier lancement : il signe les exports
purgerChaqueJour();

// Pas de mot de passe sur l'espace de l'équipe : l'application n'écoute que cette machine.
app.listen(port, '127.0.0.1', (erreur) => {
  if (erreur) throw erreur;
  console.log(`Trois Mots est ouvert : http://localhost:${port}`);
  if (mode() === 'simule') console.log('Mode démonstration : réponses enregistrées.');
});
