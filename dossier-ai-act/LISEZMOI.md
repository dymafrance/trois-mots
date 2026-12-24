# Le dossier AI Act

Ce dossier aide une équipe produit à répondre à une question simple : **qu’a-t-on le droit de faire, et à quelles conditions ?**
Il contient deux copies des mêmes pièces.

- [`vide/`](vide/) : les pièces à remplir pour **votre** produit.
- [`trois-mots/`](trois-mots/) : les mêmes pièces, remplies pour Trois Mots, une application fictive qui aide à écrire et à dire un discours de fête. Ce dossier rempli décrit l’application finie, branche `finale`. Les tests qu’il cite s’y trouvent. Une différence voulue : le dossier dit que les SMS attendent, et l’application propose encore « L’assistant envoie un SMS », car la leçon sur les tests s’en sert.

Le droit a été vérifié le **23 décembre 2026**. Après cette date, relisez les articles avant de vous en servir.

## Par où commencer

1. Copiez dans votre dépôt le dossier `vide/`, ce fichier `LISEZMOI.md` et [`contrat-type.md`](../contrat-type.md).
2. Ouvrez la pièce 1. Écrivez une ligne par fonction de votre produit, puis une ligne par outil d’IA de l’équipe.
3. Passez les dix questions de la pièce 3. Chaque « oui » vous envoie à une autre pièce.
4. Remplissez la pièce 2 pour chaque fonction qui utilise l’IA.
5. En cas de doute, regardez la même pièce chez Trois Mots.

## Le dossier minimal

Pour un produit simple, commencez par quatre pièces. Elles suffisent quand les questions 3 à 9 de la pièce 3 donnent « non » :

- la pièce 1, le registre ;
- la pièce 2, la fiche de qualification ;
- la pièce 3, la destination et la revue ;
- la pièce 11a, le plan de maîtrise de l’IA.

Pour répondre « non » à la question 3, lisez la pièce 4a. Vous ne la remplissez qu’en cas de doute ou de « oui ».

Le dossier reste simple si seules les questions 4 et 5 donnent « oui ». Ajoutez alors :

- la pièce 6, si le produit parle à des personnes ;
- la pièce 7, s’il livre un contenu généré ;
- la pièce 9a, si vous utilisez le modèle d’un autre.

Avant une mise en ligne, prenez aussi la liste 14a et le registre de veille 14c.
Un assistant de support arrive ainsi à neuf pièces : 1, 2, 3, 6, 7, 9a, 11a, 14a et 14c.
Les autres pièces répondent à un « oui » de la grille.

## Les pièces

| N° | Fichier | À quoi il sert | Quand le remplir |
| --- | --- | --- | --- |
| 1 | `01-registre-systemes-et-usages.csv` | La liste des fonctions et des outils | Toujours |
| 2 | `02-fiche-qualification.md` | Les quatre questions, fonction par fonction | Toujours |
| 3 | `03-destination-et-revue.md` | À quoi sert le produit, la grille des dix questions, le ticket | Toujours |
| 4 | `04a-revue-des-interdits.csv` | Les dix interdits, un par ligne | À lire toujours. À remplir en cas de doute ou de « oui » à la question 3 |
| 4 | `04b-registre-des-garde-fous.csv` | Chaque mesure, sa version, sa preuve | Le produit crée des images, des sons ou des vidéos |
| 5 | `05-incident-et-abus.md` | Qui reçoit, qui corrige, qui prévenir | Recommandé dès que des clients utilisent le produit |
| 6 | `06-transparence-par-canal.md` | La phrase « je suis une IA », canal par canal | Le produit parle à des personnes |
| 7 | `07-marquage.md` | Les sorties, les réglages, les tests, les écarts | Le produit livre un contenu généré |
| 8 | `08a-roles-et-cas-clients.md` | Qui est qui, un cas par ligne | Vous avez des clients professionnels |
| 8 | `08b-etiquetage-et-notice.md` | Ce que le client doit étiqueter, et la notice à lui donner | Vos clients publient ou diffusent vos sorties |
| 9 | `09a-fiche-modele.md` | Le modèle, sa documentation, ses conditions | Vous utilisez le modèle d’un autre |
| 9 | `09b-calcul-affinage.csv` | Une estimation du calcul | Seulement si vous affinez un modèle |
| 10 | `10-carte-des-textes.csv` | Les autres lois, fonction par fonction | Recommandé |
| 11 | `11a-plan-de-maitrise.csv` | Qui doit savoir quoi | Toujours |
| 11 | `11b-en-cas-de-controle.md` | Une autorité écrit : que faire | Recommandé |
| 11 | [`courrier-exemple.md`](courrier-exemple.md) | Une lettre inventée, pour s’entraîner à répondre avec la pièce 11b | Une fois, avec l’équipe |
| 11 | `11c-saisine-avocat.md` | Quand consulter, et quoi envoyer | Un cas de la liste se présente |
| 12 | `12-haut-risque-a-venir.md` | La place du haut risque en détail | Rien à remplir pour l’instant |
| 13 | `13-fiches-corrigees.md` | S’entraîner sur d’autres produits | Pour apprendre |
| 14 | `14a-liste-mise-en-ligne.md` | La vérification avant de sortir | Avant chaque version |
| 14 | `14b-tests-automatiques.md` | Ce que chaque test prouve, et ne prouve pas | Avec un développeur |
| 14 | `14c-registre-de-veille.csv` | Ce qui change, quand, et qui le suit | Toujours, une fois par mois |

Le contrat type est à côté du dossier : [`contrat-type.md`](../contrat-type.md).

## Les quatre degrés de certitude

Chaque réponse porte son degré. Il dit si vous pouvez vous y fier.

| Degré | Ce que ça veut dire |
| --- | --- |
| **texte** | C’est écrit dans le règlement. |
| **lignes directrices** | C’est la lecture de la Commission européenne. Elle ne lie pas un juge. |
| **projet** | C’est un texte pas encore adopté. Il peut changer. |
| **notre lecture** | C’est notre interprétation. Elle peut être contestée. |

Deux mentions complètent ces degrés.
« Engagement volontaire » : c’est écrit dans un code que chacun choisit de signer ou non. Ce n’est pas la loi.
« (non relu) » signale une autre loi que nous n’avons pas ouverte pour ce dossier. Lisez-la avant de vous en servir.

## Les abréviations

- **Art.** : un article du règlement (UE) 2024/1689, dit « AI Act », dans sa version consolidée du 27 juillet 2026. « § » veut dire « paragraphe », « al. » veut dire « alinéa ».
- **LD50** : les lignes directrices de la Commission sur l’article 50, document C/2026/6005. « pt » veut dire « point ».
- **LD GPAI** : les lignes directrices de la Commission sur les modèles d’IA à usage général, document C(2025) 7719 du 19 novembre 2025. Le projet de juillet 2025 portait d’autres numéros de points.
- **LD interdits** : les lignes directrices sur les pratiques interdites, document C(2025) 5052.
- **Projet haut risque** : le projet de lignes directrices du 19 mai 2026.
- **Code de marquage** : le code de bonnes pratiques sur la transparence des contenus générés, du 10 juin 2026. Il est volontaire.

## Le glossaire

- **Bac à sable** : un cadre ouvert par une autorité, où une entreprise essaie un système d’IA sous sa surveillance.
- **Composant de sécurité** : la partie d’un produit qui évite un danger, ou dont la panne met en danger des personnes ou des biens.
- **Consigne du système** : le texte que l’équipe donne au modèle avant chaque échange. La personne ne le voit pas.
- **FLOP** : une opération de calcul sur des nombres à virgule. On les compte pour mesurer un entraînement.
- **Hypertrucage** : une image, un son ou une vidéo d’IA qui ressemble à du réel et qu’on peut prendre pour vrai. En anglais, « deepfake ».
- **Intégration continue** : un service qui lance les tests tout seul à chaque envoi du code.
- **IPTC** : des champs qui décrivent un fichier, nés dans la presse. L’un d’eux dit si le contenu vient d’une IA.
- **Jeton** : un morceau de texte, souvent plus court qu’un mot. Les modèles lisent et comptent en jetons.
- **Mandataire** : une personne ou une société de l’Union, chargée par écrit d’agir pour un fournisseur.
- **Manifeste** : la fiche signée attachée à un fichier, qui dit d’où il vient. La norme s’appelle C2PA.
- **Marque blanche** : un produit fait par une société, et vendu par une autre sous sa propre marque.
- **Profilage** : analyser automatiquement les données d’une personne pour évaluer ou prévoir ce qu’elle est ou fera. La définition exacte est dans le RGPD (non relu).
- **Risque systémique** : un risque à grande échelle, propre aux modèles les plus puissants.
- **Service Desk** : le guichet d’information de la Commission sur l’AI Act. On peut y poser une question.
- **Transformeur dense** : un type de modèle de langage où tous les réglages internes servent à chaque calcul.

## « À remplir »

Chez Trois Mots, certaines cases disent « à remplir ». C’est voulu.
Une capture, un résultat de test, un réglage ou une date s’écrit quand on l’a vraiment, jamais avant.

## Les tableaux

Les fichiers `.csv` s’ouvrent dans Excel ou LibreOffice. Le séparateur est le point-virgule, l’encodage est UTF-8.
Enregistrez ensuite au format de votre tableur : le `.csv` ne garde ni la mise en forme ni les colonnes masquées.
Les lignes « Aide » s’effacent une fois le tableau compris.

## Ce que ce dossier n’est pas

- **Ce n’est pas un dossier prévu par la loi.** C’est notre méthode pour ranger des réponses et des preuves.
- **Il ne prouve pas que votre produit respecte la loi.** Il montre ce que vous avez vérifié, et quand.
- **Ce n’est pas un conseil juridique.** Pour les cas de la pièce 11c, consultez un avocat.
- **Il ne couvre pas tout.** Les données personnelles, le droit d’auteur et la consommation ont leurs propres règles : voir la pièce 10.
- **Le haut risque en détail n’y est pas encore.** La pièce 2 dit seulement si vous êtes concerné.

## Une règle sans exception

Pour les contenus interdits (article 5), ce dossier ne donne ni exemple ni méthode d’essai.
N’essayez rien par vous-même. L’essai se cadre par écrit, avec un juriste et des spécialistes.
