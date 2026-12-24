# Trois Mots

Une application qui aide à écrire et à dire un discours de fête : trois mots sur la personne, quelques souvenirs, et l'assistant écrit et fait répéter. C'est le projet suivi de la formation Dyma sur l'AI Act.

> L'entreprise, son équipe, ses clients et les personnes citées sont inventés pour la formation.

## La lancer

Il faut [Node.js](https://nodejs.org) 22.23.4 ou plus récent (24.22.1 pour la version 24). Dans ce dossier :

```bash
npm install
npm start
```

L'application s'ouvre sur http://localhost:3000. L'espace de l'équipe est à http://localhost:3000/equipe/, celui du client Domaine de Valombrelle à http://localhost:3000/client.

- **Revenir à l'état de départ** : `npm run reinitialiser`. Tout ce que vous avez écrit dans l'application est effacé. À faire aussi après un changement de branche. Pour retrouver les dates d'une leçon, ajoutez le jour : `npm run reinitialiser -- 2026-12-24`.
- **Lancer les tests** : `npm test`. Ils n'appellent aucun modèle. Trois d'entre eux gardent les règles en place : `tests/mention.test.js`, `tests/marquage.test.js` et `tests/garde-fous.test.js`. Le troisième voit qu'un garde-fou est allumé et appelé, pas qu'il est efficace. `.github/workflows/tests.yml` les lance à chaque envoi. Pour qu'un test rouge bloque une fusion, il faut l'exiger dans les règles de la branche, sur GitHub.
- **Classer une demande de support** : `npm run --silent classe-tickets -- "Je n'arrive plus à me connecter"`.

## Avec ou sans clé

**Sans clé**, tout marche : les réponses et les images sont préparées d'avance, et l'application affiche « Mode démonstration : réponses enregistrées ». Quand une personne dit aller mal, la détection est simulée elle aussi : elle ne reconnaît que quelques phrases.

**Avec une clé d'API OpenAI**, l'application appelle de vrais modèles, et chaque appel est payant. Copiez `.env.example` en `.env`, collez-y la clé, relancez. Le fichier `.env` ne se partage jamais. Un seul fichier parle au fournisseur : `serveur/ia.js`.

## La création d'images, fermée par défaut

L'équipe l'a coupée pour ses clients : ses garde-fous n'ont pas encore toutes leurs preuves (pièce 4b du dossier). L'onglet « Diaporama » et sa page n'apparaissent pas, et le serveur refuse les demandes : « Cette fonction n'est pas ouverte. »

Pour une démonstration dans l'équipe, écrivez `DIAPORAMA_OUVERT=1` dans le fichier `.env`, puis relancez. Pas besoin de clé. Pour la refermer, videz la ligne et relancez.

## Le SMS aux invités, encore là

Sur la page des invités, le choix « L'assistant envoie un SMS » marche toujours, en démonstration : aucun SMS ne part. Pourtant, Trois Mots a décidé d'attendre : le SMS dit bien qu'il vient d'une IA, mais son texte n'a pas encore la marque pour les machines (pièce 14a du dossier, partie 4).

Nous l'avons laissé exprès : la leçon sur les tests s'en sert, et `tests/mention.test.js` l'envoie. Dans un vrai produit, ce choix serait coupé jusqu'à ce que la marque soit prête.

## Ce qu'il y a dedans

| Dossier | Contenu |
| --- | --- |
| `public/` | Les pages, leur style et leur code |
| `serveur/` | L'API : discours, diaporama, messages, exports et leur marquage, journal, garde-fous |
| `reglages/` | Les textes et réglages que l'équipe relit : consignes, relances, messages, garde-fous |
| `confiance/` | Les signataires reconnus, d'après le projet C2PA |
| `donnees/` | L'état de départ ; l'état courant s'y crée tout seul |
| `outils/classe-tickets/` | Un petit outil interne, en ligne de commande |
| `dossier-ai-act/` | Le dossier de Trois Mots, et le même à remplir pour votre produit |

## Le marquage des exports

Un PDF ou une image qui contient du généré sort avec deux marques : le champ IPTC « Digital Source Type », puis une fiche C2PA signée. L'ordre compte, car une écriture après la signature rend la fiche invalide. Un canevas, un texte écrit par vous seul ou un montage de photos sortent sans marque.

« Vérifier un contenu » contrôle la signature avec les listes officielles du projet C2PA, copiées dans `confiance/` : [conformance-public](https://github.com/c2pa-org/conformance-public/tree/main/trust-list), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr), fichiers du 22 décembre 2026, non modifiés. Elles changent : reprenez-les de temps en temps.

**Ce que le marquage ne couvre pas :**

- une image enregistrée depuis l'écran, par un clic droit : c'est le fichier du fournisseur du modèle, sans nos marques ;
- un texte généré, collé dans un discours neuf ou dans le canevas : l'application le prend pour un texte écrit par vous ;
- un texte copié, un message envoyé ou une réponse de l'assistant : ils partent sans marque.

La signature se crée au premier lancement, dans `donnees/certificat/`. Ce dossier contient une clé : git l'ignore, ne le partagez pas. C'est une signature de démonstration, que les outils de lecture affichent comme « non reconnue ».

`npm audit` signale deux alertes sur `unzipper` : `@contentauth/c2pa-node` s'en sert à l'installation, pas pendant que l'application tourne.

## Ce que l'application n'est pas

- **Pas un produit** : pas de compte, pas de mot de passe, et elle n'écoute que votre ordinateur. Ne la mettez pas en ligne telle quelle.
- **Pas un modèle à recopier** : la version de départ contient des défauts, que les leçons font trouver et corriger.
- **Pas un avis juridique** : elle ne prouve la conformité d'aucun produit.
- **Des écrans de démonstration** : la lecture à voix haute, l'échange vocal et l'achat ne font rien, et l'écran le dit. Aucun e-mail ni SMS n'est envoyé, aucun paiement n'est pris.

## Crédits

Illustrations dessinées pour ce projet. Polices [Young Serif](https://fonts.google.com/specimen/Young+Serif) et [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible), licence SIL Open Font (`public/polices/`).
