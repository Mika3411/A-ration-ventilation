import {
  ArrowLeft,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useState } from "react";

import { RouteLink } from "../layout/Layout.jsx";
import { formatEuroWithCents, formatEuroWithCentsTtc, withTaxLabel } from "../utils/format.js";

export function CartPage({
  cartCount,
  cartLines,
  checkoutMessage,
  checkoutStatus,
  currentPath,
  onApplyPromoCode,
  onCheckout,
  onClearCart,
  onDecreaseItem,
  onIncreaseItem,
  onNavigate,
  onRemoveItem,
  onRemovePromoCode,
  paymentNotice,
  promoCode,
  promoMessage,
  promoMessageType,
  promoStatus,
  promoSummary,
}) {
  const [promoCodeValue, setPromoCodeValue] = useState("");
  const subtotal =
    promoSummary?.subtotal ?? cartLines.reduce((total, line) => total + line.lineTotal, 0);
  const promoDiscountAmount = promoSummary?.discountAmount || 0;
  const total = promoSummary?.total ?? subtotal;
  const hasCartItems = cartLines.length > 0;
  const isCheckingOut = checkoutStatus === "loading";
  const isApplyingPromoCode = promoStatus === "loading";
  const hasPromoDiscount = promoCode && promoDiscountAmount > 0;
  const isPromoBelowMinimum =
    promoCode && promoCode.minimumAmount > 0 && subtotal < promoCode.minimumAmount;

  async function handlePromoSubmit(event) {
    event.preventDefault();
    await onApplyPromoCode(promoCodeValue);
  }

  return (
    <section className="section cart-page-section" aria-labelledby="cart-page-title">
      <div className="container cart-page-shell">
        <RouteLink
          className="cart-back-link"
          currentPath={currentPath}
          onNavigate={onNavigate}
          path="/boutique"
        >
          <ArrowLeft size={18} />
          Continuer mes achats
        </RouteLink>
        <header className="cart-page-head">
          <span>Panier</span>
          <h1 id="cart-page-title">Votre panier</h1>
          <p>
            Vérifiez les modèles sélectionnés, ajustez les quantités et lancez le paiement sécurisé.
            Les prix sont affichés TTC avec livraison gratuite.
          </p>
        </header>
        {paymentNotice && (
          <p className={`payment-notice payment-notice-${paymentNotice.type}`} role="status">
            {paymentNotice.text}
          </p>
        )}
        {hasCartItems ? (
          <div className="cart-page-layout">
            <div className="cart-items-panel">
              <div className="cart-page-toolbar">
                <div>
                  <span>Articles</span>
                  <strong>
                    {cartCount} article{cartCount > 1 ? "s" : ""}
                  </strong>
                </div>
                <button
                  className="cart-clear-button"
                  type="button"
                  onClick={onClearCart}
                  aria-label="Vider le panier"
                >
                  <Trash2 size={18} />
                  Vider
                </button>
              </div>
              <div className="cart-page-lines">
                {cartLines.map(({ discount, lineTotal, product, quantity, unitAmount }) => (
                  <article className="cart-page-line" key={product.slug}>
                    <RouteLink
                      className="cart-line-media"
                      currentPath={currentPath}
                      onNavigate={onNavigate}
                      path={getCartProductPath(product)}
                      ariaLabel={`Voir ${product.name}`}
                    >
                      <img src={product.image} alt="" />
                    </RouteLink>
                    <div className="cart-line-copy">
                      <span>{product.category}</span>
                      <h2>
                        <RouteLink
                          currentPath={currentPath}
                          onNavigate={onNavigate}
                          path={getCartProductPath(product)}
                        >
                          {product.name}
                        </RouteLink>
                      </h2>
                      {discount && (
                        <small>Remise quantité -{formatDiscountPercent(discount.percent)}</small>
                      )}
                    </div>
                    <div className="cart-line-unit">
                      <span>Prix unitaire TTC</span>
                      <strong>{formatEuroWithCentsTtc(unitAmount)}</strong>
                    </div>
                    <div className="cart-quantity-controls" aria-label={`Quantité ${product.name}`}>
                      <button
                        type="button"
                        onClick={() => onDecreaseItem(product.slug)}
                        aria-label={`Retirer un ${product.name}`}
                      >
                        <Minus size={16} />
                      </button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        onClick={() => onIncreaseItem(product.slug)}
                        aria-label={`Ajouter un ${product.name}`}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <div className="cart-line-total">
                      <span>Total ligne TTC</span>
                      <strong>{formatEuroWithCentsTtc(lineTotal)}</strong>
                    </div>
                    <button
                      className="cart-line-remove"
                      type="button"
                      onClick={() => onRemoveItem(product.slug)}
                      aria-label={`Supprimer ${product.name} du panier`}
                    >
                      <X size={18} />
                    </button>
                  </article>
                ))}
              </div>
            </div>
            <aside className="cart-summary-panel" aria-label="Résumé de commande">
              <div className="cart-summary-head">
                <span>Commande</span>
                <strong>{formatEuroWithCentsTtc(total)}</strong>
              </div>
              <form className="cart-promo-form" onSubmit={handlePromoSubmit}>
                <label>
                  <span>Code promo</span>
                  <div>
                    <Tag size={18} />
                    <input
                      value={promoCodeValue}
                      onChange={(event) => setPromoCodeValue(event.target.value)}
                      placeholder="Ex : PRO10"
                      disabled={isApplyingPromoCode}
                    />
                  </div>
                </label>
                <button type="submit" disabled={isApplyingPromoCode}>
                  {isApplyingPromoCode ? "Vérification..." : "Appliquer"}
                </button>
                {promoCode && (
                  <p className={hasPromoDiscount ? "cart-promo-applied" : "cart-promo-pending"}>
                    <span>
                      {promoCode.code} -{formatDiscountPercent(promoCode.percent)}
                    </span>
                    <button
                      type="button"
                      onClick={onRemovePromoCode}
                      aria-label="Retirer le code promo"
                    >
                      <X size={14} />
                    </button>
                  </p>
                )}
                {isPromoBelowMinimum && (
                  <small className="cart-promo-warning">
                    Valable à partir de {withTaxLabel(promoCode.minimumAmountLabel)}.
                  </small>
                )}
                {promoMessage && (
                  <small
                    className={
                      promoMessageType === "error" ? "cart-promo-error" : "cart-promo-success"
                    }
                  >
                    {promoMessage}
                  </small>
                )}
              </form>
              <div className="cart-summary-total">
                <span>Sous-total TTC</span>
                <em>{formatEuroWithCentsTtc(subtotal)}</em>
                {hasPromoDiscount && (
                  <>
                    <span>Code promo</span>
                    <small>-{formatEuroWithCents(promoDiscountAmount)}</small>
                  </>
                )}
                <span>Livraison</span>
                <em>Gratuite</em>
                <span>Total TTC</span>
                <strong>{formatEuroWithCentsTtc(total)}</strong>
              </div>
              <button
                className="button button-primary cart-checkout-button"
                type="button"
                onClick={onCheckout}
                disabled={isCheckingOut}
              >
                <CreditCard size={18} />
                {isCheckingOut ? "Ouverture de Stripe..." : "Paiement sécurisé"}
              </button>
              {checkoutMessage && (
                <p className="form-error cart-checkout-message" role="alert">
                  {checkoutMessage}
                </p>
              )}
              <div className="cart-reassurance">
                <span>
                  <ShieldCheck size={18} />
                  Paiement par Stripe
                </span>
                <span>
                  <Truck size={18} />
                  Livraison gratuite sous 3 à 4 semaines
                </span>
                <span>
                  <ShieldCheck size={18} />
                  Prix affichés TTC
                </span>
              </div>
            </aside>
          </div>
        ) : (
          <div className="cart-empty-state">
            <div>
              <span>0 article</span>
              <h2>Votre panier est vide</h2>
              <p>
                Ajoutez un ventilateur, une grille ou un accessoire depuis la boutique pour préparer
                votre commande.
              </p>
            </div>
            <div className="cart-empty-actions">
              <RouteLink
                className="button button-primary"
                currentPath={currentPath}
                onNavigate={onNavigate}
                path="/boutique"
              >
                Voir la boutique
              </RouteLink>
              <RouteLink
                className="button button-dark"
                currentPath={currentPath}
                onNavigate={onNavigate}
                path="/contact#devis"
              >
                Demander un devis
              </RouteLink>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function formatDiscountPercent(percent) {
  return Number.isInteger(percent) ? `${percent}%` : `${String(percent).replace(".", ",")}%`;
}

function getCartProductPath(product) {
  return `/boutique/${product.parentSlug || product.slug}`;
}
