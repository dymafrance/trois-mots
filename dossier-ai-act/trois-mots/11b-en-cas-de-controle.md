# Pièce 11b — En cas de contrôle chez Trois Mots

> Droit vérifié le 24 décembre 2026. À cette date, la loi française qui désigne les autorités n’est pas adoptée. Nous n’avons trouvé aucune amende prononcée au titre de l’AI Act.
>
> Ce dossier rempli décrit l’application finie, branche `finale`. Les tests qu’il cite s’y trouvent.

## 1. La première heure

1. Noter la date de réception et le délai de réponse.
2. Vérifier que le courrier est authentique, par un contact officiel trouvé ailleurs.
3. Prévenir Maëlle, puis l’avocat (pièce 11c).
4. Ne rien supprimer, ne rien réécrire.
5. Répondre à ce qui est demandé. Dire ce que l’on ne sait pas.
6. Relire la réponse avec le journal en face, jour par jour. Une phrase vraie aujourd’hui peut être incomplète pour ces jours-là.

| Qui fait quoi | Nom |
| --- | --- |
| Reçoit et répond | Maëlle |
| Sort le dossier | Idriss |
| Sort les journaux | Théo |
| Relit la réponse | L’avocat : à remplir |

## 2. Ce qu’on sort

| Pièce | Où elle est | Prête ? |
| --- | --- | --- |
| Registre (1) et fiches (2) | `dossier-ai-act/trois-mots/` | Oui |
| Destination et tickets (3) | `dossier-ai-act/trois-mots/` | Oui |
| Garde-fous et preuves (4b) | `dossier-ai-act/trois-mots/` | Registre : oui. Preuves : à remplir |
| Captures datées (6) | à remplir | à remplir |
| Tests de marquage (7) | `tests/marquage.test.js` | Tests automatiques : oui, réussis le 23 décembre 2026, avec notre propre outil. Texte copié : pas encore de preuve. Tests avec d’autres outils : à remplir |
| Journaux de la période, noms masqués | Écran « Journal », filtré par dates, puis « Exporter en CSV » | Oui. Essai du 24 décembre 2026 : du 18 au 20 décembre, douze lignes |
| Plan de maîtrise (11a) | `dossier-ai-act/trois-mots/` | Plan : oui. Dates : à remplir |

## 3. Ce que l’autorité peut demander, et imposer

| Situation | Ce qu’elle peut faire | Pour Trois Mots | Article | Certitude |
| --- | --- | --- | --- | --- |
| Tout produit d’IA | Demander des documents, des données et des informations, sous toute forme. Venir sans prévenir. Acheter le produit sans se présenter. Chaque État confie ces pouvoirs à ses autorités | C’est notre cas. En France, la loi qui les désigne n’est pas votée | Art. 74, § 1 ; règlement (UE) 2019/1020, art. 14, § 4, a), d) et j) | texte |
| Produit ordinaire qui ne respecte pas une règle | Faire corriger, dans le délai qu’elle fixe | Possible, par exemple si un export sort sans marquage | Art. 74, § 1 ; règlement (UE) 2019/1020, art. 16 | texte ; exemple : notre lecture |
| Haut risque | Demander la documentation et les jeux de données. Le code source, sur demande motivée et sous conditions | Pas notre cas | Art. 74, § 12 et 13 | texte |
| Produit qui présente un risque et ne respecte pas le règlement | Demander de corriger, de retirer ou de rappeler, dans un délai qu’elle fixe, de 15 jours ouvrables au plus | Peu probable pour un discours de fête | Art. 79, § 2 | texte ; exemple : notre lecture |
| Rien n’est corrigé | Restreindre, interdire ou retirer elle-même | Possible | Art. 79, § 5 | texte |

**Nos droits.** Avant une décision, nous avons au moins dix jours ouvrables pour nous expliquer, sauf urgence. La décision dit pourquoi elle est prise, et comment la contester (règlement (UE) 2019/1020, art. 18 — texte).

## 4. Ce qu’on risque

| Manquement | Plafond du règlement | Pour Trois Mots | Article | Certitude |
| --- | --- | --- | --- | --- |
| Pratique interdite | 35 M€ ou 7 % | Le plus faible des deux | Art. 99, § 3 et 6 | texte |
| Obligations listées au § 4, dont la transparence (art. 50) | 15 M€ ou 3 % | Le plus faible des deux | Art. 99, § 4 et 6 | texte |
| Information inexacte, incomplète ou trompeuse | 7,5 M€ ou 1 % | Le plus faible des deux | Art. 99, § 5 et 6 | texte |
| Maîtrise de l’IA (art. 4) | Hors de la liste du § 4 : sanctions fixées par chaque État | Loi française pas encore adoptée | Art. 99, § 1 | texte |

Une sanction peut aussi être un avertissement, ou une mesure sans argent (art. 99, § 1 — texte).
Les pourcentages portent sur le chiffre d’affaires annuel mondial total de l’exercice précédent.
Une petite entreprise à moyenne capitalisation a aussi le plus faible des deux, sauf pour une pratique interdite (art. 99, § 6 bis — texte).

| Notre calcul | Valeur |
| --- | --- |
| Chiffre d’affaires annuel | Exemple : 2 000 000 €. Vrai chiffre : à remplir |
| Plafond « pratique interdite » (7 %) | 140 000 € au plus avec cet exemple |
| Plafond « transparence » (3 %) | 60 000 € au plus avec cet exemple |
| Plafond « réponse inexacte » (1 %) | 20 000 € au plus avec cet exemple |

C’est un plafond, pas un tarif. L’autorité tient compte de la gravité, de la durée et de la coopération (art. 99, § 7 — texte).

## 5. Combien de temps garder les preuves

| Preuve | Durée choisie | Pourquoi | Certitude |
| --- | --- | --- | --- |
| Fiches, captures, tests | Tant que la version est en ligne, puis le temps d’une contestation : durée à fixer avec l’avocat | Nous n’avons trouvé aucune durée dans l’AI Act pour un produit ordinaire | notre lecture |
| Journal, noms masqués | Douze mois, puis il s’efface tout seul | Le RGPD demande une durée limitée, sans donner de chiffre | texte (RGPD, art. 5) ; douze mois : notre choix |

## 6. Les courriers reçus

Pour s’entraîner : `courrier-exemple.md`, une lettre inventée. La réponse à sa troisième question, avant l’ajout du test des images :

> « Un test automatique exporte un discours en PDF et y retrouve la marque. Pour les images et le texte copié, nous n’avons pas encore de preuve, et nous n’avons pas encore essayé avec un autre outil que le nôtre. Nous vous répondrons sur ces points le 5 janvier 2027. »

La réponse à sa quatrième question :

> « Oui. Du 18 au 20 décembre, la fonction était ouverte, et quatre images ont été créées, deux le 18 et deux le 20. Le journal joint les montre. Aujourd’hui, nos clients ne peuvent plus en créer : la fonction est coupée depuis le 21 décembre 2026. »

La lettre ne demande pas pourquoi la fonction est coupée : on en parle d’abord à l’avocat. Si l’autorité pose la question, on répond.

| Reçu le | Autorité | Demande | Répondu le | Par |
| --- | --- | --- | --- | --- |
| Aucun à ce jour | — | — | — | — |
