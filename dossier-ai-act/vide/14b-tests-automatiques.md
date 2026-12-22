# Pièce 14b — Tests automatiques

> **À quoi ça sert** : garder la mention et le marquage à chaque version.
> **Le principe** : un test rouge bloque la sortie, à condition de rendre ce contrôle obligatoire dans les réglages de votre dépôt.
> Cette fiche décrit les tests. Le code est dans votre dépôt.

## 1. Les tests

| Test | Ce qu’il vérifie | Devient rouge si | Fichier | Article | Certitude |
| --- | --- | --- | --- | --- | --- |
| Mention à la première interaction | La première réponse de chaque canal contient la mention « IA » | La mention manque ou arrive trop tard | | Art. 50, § 1 et 5 | |
| Marquage à l’export | Chaque fichier exporté porte son marquage | Un export sort sans marquage | | Art. 50, § 2 | |
| Réglages des garde-fous | Aucun garde-fou n’est coupé dans la configuration, et chaque contrôle est bien appelé | Un réglage a changé sans revue, ou un contrôle n’est plus appelé | | Art. 5, § 1 bis | |

## 2. Ce qu’un test ne prouve pas

- Le troisième test voit qu’un garde-fou est **allumé** et **appelé**. Il ne dit pas s’il est **efficace**.
- L’efficacité contre les contenus interdits (article 5) relève de la pièce 4b et d’un essai encadré par un juriste et des spécialistes. N’écrivez aucun test automatique qui produit ou demande ces contenus.
- Un test ne remplace pas une capture datée (pièce 6) ni un essai au lecteur d’écran.

## 3. Les lancer

| Question | Réponse |
| --- | --- |
| Commande pour lancer les tests | |
| Où ils tournent tout seuls | |
| Qui reçoit l’alerte | |
| Qui peut débloquer une sortie, et comment on le note | |

## 4. Les résultats

| Version | Mention | Marquage | Réglages | Date | Lien |
| --- | --- | --- | --- | --- | --- |
| | | | | | |
