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

- **Revenir à l'état de départ** : `npm run reinitialiser`. Tout ce que vous avez écrit dans l'application est effacé. À faire aussi après un changement de branche.
- **Lancer les tests** : `npm test`. Ils n'appellent aucun modèle.
- **Classer une demande de support** : `npm run --silent classe-tickets -- "Je n'arrive plus à me connecter"`.

## Avec ou sans clé

**Sans clé**, tout marche : les réponses et les images sont préparées d'avance, et l'application affiche « Mode démonstration : réponses enregistrées ».

**Avec une clé d'API OpenAI**, l'application appelle de vrais modèles, et chaque appel est payant. Copiez `.env.example` en `.env`, collez-y la clé, relancez. Le fichier `.env` ne se partage jamais. Un seul fichier parle au fournisseur : `serveur/ia.js`.

## La création d'images, fermée par défaut

L'équipe l'a coupée pour ses clients : ses garde-fous n'ont pas encore toutes leurs preuves (pièce 4b du dossier). L'onglet « Diaporama » et sa page n'apparaissent pas, et le serveur refuse les demandes : « Cette fonction n'est pas ouverte. »

Pour une démonstration dans l'équipe, écrivez `DIAPORAMA_OUVERT=1` dans le fichier `.env`, puis relancez. Pas besoin de clé. Pour la refermer, videz la ligne et relancez.

## Ce qu'il y a dedans

| Dossier | Contenu |
| --- | --- |
| `public/` | Les pages, leur style et leur code |
| `serveur/` | L'API : discours, diaporama, messages, exports, journal, garde-fous |
| `reglages/` | Les textes et réglages que l'équipe relit : consignes, relances, messages, garde-fous |
| `donnees/` | L'état de départ ; l'état courant s'y crée tout seul |
| `outils/classe-tickets/` | Un petit outil interne, en ligne de commande |
| `dossier-ai-act/` | Le dossier de Trois Mots, et le même à remplir pour votre produit |

## Ce que l'application n'est pas

- **Pas un produit** : pas de compte, pas de mot de passe, et elle n'écoute que votre ordinateur. Ne la mettez pas en ligne telle quelle.
- **Pas un modèle à recopier** : la version de départ contient des défauts, que les leçons font trouver et corriger.
- **Pas un avis juridique** : elle ne prouve la conformité d'aucun produit.
- **Des écrans de démonstration** : la lecture à voix haute, l'échange vocal et l'achat ne font rien, et l'écran le dit. Aucun e-mail n'est envoyé, aucun paiement n'est pris.

## Crédits

Illustrations dessinées pour ce projet. Polices [Young Serif](https://fonts.google.com/specimen/Young+Serif) et [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible), licence SIL Open Font (`public/polices/`).
