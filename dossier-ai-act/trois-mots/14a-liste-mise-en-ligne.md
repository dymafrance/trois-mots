# Pièce 14a — Liste de mise en ligne de Trois Mots

> Version 2.0.0. Droit vérifié le 24 décembre 2026.
> Un « non » ou un « à remplir » bloque ce qu’il concerne. Une fonction qu’il ne concerne pas peut sortir.
>
> Ce dossier rempli décrit l’application finie, branche `finale`. Les tests qu’il cite s’y trouvent.

## 1. La version

| À remplir | Réponse |
| --- | --- |
| Version | 2.0.0 |
| Ce qui change | Messages aux invités par SMS, discours en cartes |
| Tickets « Revue AI Act » fermés | Huit réponses écrites en pièce 3. Dates : à remplir |
| Responsable de la décision | Maëlle |
| Date | 24 décembre 2026 |

## 2. La liste

| N° | Point | Pièce | Oui, non, sans objet | Preuve |
| --- | --- | --- | --- | --- |
| 1 | Chaque fonction et chaque outil a sa ligne | 1 | Fonctions : oui. Autres outils de l’équipe : à remplir | Pièce 1 |
| 2 | Chaque fonction d’IA a sa fiche à jour | 2 | Oui, sauf la messagerie et le téléphone | Pièce 2. Fiche à écrire : Capucine, au plus tard le 8 janvier 2027 |
| 3 | Les textes de vente disent la même chose que la destination | 3 | à remplir | Deux phrases retirées ; relecture du site : à remplir |
| 4 | Chaque « oui » ou doute sur un interdit a reçu un avis écrit | 4a | à remplir | Contenus interdits (article 5) : l’avis d’un juriste est à demander (pièces 4a et 4b) |
| 5 | Les garde-fous sont actifs et leurs preuves sont datées | 4b | Création d’images : non, donc coupée pour les clients. Autres fonctions : à remplir | Garde-fous allumés et appelés : test réussi le 24 décembre 2026. Essai encadré : à remplir. Coupure : `tests/coupure.test.js` |
| 6 | Le canal de signalement marche | 5 | à remplir | Test réussi le 23 décembre 2026 (`tests/suivi.test.js`, un prénom faux). Essai par le lien de la page : à remplir. Maëlle, au plus tard le 8 janvier 2027 |
| 7 | Chaque canal porte la mention « IA », capture à l’appui | 6 | à remplir | Captures : à remplir |
| 8 | Chaque fichier exporté est marqué, test à l’appui | 7 | Oui : PDF, cartes, image et montage, en une seule couche | Test réussi le 24 décembre 2026 (`tests/marquage.test.js`) |
| 8 bis | Chaque texte qui part sans fichier est marqué : copie, e-mail, message | 7 | Non : texte copié, e-mails, SMS et widget, pas encore | Écart : pièce 7, partie 5. L’écrire ne remplace pas la marque |
| 9 | Chaque écart de détection est écrit | 7 | Oui, à compléter après le constat avec une clé | Pièce 7, partie 5 |
| 10 | Chaque client professionnel a sa notice | 8b | à remplir | Notice prête ; remise : à remplir. Idriss, au plus tard le 8 janvier 2027 |
| 11 | Le contrat et l’interface excluent les mêmes usages | 3, 8a | Oui | Pièce 3, partie 2. Export de classement : fonction absente de cette version |
| 12 | La fiche modèle correspond au modèle en ligne | 9a | à remplir | Pièce 9a : à remplir |
| 13 | Les autres textes sont vus | 10 | Oui, à relire à la source | Pièce 10 |
| 14 | L’équipe a suivi son plan de maîtrise | 11a | à remplir | Dates : à remplir. Maëlle, au plus tard le 15 janvier 2027 |
| 15 | Les tests automatiques sont verts | 14b | Oui | `npm test` : 88 tests réussis sur 88 (branche `finale`), le 24 décembre 2026, sous Linux et sous Windows. À relancer après chaque changement du code |
| 16 | La veille du mois est faite | 14c | à remplir | à remplir. Maëlle, au plus tard le 31 décembre 2026 |
| 17 | Aucun « oui » ni doute sur le haut risque | 2, partie 4 | Oui : usages exclus. Prototype Recrutement absent de cette version | Pièces 2 et 3 |

Les points 6, 10, 14 et 16 valent pour tout le produit, pas pour les cartes. Ils se règlent avant la prochaine nouveauté.

## 3. Les trous trouvés

| Trou | Gravité | Correction | Vérifié par | Date |
| --- | --- | --- | --- | --- |
| Le SMS à un invité partait sans dire « IA » | Bloquant | L’application ajoute la mention elle-même | `tests/mention.test.js`. Capucine : à remplir | 23 décembre 2026 |
| Les cartes sortaient sans manifeste | Bloquant | Le manifeste est écrit à l’export, et le test le vérifie | `tests/marquage.test.js`, le 23 décembre 2026. Théo, le jour de la sortie | 24 décembre 2026 |

## 4. La décision

**On sort les cartes. Les SMS attendent la marque du texte.**

Les cartes n’ajoutent aucun contenu : elles mettent en page un texte déjà en ligne. Ce qui manque pour ce texte reste à faire : Maëlle demande l’avis du juriste et fait préparer l’essai encadré, au plus tard le 29 janvier 2027.

Le texte copié et les e-mails de l’assistant, déjà en ligne, n’ont pas cette marque non plus. Tant qu’elle manque, on ne peut pas dire qu’on est en règle.

- **Théo commence par cette marque, avant la prochaine nouveauté** : au plus tard le 15 janvier 2027.
- **En attendant** : on propose le PDF à la place de la copie.
- **Si la date passe** : on coupe la copie et ces e-mails.
- **La petite fenêtre chez les clients (widget)** : pas de marque non plus, même date. Si la date passe, on la ferme aussi, ou on décide avec le client, et on l’écrit ici.

La création d’images reste coupée jusqu’à l’essai encadré.

Signé par : Maëlle, le 24 décembre 2026
