# Pièce 7 — Marquage des contenus de Trois Mots

> Droit vérifié le 22 décembre 2026. Responsable : Théo.
> Les réglages, les outils et les résultats s’écrivent après les vrais essais.
>
> Ce dossier rempli décrit l’application finie, branche `finale`. Les tests qu’il cite s’y trouvent.

## 1. Les sorties

| Sortie | Ce que l’utilisateur reçoit vraiment | Généré ? | À marquer ? | Marqué par qui | Moyen | Article | Certitude |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Canevas (F0) | Un texte à trous rempli | Non : règles fixes | Non | — | — | Art. 3, 1) ; art. 50, § 2 | notre lecture |
| Questions de l’entretien (F1) | Du texte à l’écran | Oui | Oui | Le modèle, si le réglage existe | Pas encore vérifié chez le fournisseur du modèle. À constater avec une clé. Écart écrit en partie 5 | Art. 50, § 2 | texte ; texte court : notre lecture |
| Premier jet (F2) | Le texte copié | Oui | Oui | Le modèle | Pas encore vérifié chez le fournisseur du modèle. À constater avec une clé. Écart écrit en partie 5 | Art. 50, § 2 | texte |
| Premier jet (F2) | Le PDF exporté | Oui | Oui | Trois Mots | IPTC, puis C2PA : des métadonnées, une seule couche. Écart écrit en partie 5 | Art. 50, § 2 | texte |
| Premier jet (F2) | Les cartes en PDF | Oui | Oui | Trois Mots | IPTC, puis C2PA : des métadonnées, une seule couche. Écart écrit en partie 5 | Art. 50, § 2 | texte |
| Lecture (F3, maquette) et voix imitée (absente, et pas prévue) | Rien aujourd’hui : aucun son n’est produit. Analyse préparée à l’avance | Oui, le jour venu | Oui | Le modèle, puis Trois Mots | À prévoir avec la fonction | Art. 50, § 2 ; LD50 pt 60 et 92 | le son est visé : texte ; lecture par une voix qui n’est celle de personne : notre lecture ; voix imitée : lignes directrices |
| Images du diaporama (F4), coupées pour les clients | Une image, ou le montage, par le bouton d’export | Oui | Oui | Le modèle, puis Trois Mots | IPTC, puis C2PA. Marque d’origine du modèle : à remplir | Art. 50, § 2 | texte |
| Photo fournie, lumière corrigée (F4) | Une photo | Non | Non : modification mineure | — | — | LD50 pt 92 | lignes directrices |
| Messages aux invités | Un e-mail ou un SMS | Oui | Oui, relu ou pas | Le modèle | Pas encore vérifié chez le fournisseur du modèle. À constater avec une clé. Écart écrit en partie 5 | Art. 50, § 2 ; LD50 pt 59 et 63 | texte ; agent : lignes directrices (LD50 pt 63) ; relecture sans effet : notre lecture (LD50 pt 59) |
| Réponses du widget et de la messagerie | Du texte à l’écran | Oui | Oui | Le modèle | Pas encore vérifié chez le fournisseur du modèle. À constater avec une clé. Écart écrit en partie 5 | Art. 50, § 2 | texte |
| Commentaires du Souffleur C (écarté, non construit) | Rien | Ils l’auraient été | Il aurait fallu | — | — | Art. 50, § 2 | texte |
| Mesures du Souffleur A | Des mesures | Non | Non | — | — | LD50 pt 68 | lignes directrices |
| classe-tickets | Une catégorie, un mot | Oui | Non : un mot isolé | — | — | LD50 pt 68 | lignes directrices |

**L’ordre compte.** Le champ IPTC « Digital Source Type » s’écrit d’abord, la fiche C2PA signée en dernier. Une écriture après la signature rend la fiche invalide.

## 2. Les réglages chez le fournisseur du modèle

| Modèle et version | Type de sortie | Réglage | Actif ? | Page lue, et date | Détecteur ouvert à tous ? |
| --- | --- | --- | --- | --- | --- |
| Modèle de texte : à remplir | Texte | à remplir | à remplir | à remplir | à remplir |
| Modèle d’image : à remplir | Image | à remplir | à remplir | à remplir | à remplir |
| Modèle de voix : sans objet dans cette version | Son | sans objet | sans objet | sans objet | sans objet |
| Modèle de secours : à remplir | Texte | à remplir | à remplir | à remplir | à remplir |

Trois Mots peut s’appuyer sur le marquage du fournisseur du modèle. La démonstration reste à sa charge (LD50 pt 74 — lignes directrices).

## 3. Les tests sur la sortie finale

| Test | Fichier d’essai | Outil et version | Attendu | Résultat | Date | Responsable |
| --- | --- | --- | --- | --- | --- | --- |
| Texte copié | à remplir | Détecteur du fournisseur du modèle, s’il est ouvert | Reconnu comme généré | à remplir | à remplir | Théo |
| PDF exporté | à remplir | c2patool : version à remplir | Manifeste présent | à remplir | à remplir | Théo |
| Image du diaporama recompressée | à remplir | c2patool : version à remplir | Manifeste présent et champ IPTC lisible | sans objet tant que la fonction est coupée | à remplir | Théo |
| Son après montage | sans objet : aucun son produit | sans objet | Marquage présent | sans objet | sans objet | Théo |

**Test automatique.** `tests/marquage.test.js` exporte le PDF, les cartes, une image et le montage, puis contrôle la fiche et le champ IPTC. Lancé par `npm test`, réussi le 23 décembre 2026, sous Linux et sous Windows.

## 4. Ce qui se perd

| Action | Métadonnées | Filigrane | Étiquette visible |
| --- | --- | --- | --- |
| Capture d’écran | à remplir | à remplir | à remplir |
| Export dans un autre format | à remplir | à remplir | à remplir |
| Réécriture du texte | à remplir | à remplir | à remplir |

Le plus souvent, il en faut plusieurs. Trois Mots garde les métadonnées reçues et ajoute les siennes. L’étiquette visible sur une image est prête dans le code, mais ne sert pas : la création d’images est coupée pour les clients.

## 5. Les écarts de détection

| Sortie | Ce qui manque | Ce qu’on fait en attendant | Quand on revient dessus | Certitude |
| --- | --- | --- | --- | --- |
| Texte copié | Le détecteur du fournisseur du modèle est-il ouvert aux personnes qui reçoivent le texte ? à remplir | Si non : l’export PDF signé est proposé d’abord, la page « Vérifier un contenu » explique la limite, et la demande est faite au fournisseur du modèle (pièce 9a) | Chaque mois. Les signataires du code de marquage visent une détection commune pour le 2 février 2027 | Devoir de détection : texte ; détection commune : engagement volontaire ; solution d’attente : notre lecture |
| PDF exporté, et cartes en PDF | Un filigrane dans le texte : nos deux marques sont des métadonnées, et une copie du texte les perd | La fiche signée, et la page « Vérifier un contenu » | Quand le réglage du fournisseur du modèle sera allumé et vérifié | Une seule couche ne suffit pas ici, ni pour le PDF ni pour les cartes : notre lecture (LD50 pt 72 et 86). Deux couches : code volontaire |
| Fichier signé par Trois Mots | La signature est une signature de démonstration. Les outils de lecture l’affichent « non reconnue » | La page « Vérifier un contenu » lit le manifeste elle-même | Au prochain changement d’outil | notre lecture |

**Ce qui sort sans notre fiche.** Notre fiche ne tient que dans un fichier exporté par nos boutons.

| Sortie | Ce qu’on fait en attendant | Ce qui est prévu |
| --- | --- | --- |
| Texte copié | Le PDF et les cartes, signés, sont proposés à côté | Marquage du texte chez le fournisseur du modèle |
| E-mails et SMS | La mention « IA » est dans le message quand l’assistant envoie seul | Marquage du texte chez le fournisseur du modèle |
| Réponses du widget | La mention « IA » reste visible | Marquage du texte chez le fournisseur du modèle |
| Texte généré, collé dans un discours neuf ou dans le canevas | Rien : l’application ne sait pas d’où vient le texte | Marquage du texte chez le fournisseur du modèle |
| Image enregistrée par un clic droit | Le bouton d’export donne l’image marquée | à remplir |

La loi vise aussi le texte : cet écart est à combler, pas seulement à écrire (art. 50, § 2 — texte).
**Ce qui est prévu** : activer le marquage du texte chez le fournisseur du modèle, puis le constater avec une clé. Théo, au plus tard le 15 janvier 2027 (pièce 14a, partie 4).

## 6. La preuve dans la durée

| Question | Réponse |
| --- | --- |
| Que note le journal à chaque export ? | « Marquage actif », la méthode, la version. Aucun nom de personne |
| Quel test automatique bloque un export sans marquage ? | « Marquage à l’export », pièce 14b : `tests/marquage.test.js`. Résultat : réussi le 23 décembre 2026, par `npm test`, sous Linux et sous Windows. Le blocage demande un réglage du dépôt : voir la pièce 14b |
| Que répond-on à un client qui veut retirer le marquage ? | Non (voir la réponse ci-dessous) |

**Réponse à l’agence Minuit Confettis**

> Bonjour,
> Vous souhaitez des exports « sans trace d’IA ». Nous ne pouvons pas le faire.
> Depuis le 2 août 2026 (le 2 décembre 2026 pour un produit lancé avant), l’article 50, paragraphe 2, du règlement européen sur l’IA nous oblige à marquer ce que notre application génère.
> Ce marquage est invisible à l’œil. Il ne gêne ni la lecture ni l’impression. Les invités peuvent le vérifier.
> Nous pouvons en revanche vous aider à choisir une étiquette courte et lisible quand vous devez en afficher une.
> L’équipe de Trois Mots

Refuser aussi le retrait à la demande est notre lecture. Le code de marquage va dans le même sens : c’est un engagement volontaire.
