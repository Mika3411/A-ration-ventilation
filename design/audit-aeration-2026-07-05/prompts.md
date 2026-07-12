# Prompts - Aération Ventilation

Ces prompts sont prêts à coller dans Codex, ChatGPT ou un autre assistant de dev/design.

## 1. Prompt global pour corriger le site

```text
Tu es un senior frontend designer/developer. Travaille sur le site React/Vite "Aération Ventilation", un site vitrine et e-commerce B2B pour ventilateurs industriels, accessoires de ventilation, pompes et moteurs.

Objectif: rendre le site présentable au client en corrigeant les principaux risques UX, conversion, confiance et responsive, sans refaire toute l'identité.

À traiter en priorité:
1. Corriger le hero mobile: aucun texte ne doit être rogné à droite, aucune largeur ne doit provoquer de scroll horizontal, les CTA doivent rester lisibles et bien espacés.
2. Améliorer la fiche produit: rendre le bouton principal "Ajouter au panier" visible plus tôt sur desktop 1365x900, sans écraser la hiérarchie image/description/prix.
3. Clarifier la confiance sur la page Contact: expliquer simplement que la société est immatriculée en Bulgarie mais traite les demandes pour la France, la Belgique et la Suisse par écrit.
4. Revoir l'affichage "Prix catalogue : BGN": ne pas perturber l'achat en euros. Masquer, déplacer ou expliquer cette information.
5. Finaliser la casse des textes visibles: remplacer "A Propos De Nous" par "A propos de nous" partout où c'est visible.
6. Vérifier que la boutique reste lisible: catégories utiles, mais pas trop envahissantes.

Contraintes:
- Respecte le style actuel sombre/orange/industriel.
- Ne change pas la stack.
- Ne casse pas le panier, les routes, les catégories ni l'admin.
- Ne fais pas de refonte complète.
- Utilise les composants existants quand possible.
- Après modifications, lance le build et vérifie desktop + mobile avec captures ou inspection navigateur.

Livrable attendu:
- Liste courte des fichiers modifiés.
- Résumé des corrections.
- Résultat du build/test.
- Points restants si certains éléments légaux doivent être complétés par le client.
```

## 2. Prompt ciblé: hero mobile

```text
Corrige uniquement le hero mobile du site Aération Ventilation.

Problème observé: sur viewport mobile 390x844, le titre "Ventilateurs industriels et systèmes de ventilation" et certains paragraphes semblent rognés à droite. Le site ne doit avoir aucun débordement horizontal.

Objectifs:
- Garder l'ambiance industrielle actuelle avec image de fond et overlay sombre.
- Rendre le titre complet, lisible et respirant sur mobile.
- Garder les CTA "Demander un devis" et "Contactez-nous" visibles, larges et bien espacés.
- Conserver le rendu desktop sauf si une petite correction commune est nécessaire.

Vérifications:
- 390x844 et 360x780: aucun scroll horizontal.
- Le titre ne sort jamais du viewport.
- Les boutons ne se chevauchent pas.
- Le contenu du hero ne masque pas le début de "Nos services".
```

## 3. Prompt ciblé: fiche produit conversion

```text
Améliore la fiche produit du site Aération Ventilation pour augmenter la conversion sans changer le style global.

Problème observé: sur desktop 1365x900, le bouton "Ajouter au panier" est trop bas et peut être sous la ligne de flottaison. Le client voit l'image, le prix et la quantité, mais l'action principale arrive trop tard.

Objectifs:
- Rendre l'action principale visible plus tôt.
- Garder une image produit grande et rassurante.
- Maintenir une hiérarchie claire: catégorie, titre, description courte, modèle, prix, quantité, total, CTA.
- Si pertinent, rendre le bloc achat compact ou sticky sur desktop.
- Ne pas compliquer le mobile.

Contraintes:
- Ne change pas la logique panier.
- Ne modifie pas les données produit.
- Conserve les variantes/options existantes.

Vérifications:
- Fiche `/boutique/ventilateur-axial-draf` en 1365x900.
- Fiche produit mobile.
- Ajout au panier toujours fonctionnel.
```

## 4. Prompt ciblé: boutique et catégories

```text
Optimise la page Boutique du site Aération Ventilation sans refonte complète.

Problème observé: le catalogue est crédible, mais la colonne des catégories est longue et peut prendre trop d'attention par rapport aux produits.

Objectifs:
- Garder la liste de catégories utile.
- Améliorer la lisibilité du catalogue produit.
- Ne pas masquer la recherche.
- Éviter que les catégories dominent toute la première vue.
- Conserver le style sombre/orange et les cartes produit actuelles.

Pistes possibles:
- Rendre la colonne catégories plus compacte.
- Limiter sa hauteur avec scroll interne propre.
- Améliorer les espacements et la hiérarchie du compteur "1-9 sur 122 produits".
- Sur mobile, transformer les catégories en bloc repliable ou sélection plus compacte.

Vérifications:
- `/boutique` desktop 1365x900.
- `/boutique` mobile 390x844.
- Navigation catégorie et recherche fonctionnent toujours.
```

## 5. Prompt ciblé: confiance et contenu contact

```text
Renforce les signaux de confiance sur la page Contact et les zones commerciales du site Aération Ventilation.

Contexte:
Le site vend en France, Belgique et Suisse, mais la société indiquée est immatriculée en Bulgarie. C'est transparent, mais cela peut surprendre un visiteur B2B francophone.

Objectifs:
- Ajouter une phrase de réassurance claire, sobre et professionnelle.
- Expliquer que les demandes sont traitées par écrit pour garder une trace claire du besoin, des modèles, des délais et des conditions.
- Ne pas cacher l'adresse.
- Ne pas faire de promesse juridique excessive.
- Garder le ton B2B simple, pas marketing agressif.

Exemple de formulation possible:
"Aération Ventilation traite les demandes pour la France, la Belgique et la Suisse. La société exploitante est immatriculée en Bulgarie ; les devis, confirmations et suivis sont transmis par écrit afin de garder des informations claires à chaque étape."

Vérifications:
- Page `/contact`.
- Footer ou zone contact si concernée.
- Aucun texte trop long dans les cartes.
```

## 6. Prompt ciblé: prix BGN et lisibilité commerciale

```text
Revois l'affichage des prix catalogue en BGN sur les fiches produit du site Aération Ventilation.

Problème:
Les visiteurs francophones achètent en euros. La mention "Prix catalogue : 180,00 BGN" peut créer de la confusion ou réduire la confiance.

Objectif:
Choisir une solution claire:
- soit masquer le BGN côté public,
- soit le déplacer dans une note secondaire moins visible,
- soit l'expliquer explicitement comme une référence catalogue fournisseur.

Contraintes:
- Le prix principal en euros doit rester dominant.
- Ne change pas les données produit si ce n'est pas nécessaire.
- Ne casse pas l'admin si le BGN sert à la gestion interne.

Vérifications:
- Fiche `/boutique/ventilateur-axial-draf`.
- Produits avec options.
- Produits "Prix sur demande".
```

## 7. Prompt ciblé: polish visuel et logo

```text
Fais une passe de polish visuel sur le site Aération Ventilation, sans refonte.

Objectif:
Le site doit paraître plus B2B premium tout en gardant son identité sombre/orange/industrielle.

Points à regarder:
- Logo: vérifier s'il paraît trop chargé par rapport au reste de l'interface. Si oui, proposer une variante plus sobre ou réduire son impact visuel dans le header.
- Header: vérifier l'équilibre entre logo, navigation, panier et CTA devis.
- Boutons: conserver une hiérarchie nette entre action principale et secondaire.
- Espacements: éviter les zones trop serrées sur mobile.
- Textes: corriger la casse "A Propos De Nous" en "A propos de nous".

Contraintes:
- Ne pas changer le positionnement commercial.
- Ne pas remplacer les images produit.
- Ne pas créer une nouvelle landing page.
```

## 8. Prompt pour générer un logo plus premium

```text
Crée une proposition de logo B2B premium pour "Aération Ventilation", spécialiste de ventilateurs industriels et systèmes de ventilation.

Direction artistique:
- Style professionnel, industriel, fiable.
- Icône simple inspirée d'une turbine, d'une hélice ou d'un flux d'air.
- Couleurs: noir profond, blanc cassé, orange technique.
- Éviter les flammes trop agressives, les effets 3D trop chargés, les détails illisibles en petit.
- Le logo doit fonctionner dans un header web, sur fond noir, et rester lisible en petit format.

Livrables attendus:
- 3 directions visuelles distinctes.
- Pour chaque direction: description courte, usage recommandé, points forts, limites.
- Prévoir une version horizontale et une version icône carrée.
```

## 9. Prompt QA après corrections

```text
Fais une QA visuelle et fonctionnelle rapide du site Aération Ventilation après corrections.

Parcours à vérifier:
1. Accueil desktop et mobile.
2. Boutique desktop et mobile.
3. Fiche produit avec options.
4. Ajout au panier.
5. Panier vide et panier rempli.
6. Contact/devis.

Points de contrôle:
- Aucun scroll horizontal mobile.
- Aucun texte rogné.
- CTA principaux visibles et cohérents.
- Images chargées.
- Recherche boutique fonctionnelle.
- Sélecteurs/options fonctionnels.
- Ajout panier fonctionnel.
- Build sans erreur.

Retour attendu:
- Liste des problèmes bloquants.
- Liste des petites finitions.
- Captures des vues principales.
- Verdict: "présentable client" ou "à corriger avant client".
```

## 10. Prompt pour préparer le message au client

```text
Rédige un message court et professionnel pour présenter au client l'état du site Aération Ventilation.

Ton:
- Rassurant.
- Clair.
- Pas trop technique.
- Orienté bénéfices métier.

À mentionner:
- Le site met en avant l'activité ventilation industrielle.
- La boutique permet de parcourir les familles de produits.
- Les demandes de devis sont mises en avant.
- Le panier et les fiches produits sont en place.
- Certaines informations légales ou commerciales restent à valider par le client avant mise en ligne.

Format:
- 1 paragraphe d'introduction.
- 4 points clés.
- 1 phrase de prochaine étape.
```
