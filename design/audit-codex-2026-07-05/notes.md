# Audit court - Aération Ventilation

Date: 5 juillet 2026
URL locale auditée: http://127.0.0.1:5174

## Périmètre

Avis rapide sur le site vitrine/e-commerce pour un client B2B ventilation:
accueil, mobile, boutique, fiche produit, panier, menu mobile et formulaire de devis.

## Captures

1. `01-home-desktop.png` - Accueil desktop
2. `02-home-mobile.png` - Accueil mobile
3. `03-boutique-desktop.png` - Boutique
4. `04-product-desktop.png` - Fiche produit
5. `05-contact-desktop.png` - Contact
6. `06-cart-empty-desktop.png` - Panier vide
7. `07-mobile-menu-open.png` - Menu mobile ouvert
8. `08-cart-with-item-desktop.png` - Panier avec produit
9. `09-quote-form-desktop.png` - Formulaire de devis

## Verdict

Le site est présentable et cohérent pour un client: il a une vraie identité, une
offre compréhensible, une boutique structurée, un panier fonctionnel et un parcours
de devis clair. Il donne déjà une impression de site sérieux plutôt que de simple
maquette.

Avant livraison client, je corrigerais surtout les points de confiance et de
conversion ci-dessous.

## Forces

- L'accueil pose vite le sujet: ventilation industrielle, zones France/Belgique/Suisse,
  visuel métier crédible, deux appels à l'action visibles.
- La boutique est lisible: recherche, catégories, nombre de produits, cartes produit
  avec prix de départ et variantes.
- La fiche produit est efficace: image nette, option modèle, prix, quantité, total,
  bouton panier.
- Le panier avec article fonctionne et rassure: résumé, code promo, total, Stripe,
  livraison sous 3 à 4 semaines.
- Le mobile est propre: menu accessible, CTA lisibles, aucune superposition visible
  sur les captures.
- Le build production passe et les tests automatisés passent.

## Risques UX

1. Le formulaire promet une "réponse claire par écrit", mais ne demande pas d'email
   visible. Pour un parcours écrit, c'est le plus gros point à corriger.
2. Le texte "représentant en France, Belgique et en Suisse" est incomplet: on ne sait
   pas immédiatement représentant de quelle marque ou fabricant.
3. Le logo est très présent et un peu chargé. Il marque bien l'identité, mais peut
   donner un côté moins premium que le reste du design B2B.
4. La page Contact affiche une adresse en Bulgarie. C'est légalement utile, mais il
   faut mieux l'encadrer pour éviter que des clients France/Belgique/Suisse se
   demandent qui traite leur demande.
5. "A Propos De Nous" devrait être écrit "A propos de nous" ou "À propos de nous"
   pour paraître plus professionnel.
6. Sur la fiche produit, les infos techniques importantes ne sont pas assez visibles
   dans le premier écran: diamètre, débit, puissance, usage, livraison.

## Risques accessibilité

- Le menu mobile devrait exposer son état avec `aria-expanded` et idéalement relier
  le bouton au panneau de navigation avec `aria-controls`.
- Les contrastes semblent globalement bons sur les grands textes, mais certains textes
  secondaires gris sur fond sombre devraient être mesurés avant mise en ligne.
- Le formulaire a des labels visibles, ce qui est positif. Ajouter un email visible
  améliorera aussi la clarté pour les technologies d'assistance.
- Cet audit ne remplace pas un test clavier complet ni un audit WCAG outillé.

## Priorités recommandées

1. Ajouter un champ email au formulaire de devis, ou changer la promesse si le contact
   se fait uniquement par téléphone.
2. Clarifier la phrase de positionnement: "représentant officiel/exclusif de [marque]
   pour la France, la Belgique et la Suisse".
3. Ajouter un bloc de confiance près du hero ou du formulaire: délais, zones livrées,
   paiement Stripe, réponse écrite, email de contact.
4. Ajouter des specs produits visibles au-dessus du pli sur les fiches produit.
5. Corriger les libellés/capitalisations de navigation.
6. Ajouter `aria-expanded` au bouton du menu mobile.

## Vérifications

- `npm run build`: OK
- `npm test`: OK, 115 tests passés
- Console navigateur sur l'accueil: aucune erreur ou warning visible

## Limites

Je n'ai pas testé un paiement Stripe réel, l'envoi email SMTP réel, ni la réception
d'une demande de devis côté serveur. L'audit accessibilité reste visuel et partiel.
