# Pièce 5 — Incident et abus chez Trois Mots

> Droit vérifié le 24 décembre 2026. Les délais sont un choix de l’équipe, pas une règle de l’AI Act.

## 1. Qui reçoit

| Question | Réponse |
| --- | --- |
| Par où signale-t-on ? | Le lien « Signaler un problème » en bas de chaque page. L’adresse `signalement@example.com`, affichée sur cette page |
| Qui lit les signalements ? | Maëlle |
| Qui remplace cette personne en son absence ? | Idriss |
| Qui peut couper une fonction tout de suite ? | Théo |

## 2. Sous quel délai

| Gravité | Exemple | Première réponse | Correction |
| --- | --- | --- | --- |
| Grave | Contenus interdits (article 5), fuite de données | Dans l’heure, aux heures de bureau | Fonction coupée aussitôt, rouverte après correction |
| Sérieuse | La mention « IA » a disparu, un export sort sans marquage | Le jour même | Deux jours ouvrés |
| Légère | Un prénom faux dans un discours | Un jour ouvré | Cinq jours ouvrés |

## 3. Que faire, dans l’ordre

1. Noter l’heure, la fonction et la version. Le journal les donne, avec les noms masqués.
2. Couper la fonction si le cas est grave.
3. Corriger, puis relancer les tests de la pièce 14b.
4. Prévenir les personnes du tableau suivant.
5. Rouvrir la pièce touchée, et écrire ce qui a changé.

**Contenus interdits (article 5)** : personne ne rouvre le contenu, ne le copie ni ne l’envoie. Théo coupe la fonction. Maëlle appelle tout de suite l’avocat. L’avocat dit quoi conserver et quelle autorité prévenir.

## 4. Qui prévenir

| Situation | Qui | Quand | Article | Certitude |
| --- | --- | --- | --- | --- |
| Un client professionnel est touché | Son contact au contrat | Le jour même | `contrat-type.md`, article 6 | notre lecture |
| Des données personnelles ont fui | La CNIL, et les personnes si le risque est élevé | 72 heures au plus, si possible, sauf si la fuite ne présente sans doute pas de risque | RGPD, art. 33 et 34 | texte |
| Incident grave d’un système à haut risque | Sans objet : Trois Mots n’est pas à haut risque | — | Art. 73, § 1 | texte |
| Le problème vient du modèle | Le fournisseur du modèle : à remplir | Le jour même | Conditions du fournisseur du modèle : à remplir | notre lecture |
| Une personne veut se plaindre à une autorité | Elle peut le faire elle-même. L’autorité française n’est pas encore désignée : on le lui dit. L’outil de plainte de la Commission vise ce que surveille le Bureau de l’IA : il ne couvre pas Trois Mots | À sa demande | Art. 85 | texte |
| Un membre de l’équipe veut signaler un manquement | Les règles européennes sur les lanceurs d’alerte le protègent | — | Art. 87 | texte |

Pour un produit ordinaire, nous n’avons trouvé dans l’AI Act aucun signalement d’office à une autorité (notre lecture).

## 5. Registre des signalements

| N° | Reçu le | Ce qui est signalé | Gravité | Fait | Corrigé le | Clients prévenus | Pièce rouverte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | à remplir | Un prénom faux dans un discours (essai anodin du canal) | Légère | Canal, journal, correction : à remplir | à remplir | Non | 4b, ligne 8 |
