# Pièce 7 — Marquage des contenus générés

> **À quoi ça sert** : prouver que ce qui sort du produit est marqué **et** peut être reconnu.
> **La règle** : un marquage lisible par une machine, et un moyen de détection pour les personnes exposées (art. 50, § 2), depuis le 2 août 2026. Le délai des produits plus anciens a fini le 2 décembre 2026 (art. 111, § 4).
> **Rien de généré n’est livré ?** Écrivez « sans objet » et la date.

**Trois mots à connaître**

- **Métadonnées signées** : une fiche attachée au fichier, qui dit d’où il vient. L’IPTC est un champ de description plus simple, **non signé**. C2PA est une norme ouverte pour cette fiche, appelée « manifeste ».
- **Filigrane** : un signal caché dans le contenu lui-même.
- **Étiquette** : une mention que l’œil ou l’oreille perçoit. Elle ne remplace pas le marquage.

## 1. Les sorties

| Sortie | Ce que l’utilisateur reçoit vraiment | Généré ? | À marquer ? | Marqué par qui | Moyen | Article | Certitude |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | Art. 50, § 2 | |

**Colonne « Moyen », pour un texte affiché à l’écran.** Un texte affiché ou copié ne porte pas de fiche. Regardez donc ce que fait le fournisseur du modèle, puis écrivez :

| Le fournisseur du modèle… | Écrivez |
| --- | --- |
| marque le texte | « Filigrane du fournisseur du modèle, réglage [nom], constaté le [date] » |
| ne marque pas le texte | « Aucun marquage. Écart écrit en partie 5 », puis ce que vous ferez |
| n’est pas encore vérifié | « Pas encore vérifié chez le fournisseur du modèle. À constater avec une clé. Écart écrit en partie 5 » |

Exemple rempli, chez Trois Mots : les réponses du widget portent la troisième phrase (`../trois-mots/07-marquage.md`).

**Hors marquage, selon la Commission** : correction, mise en forme, traduction (LD50 pt 90 et 92) ; code et ses commentaires, mots isolés, légendes, échanges entre machines (LD50 pt 68) ; sortie strictement technique pour un cercle professionnel fermé, sans diffusion (LD50 pt 87, trois conditions à la fois).

**À marquer** : un résumé, une réécriture qui change le style, une image composée (LD50 pt 92).

## 2. Les réglages chez le fournisseur du modèle

Relisez la page officielle le jour même. Un réglage peut être coupé par défaut.

| Modèle et version | Type de sortie | Réglage | Actif ? | Page lue, et date | Détecteur ouvert à tous ? |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

**Pièges à vérifier** : le modèle de secours reprend-il le réglage ? Et la sortie en données structurées ? Et un texte très court ?

## 3. Les tests sur la sortie finale

Testez ce que l’utilisateur reçoit, pas ce que le modèle rend.

| Test | Fichier d’essai | Outil et version | Attendu | Résultat | Date | Responsable |
| --- | --- | --- | --- | --- | --- | --- |
| Texte copié | | | | | | |
| Document exporté | | | | | | |
| Image recompressée | | | | | | |
| Son après montage | | | | | | |

## 4. Ce qui se perd

| Action | Métadonnées | Filigrane | Étiquette visible |
| --- | --- | --- | --- |
| Capture d’écran | | | |
| Export dans un autre format | | | |
| Réécriture du texte | | | |

## 5. Les écarts de détection

Un écart s’écrit. Il ne se cache pas.

| Sortie | Ce qui manque | Ce qu’on fait en attendant | Quand on revient dessus | Certitude |
| --- | --- | --- | --- | --- |
| | | | | |

## 6. La preuve dans la durée

| Question | Réponse |
| --- | --- |
| Que note le journal à chaque export ? | |
| Quel test automatique bloque un export sans marquage ? (pièce 14b) | |
| Que répond-on à un client qui veut retirer le marquage ? | |
