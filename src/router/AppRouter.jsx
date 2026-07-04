import { AdminPage } from "../admin/Admin.jsx";
import { BoutiquePage, ProductDetailPage } from "../boutique/Boutique.jsx";
import { ContactPage } from "../contact/Contact.jsx";
import { getCategoryFromPath, isCategoryPath } from "../data/categories.js";
import { getProductFromPath } from "../data/products.js";
import { CustomerPortalPage } from "../espace-client/EspaceClient.jsx";
import {
  AboutPage,
  DeliveryPage,
  HomePage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from "../pages/ContentPages.jsx";
import { CartPage } from "../panier/Panier.jsx";

export function RouteView({
  cartCount,
  cartItems,
  cartLines,
  categories: productCategories,
  checkoutMessage,
  checkoutStatus,
  currentPath,
  onAddToCart,
  onApplyPromoCode,
  onCheckout,
  onClearCart,
  onDecreaseCartItem,
  onNavigate,
  onProductsChanged,
  onRemoveCartItem,
  onRemovePromoCode,
  paymentNotice,
  products,
  productsLoaded,
  promoCode,
  promoMessage,
  promoMessageType,
  promoStatus,
  promoSummary,
}) {
  const currentProduct = getProductFromPath(currentPath, products);
  const currentCategory = getCategoryFromPath(currentPath, productCategories);

  if (currentProduct) {
    return (
      <ProductDetailPage
        cartItems={cartItems}
        currentPath={currentPath}
        onAddToCart={onAddToCart}
        onNavigate={onNavigate}
        product={currentProduct}
      />
    );
  }

  if (currentPath === "/boutique") {
    return (
      <BoutiquePage
        categories={productCategories}
        currentPath={currentPath}
        onNavigate={onNavigate}
        products={products}
      />
    );
  }

  if (currentPath === "/panier") {
    return (
      <CartPage
        cartCount={cartCount}
        cartLines={cartLines}
        checkoutMessage={checkoutMessage}
        checkoutStatus={checkoutStatus}
        currentPath={currentPath}
        onApplyPromoCode={onApplyPromoCode}
        onCheckout={onCheckout}
        onClearCart={onClearCart}
        onDecreaseItem={onDecreaseCartItem}
        onIncreaseItem={onAddToCart}
        onNavigate={onNavigate}
        onRemoveItem={onRemoveCartItem}
        onRemovePromoCode={onRemovePromoCode}
        paymentNotice={paymentNotice}
        promoCode={promoCode}
        promoMessage={promoMessage}
        promoMessageType={promoMessageType}
        promoStatus={promoStatus}
        promoSummary={promoSummary}
      />
    );
  }

  if (isCategoryPath(currentPath)) {
    if (currentCategory) {
      return (
        <BoutiquePage
          categories={productCategories}
          currentPath={currentPath}
          onNavigate={onNavigate}
          products={products}
          selectedCategory={currentCategory}
        />
      );
    }

    if (!productsLoaded) {
      return (
        <BoutiquePage
          categories={productCategories}
          currentPath="/boutique"
          onNavigate={onNavigate}
          products={products}
        />
      );
    }

    return <NotFoundPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath.startsWith("/boutique/")) {
    if (!productsLoaded) {
      return (
        <BoutiquePage
          categories={productCategories}
          currentPath="/boutique"
          onNavigate={onNavigate}
          products={products}
        />
      );
    }

    return <NotFoundPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath === "/a-propos") {
    return <AboutPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath === "/livraison") {
    return <DeliveryPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath === "/contact") {
    return <ContactPage />;
  }

  if (currentPath === "/confidentialite") {
    return <PrivacyPage />;
  }

  if (currentPath === "/conditions-generales-de-vente") {
    return <TermsPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath === "/espace-client") {
    return <CustomerPortalPage currentPath={currentPath} onNavigate={onNavigate} />;
  }

  if (currentPath === "/admin") {
    return <AdminPage onProductsChanged={onProductsChanged} />;
  }

  if (currentPath === "/") {
    return (
      <HomePage
        cartItems={cartItems}
        currentPath={currentPath}
        onAddToCart={onAddToCart}
        onNavigate={onNavigate}
        products={products}
      />
    );
  }

  return <NotFoundPage currentPath={currentPath} onNavigate={onNavigate} />;
}
