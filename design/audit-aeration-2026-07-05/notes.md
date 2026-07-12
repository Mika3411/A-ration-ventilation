# Audit rapide - Aération Ventilation

Date: 5 juillet 2026
Serveur local audité: http://127.0.0.1:5175/

## Captures

1. `01-home-desktop.png` - Accueil desktop: bonne impression industrielle, CTA visibles.
2. `02-home-mobile.png` - Accueil mobile: structure claire, mais texte du hero visiblement rogne a droite.
3. `03-boutique-desktop.png` - Boutique desktop: catalogue dense et credible, navigation categorie utile.
4. `04-product-desktop.png` - Fiche produit desktop: image et prix clairs, CTA d'ajout trop bas dans le premier ecran.
5. `05-contact-desktop.png` - Contact desktop: coordonnees lisibles, mais l'adresse en Bulgarie demande plus de contexte de confiance.
6. `06-cart-empty-desktop.png` - Panier vide desktop: etat vide propre avec deux actions utiles.

## Avis general

Le site est deja presentable dans son intention: il fait serieux, specialise, et on comprend vite qu'il vend des equipements de ventilation. Le hero donne une vraie ambiance industrielle, la boutique a un volume de catalogue rassurant, et les parcours devis / boutique / panier sont coherents.

Avant de le montrer au client, je corrigerais surtout les points qui peuvent faire douter ou freiner l'achat.

## Points forts

- Positionnement clair: ventilation industrielle, France / Belgique / Suisse, devis et boutique.
- CTA visibles des le premier ecran: "Demander un devis", "Contactez-nous", panier.
- Catalogue e-commerce solide: categories, recherche, pagination, prix, fiches produit.
- Fiche produit lisible: photo large, modele, prix, quantite, total.
- Panier vide bien traite: il renvoie vers la boutique ou le devis sans bloquer.

## Risques UX

- Mobile: le titre et le paragraphe du hero semblent depasser / etre rognes a droite. C'est le point le plus urgent.
- Fiche produit: le bouton principal d'achat est sous la ligne de flottaison sur desktop 1365 x 900. Pour convertir, il devrait etre visible sans scroll.
- Boutique: la colonne categories est utile, mais tres longue. Elle peut dominer la page avant que l'utilisateur voie assez de produits.
- Contact: l'adresse en Bulgarie est transparente, mais elle peut surprendre pour une promesse France / Belgique / Suisse. Ajouter une phrase de reassurance commerciale aiderait.
- La navigation contient beaucoup d'entrees pour le header. "Espace client" peut distraire si la priorite commerciale est devis / boutique.

## Risques de confiance et contenu

- Le logo actuel est tres marque visuellement. Il attire l'oeil, mais peut paraitre moins premium que le reste de l'interface.
- Les mentions "Prix catalogue : BGN" sur fiche produit peuvent troubler un client francophone qui achete en euros.
- Dans le code, les pages legales contiennent encore des champs "A completer". A finaliser avant mise en ligne.
- La casse "A Propos De Nous" devrait etre harmonisee en "A propos de nous".

## Accessibilite visible

- Contrastes globalement forts sur desktop.
- Les boutons ont de bonnes tailles apparentes.
- Le mobile doit etre verifie apres correction du rognage horizontal.
- Les captures seules ne prouvent pas le parcours clavier, les focus visibles, ni la compatibilite lecteur d'ecran.

## Recommandations prioritaires

1. Corriger le hero mobile pour supprimer tout rognage horizontal.
2. Remonter ou rendre sticky le bloc d'achat sur fiche produit.
3. Ajouter une phrase de confiance sur le contact: representant commercial en France / Belgique / Suisse, societe immatriculee en Bulgarie, traitement par ecrit.
4. Revoir l'affichage BGN: masquer, expliquer, ou deplacer en information interne.
5. Finaliser les mentions legales avant livraison client.
6. Adoucir ou moderniser le logo si le client vise une image plus B2B premium.
