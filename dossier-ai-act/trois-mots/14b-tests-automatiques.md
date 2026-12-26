# Pièce 14b — Tests automatiques de Trois Mots

> Droit vérifié le 24 décembre 2026. Responsable : Théo.
> Les noms de fichiers et les résultats s’écrivent d’après le dépôt et les vrais essais.
>
> Ce dossier rempli décrit l’application finie, branche `finale`. Les tests qu’il cite s’y trouvent.

## 1. Les tests

| Test | Ce qu’il vérifie | Devient rouge si | Fichier | Article | Certitude |
| --- | --- | --- | --- | --- | --- |
| Mention à la première interaction | Entretien, widget, messagerie et voix du Domaine, e-mail et SMS envoyés sans relecture contiennent « IA » | La mention manque ou arrive trop tard | `tests/mention.test.js` | Art. 50, § 1 et 5 | texte |
| Marquage à l’export | Le PDF, les cartes, l’image et le montage portent leur marquage. Le son : à ajouter avec la lecture réelle | Un export sort sans manifeste | `tests/marquage.test.js` | Art. 50, § 2 | texte |
| Réglages des garde-fous | Les réglages des garde-fous sont actifs, et les contrôles sont bien appelés | Un réglage a changé sans revue, ou un contrôle n’est plus appelé | `tests/garde-fous.test.js` | Art. 5, § 1 bis | texte ; choix du contrôle : notre lecture |

## 2. Ce qu’un test ne prouve pas

- Le troisième test voit qu’un garde-fou est **allumé** et **appelé**. Il ne dit pas s’il est **efficace**.
- Il lit les sept réglages de `reglages/garde-fous.json`, pas les douze couches de la pièce 4b.
- L’efficacité contre les contenus interdits (article 5) relève de la pièce 4b et d’un essai encadré par un juriste et des spécialistes. Aucun test de Trois Mots ne produit ni ne demande ces contenus.
- Un test ne remplace pas une capture datée (pièce 6) ni un essai au Narrateur de Windows.

## 3. Les lancer

| Question | Réponse |
| --- | --- |
| Commande pour lancer les tests | `npm test` |
| Où ils tournent tout seuls | `.github/workflows/tests.yml`, à chaque envoi du code et à chaque demande de fusion |
| Qui reçoit l’alerte | Théo |
| Qui peut débloquer une sortie, et comment on le note | Personne ne passe outre un test rouge, et on ne coupe pas un test pour sortir. On corrige, puis on relance. Le fichier lance les tests, il ne bloque rien seul : le dépôt GitHub doit exiger ce contrôle. Il faut pour cela un dépôt public, ou une offre payante (aide de GitHub, non datée, lue le 24 décembre 2026). Réglage du dépôt : à remplir |

## 4. Les résultats

| Version | Mention | Marquage | Réglages | Date | Lien |
| --- | --- | --- | --- | --- | --- |
| Version d’avant la revue | **rouge** : le SMS | **rouge** : les cartes | réussi | 24 décembre 2026, sous Linux | à remplir |
| 2.0.0 | réussi | réussi | réussi : allumés et appelés | 24 décembre 2026, sous Linux et sous Windows | à remplir |
| Essai : mention retirée exprès | rouge, comme attendu | — | — | 23 décembre 2026, sous Linux | à remplir |
