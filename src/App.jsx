import { useCallback } from "react";

import { useCart } from "./hooks/useCart.js";
import { useCheckout } from "./hooks/useCheckout.js";
import { usePageSeo } from "./hooks/usePageSeo.js";
import { usePaymentNotice } from "./hooks/usePaymentNotice.js";
import { usePromoCode } from "./hooks/usePromoCode.js";
import { useShopProducts } from "./hooks/useShopProducts.js";
import { useVisitTracking } from "./hooks/useVisitTracking.js";
import { BackToTop, Footer, Header } from "./layout/Layout.jsx";
import { RouteView } from "./router/AppRouter.jsx";
import { useRouter } from "./router/useRouter.js";

export default function App() {
  const { currentPath, navigate } = useRouter();
  const {
    productBySlug,
    productCategories,
    products,
    productsLoaded,
    refreshProducts,
  } = useShopProducts();
  const {
    addToCart,
    cartCount,
    cartItems,
    cartLines,
    clearCart,
    decreaseCartItem,
    lastAddedProduct,
    removeCartItem,
  } = useCart({ products, productBySlug });
  const {
    activePromoCode,
    applyPromoCode,
    clearPromoCode,
    promoCode,
    promoMessage,
    promoMessageType,
    promoStatus,
    promoSummary,
  } = usePromoCode({ cartItems, cartLines, products });
  const {
    checkout,
    checkoutMessage,
    checkoutStatus,
    clearCheckoutMessage,
  } = useCheckout({ activePromoCode, cartItems, products });

  const handlePaymentSuccess = useCallback(() => {
    clearCart();
    clearPromoCode();
  }, [clearCart, clearPromoCode]);
  const paymentNotice = usePaymentNotice({ onSuccess: handlePaymentSuccess });

  usePageSeo({ currentPath, productCategories, products });
  useVisitTracking(currentPath);

  const handleAddToCart = useCallback(
    (productSlug, quantityToAdd = 1) => {
      if (addToCart(productSlug, quantityToAdd)) {
        clearCheckoutMessage();
      }
    },
    [addToCart, clearCheckoutMessage],
  );

  const handleDecreaseCartItem = useCallback(
    (productSlug) => {
      decreaseCartItem(productSlug);
      clearCheckoutMessage();
    },
    [clearCheckoutMessage, decreaseCartItem],
  );

  const handleClearCart = useCallback(() => {
    clearCart();
    clearPromoCode();
    clearCheckoutMessage();
  }, [clearCart, clearCheckoutMessage, clearPromoCode]);

  const handleRemoveCartItem = useCallback(
    (productSlug) => {
      removeCartItem(productSlug);
      clearCheckoutMessage();
    },
    [clearCheckoutMessage, removeCartItem],
  );

  const handleApplyPromoCode = useCallback(
    async (code) => {
      const promoApplied = await applyPromoCode(code);

      if (promoApplied) {
        clearCheckoutMessage();
      }
    },
    [applyPromoCode, clearCheckoutMessage],
  );

  return (
    <>
      <Header cartCount={cartCount} currentPath={currentPath} onNavigate={navigate} />
      <div className="sr-only" role="status" aria-live="polite">
        {lastAddedProduct
          ? `${lastAddedProduct} ajouté au panier. ${cartCount} article${cartCount > 1 ? "s" : ""} au total.`
          : ""}
      </div>
      <main>
        <RouteView
          cartCount={cartCount}
          cartItems={cartItems}
          cartLines={cartLines}
          categories={productCategories}
          checkoutMessage={checkoutMessage}
          checkoutStatus={checkoutStatus}
          currentPath={currentPath}
          onAddToCart={handleAddToCart}
          onApplyPromoCode={handleApplyPromoCode}
          onCheckout={checkout}
          onClearCart={handleClearCart}
          onDecreaseCartItem={handleDecreaseCartItem}
          onNavigate={navigate}
          onProductsChanged={refreshProducts}
          onRemoveCartItem={handleRemoveCartItem}
          onRemovePromoCode={clearPromoCode}
          paymentNotice={paymentNotice}
          products={products}
          productsLoaded={productsLoaded}
          promoCode={promoCode}
          promoMessage={promoMessage}
          promoMessageType={promoMessageType}
          promoStatus={promoStatus}
          promoSummary={promoSummary}
        />
      </main>
      <Footer currentPath={currentPath} onNavigate={navigate} />
      <BackToTop />
    </>
  );
}
