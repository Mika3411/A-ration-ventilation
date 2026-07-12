import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Search, ShoppingCart, X } from "lucide-react";

import { StyledSelect } from "../components/StyledSelect.jsx";
import { getCategoryPath, slugifyCategory } from "../data/categories.js";
import { getProductPath } from "../data/products.js";
import { RouteLink } from "../layout/Layout.jsx";
import { getProductCartQuantity } from "../panier/cart.js";
import { formatEuroWithCentsTtc, withTaxLabel } from "../utils/format.js";
import {
  getDiscountedUnitAmount,
  getQuantityDiscount,
  maxCartQuantity,
  normalizeCartQuantity,
} from "../../shared/pricing.js";

const desktopCatalogProductsPerPage = 9;
const compactCatalogProductsPerPage = 8;
const compactCatalogMediaQuery = "(max-width: 1120px)";
const freeDeliveryLabel = "Livraison gratuite";

export function FeaturedGallery({ cartItems, currentPath, onAddToCart, onNavigate, products }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const featuredProducts = useMemo(() => {
    const featured = products.filter((product) => product.featured);
    return (featured.length ? featured : products).slice(0, 3);
  }, [products]);
  const activeProduct = featuredProducts[activeIndex];
  const activeQuantity = getProductCartQuantity(activeProduct, cartItems);
  const activeProductHasOptions = Boolean(activeProduct?.options?.length);
  const activeProductCanBeAdded = Number.parseInt(activeProduct?.amount, 10) > 0;
  const activeProductPriceLabel = withTaxLabel(activeProduct?.price);

  useEffect(() => {
    setActiveIndex(0);
  }, [featuredProducts.length]);

  useEffect(() => {
    if (featuredProducts.length < 2) return undefined;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return undefined;

    const interval = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % featuredProducts.length);
    }, 4200);

    return () => window.clearInterval(interval);
  }, [featuredProducts.length]);

  function showPrevious() {
    setActiveIndex((index) => (index - 1 + featuredProducts.length) % featuredProducts.length);
  }

  function showNext() {
    setActiveIndex((index) => (index + 1) % featuredProducts.length);
  }

  if (!activeProduct) return null;

  return (
    <section className="section featured-section" aria-labelledby="featured-title">
      <div className="container featured-layout">
        <div className="featured-copy">
          <h2 id="featured-title">Produits mis en avant</h2>
          <p>
            Retrouvez une sélection de produits demandés pour comparer rapidement les modèles et
            choisir l'équipement adapté à votre installation.
          </p>
          <div className="featured-controls" aria-label="Contrôles de la galerie">
            <button type="button" onClick={showPrevious} aria-label="Produit précédent">
              <ChevronLeft size={22} />
            </button>
            <button type="button" onClick={showNext} aria-label="Produit suivant">
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
        <div className="featured-gallery" aria-live="polite">
          <article className="featured-product">
            <div className="featured-product-media">
              <img src={activeProduct.image} alt={activeProduct.name} />
            </div>
            <div className="featured-product-copy">
              <span>{activeProduct.category}</span>
              <h3>{activeProduct.name}</h3>
              <p>{activeProduct.text}</p>
              <div className="featured-product-actions">
                <p>
                  À partir de <strong>{activeProductPriceLabel}</strong>
                </p>
                <span className="product-delivery-badge">{freeDeliveryLabel}</span>
                {activeQuantity > 0 && (
                  <span className="product-quantity">{activeQuantity} dans le panier</span>
                )}
              </div>
              <div className="featured-action-row">
                {activeProductHasOptions ? (
                  <RouteLink
                    className="button button-primary"
                    currentPath={currentPath}
                    onNavigate={onNavigate}
                    path={getProductPath(activeProduct)}
                  >
                    Choisir une option
                    <ArrowRight size={18} />
                  </RouteLink>
                ) : activeProductCanBeAdded ? (
                  <button
                    className="button button-primary"
                    type="button"
                    onClick={() => onAddToCart(activeProduct.slug)}
                  >
                    <ShoppingCart size={18} />
                    Ajouter au panier
                  </button>
                ) : (
                  <RouteLink
                    className="button button-primary"
                    currentPath={currentPath}
                    onNavigate={onNavigate}
                    path="/contact"
                  >
                    Demander un devis
                    <ArrowRight size={18} />
                  </RouteLink>
                )}
                <RouteLink
                  className="button button-dark"
                  currentPath={currentPath}
                  onNavigate={onNavigate}
                  path="/boutique"
                >
                  Voir la boutique
                  <ArrowRight size={18} />
                </RouteLink>
              </div>
            </div>
          </article>
          <div className="featured-thumbnails" aria-label="Choisir un produit mis en avant">
            {featuredProducts.map((product, index) => (
              <button
                className={index === activeIndex ? "is-selected" : ""}
                type="button"
                key={product.name}
                onClick={() => setActiveIndex(index)}
                aria-current={index === activeIndex ? "true" : undefined}
              >
                <img src={product.image} alt="" />
                <span>{product.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductCard({ currentPath, onNavigate, product }) {
  const optionCount = product.options?.length || 0;
  const productPriceLabel = withTaxLabel(product.price);
  const priceLabel = optionCount ? `Dès ${productPriceLabel}` : productPriceLabel;

  return (
    <RouteLink
      className="product-card"
      ariaLabel={`${product.name}, ${priceLabel}`}
      currentPath={currentPath}
      onNavigate={onNavigate}
      path={getProductPath(product)}
    >
      <div className="product-media">
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="product-image-zoom" aria-hidden="true">
          <Search size={22} />
        </span>
      </div>
      <div className="product-summary">
        <h3>{product.name}</h3>
        <p className="product-card-price" aria-label={`Prix ${priceLabel}`}>
          {priceLabel}
        </p>
        <p className="product-card-delivery">{freeDeliveryLabel}</p>
        {optionCount > 0 && (
          <p className="product-card-options">
            {optionCount} modèle{optionCount > 1 ? "s" : ""}
          </p>
        )}
      </div>
    </RouteLink>
  );
}

export function ProductPreview({ currentPath, onNavigate, products }) {
  return (
    <section className="section catalog-section">
      <div className="container">
        <div className="section-heading">
          <h2>Nos produits et catégories</h2>
          <p>Un aperçu des familles les plus demandées avant d'entrer dans la boutique complète.</p>
        </div>
        <div className="product-grid product-grid-preview">
          {products.slice(0, 4).map((product) => (
            <ProductCard
              currentPath={currentPath}
              onNavigate={onNavigate}
              product={product}
              key={product.name}
            />
          ))}
        </div>
        <div className="center-action">
          <RouteLink
            className="button button-dark"
            currentPath={currentPath}
            onNavigate={onNavigate}
            path="/boutique"
          >
            Voir toute la boutique
            <ArrowRight size={18} />
          </RouteLink>
        </div>
      </div>
    </section>
  );
}

export function Catalog({
  categories: productCategories,
  currentPath,
  onNavigate,
  products,
  selectedCategory = "",
}) {
  const activeCategory = selectedCategory && productCategories.includes(selectedCategory)
    ? selectedCategory
    : "Toutes";
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState("");
  const catalogProductsPerPage = useCatalogProductsPerPage();

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const activeCategorySlug = slugifyCategory(activeCategory);

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "Toutes" ||
        slugifyCategory(product.category) === activeCategorySlug ||
        slugifyCategory(product.name) === activeCategorySlug;
      const matchesQuery =
        !normalized ||
        `${product.name} ${product.category} ${product.text} ${product.price} ${getProductOptionSearchText(product)}`
          .toLowerCase()
          .includes(normalized);

      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, products, query]);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / catalogProductsPerPage));
  const visiblePage = Math.min(currentPage, totalPages);
  const firstProductIndex = (visiblePage - 1) * catalogProductsPerPage;
  const lastProductIndex = Math.min(
    firstProductIndex + catalogProductsPerPage,
    filteredProducts.length,
  );
  const visibleProducts = filteredProducts.slice(firstProductIndex, lastProductIndex);
  const productCountLabel = `${filteredProducts.length} produit${
    filteredProducts.length > 1 ? "s" : ""
  }`;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, query]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  function showPreviousPage() {
    setCurrentPage((page) => Math.max(page - 1, 1));
  }

  function showNextPage() {
    setCurrentPage((page) => Math.min(page + 1, totalPages));
  }

  return (
    <section className="section catalog-section">
      <div className="container">
        <div className="catalog-head">
          <div>
            <h2>Nos produits et catégories</h2>
            <p>Une sélection claire pour accéder vite aux familles les plus demandées.</p>
          </div>
          <label className="search-field">
            <Search size={20} />
            <span className="sr-only">Rechercher une catégorie</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher..."
            />
          </label>
        </div>
        <div className="catalog-layout">
          <aside className="category-list" aria-label="Catégories">
            <h3>Nos catégories</h3>
            <ul>
              {["Toutes", ...productCategories].map((category) => (
                <li key={category}>
                  <RouteLink
                    className={activeCategory === category ? "is-selected" : ""}
                    currentPath={currentPath}
                    onNavigate={onNavigate}
                    path={category === "Toutes" ? "/boutique" : getCategoryPath(category)}
                  >
                    <ChevronRight size={16} />
                    {category}
                  </RouteLink>
                </li>
              ))}
            </ul>
          </aside>
          <div className="catalog-results">
            <p className="catalog-result-summary" aria-live="polite">
              {filteredProducts.length
                ? `${firstProductIndex + 1}-${lastProductIndex} sur ${productCountLabel}`
                : productCountLabel}
            </p>
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  currentPath={currentPath}
                  onNavigate={onNavigate}
                  product={product}
                  key={product.name}
                />
              ))}
              {!filteredProducts.length && (
                <div className="empty-state">Aucun produit ne correspond à cette recherche.</div>
              )}
            </div>
            {totalPages > 1 && (
              <nav className="catalog-pagination" aria-label="Pagination des produits">
                <button
                  className="button button-dark"
                  type="button"
                  onClick={showPreviousPage}
                  disabled={visiblePage === 1}
                >
                  <ChevronLeft size={18} />
                  Précédent
                </button>
                <span aria-label={`Page ${visiblePage} sur ${totalPages}`}>
                  Page {visiblePage} sur {totalPages}
                </span>
                <button
                  className="button button-dark"
                  type="button"
                  onClick={showNextPage}
                  disabled={visiblePage === totalPages}
                >
                  Suivant
                  <ChevronRight size={18} />
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductDetailPage({ cartItems, currentPath, onAddToCart, onNavigate, product }) {
  const productOptions = Array.isArray(product.options) ? product.options : [];
  const hasOptions = productOptions.length > 0;
  const [selectedOptionSlug, setSelectedOptionSlug] = useState(
    productOptions[0]?.slug || product.slug,
  );
  const [requestedQuantity, setRequestedQuantity] = useState("1");
  const selectedOption = hasOptions
    ? productOptions.find((option) => option.slug === selectedOptionSlug) || productOptions[0]
    : null;
  const selectedImages =
    selectedOption?.images?.length ? selectedOption.images : product.images || [];
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [expandedImageOpen, setExpandedImageOpen] = useState(false);
  const visibleImageIndex = Math.min(activeImageIndex, Math.max(selectedImages.length - 1, 0));
  const activeImage = selectedImages[visibleImageIndex]?.src || product.image;
  const selectedCartSlug = selectedOption?.slug || product.slug;
  const selectedAmount = selectedOption?.amount ?? product.amount;
  const selectedUnitAmount = Number.parseInt(selectedAmount, 10);
  const selectedProductCanBeAdded = selectedUnitAmount > 0;
  const displayedPrice = selectedOption?.price || product.price;
  const displayedPriceWithTax = withTaxLabel(displayedPrice);
  const requestedQuantityNumber = normalizeCartQuantity(requestedQuantity);
  const activeDiscount = getQuantityDiscount(product.quantityDiscounts, requestedQuantityNumber);
  const discountedUnitAmount = getDiscountedUnitAmount(
    selectedUnitAmount,
    requestedQuantityNumber,
    product.quantityDiscounts,
  );
  const totalPrice = selectedProductCanBeAdded
    ? formatEuroWithCentsTtc(discountedUnitAmount * requestedQuantityNumber)
    : displayedPriceWithTax;
  const quantity = cartItems[selectedCartSlug] || 0;

  useEffect(() => {
    setSelectedOptionSlug(productOptions[0]?.slug || product.slug);
  }, [product.slug, productOptions.length]);

  useEffect(() => {
    setRequestedQuantity("1");
  }, [product.slug]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [product.slug, selectedOptionSlug]);

  useEffect(() => {
    if (!expandedImageOpen) return undefined;

    const previousOverflow = document.body.style.overflow;

    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setExpandedImageOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [expandedImageOpen]);

  function updateRequestedQuantity(event) {
    const { value } = event.target;
    if (value === "") {
      setRequestedQuantity("");
      return;
    }

    const nextQuantity = Number.parseInt(value, 10);
    if (!Number.isFinite(nextQuantity)) return;

    setRequestedQuantity(String(Math.min(Math.max(nextQuantity, 1), maxCartQuantity)));
  }

  function normalizeRequestedQuantity() {
    setRequestedQuantity(String(requestedQuantityNumber));
  }

  function addSelectedProductToCart() {
    normalizeRequestedQuantity();
    onAddToCart(selectedCartSlug, requestedQuantityNumber);
  }

  function updateImageZoomOrigin(event) {
    const image = event.currentTarget.querySelector("img");
    const rect = image?.getBoundingClientRect() || event.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(((event.clientX - rect.left) / rect.width) * 100, 0), 100);
    const y = Math.min(Math.max(((event.clientY - rect.top) / rect.height) * 100, 0), 100);

    event.currentTarget.style.setProperty("--zoom-x", `${x}%`);
    event.currentTarget.style.setProperty("--zoom-y", `${y}%`);
  }

  function resetImageZoomOrigin(event) {
    event.currentTarget.style.setProperty("--zoom-x", "50%");
    event.currentTarget.style.setProperty("--zoom-y", "50%");
  }

  return (
    <section className="section product-detail-section">
      <div className="container product-detail-layout">
        <div className="product-detail-gallery">
          <button
            className="product-detail-media"
            type="button"
            aria-label={`Afficher l'image de ${product.name} en grand`}
            onClick={() => setExpandedImageOpen(true)}
            onPointerLeave={resetImageZoomOrigin}
            onPointerMove={updateImageZoomOrigin}
          >
            <img src={activeImage} alt={product.name} />
          </button>
          {selectedImages.length > 1 && (
            <div className="product-detail-thumbnails" aria-label="Photos du produit">
              {selectedImages.map((image, index) => (
                <button
                  className={index === visibleImageIndex ? "is-selected" : ""}
                  type="button"
                  key={`${image.imageUrl || image.imageKey || "image"}-${index}`}
                  onClick={() => setActiveImageIndex(index)}
                  aria-label={`Afficher la photo ${index + 1}`}
                  aria-current={index === visibleImageIndex ? "true" : undefined}
                >
                  <img src={image.src} alt="" />
                </button>
              ))}
            </div>
          )}
          {expandedImageOpen && (
            <div
              className="product-image-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={`Image agrandie de ${product.name}`}
              onClick={() => setExpandedImageOpen(false)}
            >
              <button
                className="product-image-lightbox-close"
                type="button"
                aria-label="Fermer l'image agrandie"
                autoFocus
                onClick={() => setExpandedImageOpen(false)}
              >
                <X size={24} />
              </button>
              <figure
                className="product-image-lightbox-content"
                onClick={(event) => event.stopPropagation()}
              >
                <img src={activeImage} alt={product.name} />
                <figcaption>{product.name}</figcaption>
              </figure>
            </div>
          )}
        </div>
        <div className="product-detail-copy">
          <RouteLink
            className="product-back-link"
            currentPath={currentPath}
            onNavigate={onNavigate}
            path="/boutique"
          >
            <ChevronLeft size={18} />
            Retour à la boutique
          </RouteLink>
          <span className="product-detail-category">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="product-detail-description">{product.text}</p>
          {hasOptions && (
            <div className="product-option-field">
              <span>Modèle</span>
              <StyledSelect
                ariaLabel="Modèle"
                options={productOptions.map((option) => ({
                  label: `${option.label} - ${withTaxLabel(option.price)}`,
                  value: option.slug,
                }))}
                value={selectedCartSlug}
                onChange={setSelectedOptionSlug}
              />
            </div>
          )}
          <p
            className="product-detail-price"
            aria-label={
              hasOptions
                ? `Prix du modèle TTC ${displayedPriceWithTax}`
                : selectedProductCanBeAdded
                  ? `Prix unitaire TTC ${displayedPriceWithTax}`
                  : `Tarif ${displayedPriceWithTax}`
            }
          >
            <span>
              {hasOptions
                ? "Prix du modèle TTC"
                : selectedProductCanBeAdded
                  ? "Prix unitaire TTC"
                  : "Tarif"}
            </span>
            <strong>{displayedPriceWithTax}</strong>
          </p>
          {selectedOption?.bgn && (
            <p className="product-option-note">Prix catalogue : {selectedOption.bgn}</p>
          )}
          {selectedProductCanBeAdded && (
            <div className="product-purchase-panel">
              <label className="product-quantity-field">
                <span>Quantité</span>
                <input
                  aria-describedby="product-total-price"
                  inputMode="numeric"
                  max={maxCartQuantity}
                  min="1"
                  onBlur={normalizeRequestedQuantity}
                  onChange={updateRequestedQuantity}
                  type="number"
                  value={requestedQuantity}
                />
              </label>
              <p className="product-total-price" id="product-total-price" aria-live="polite">
                <span>Total TTC</span>
                <strong>{totalPrice}</strong>
              </p>
              {activeDiscount && (
                <p className="product-discount-note">
                  Remise quantité : -{formatDiscountPercent(activeDiscount.percent)}
                </p>
              )}
              <button
                className="button button-primary product-detail-cart-button"
                type="button"
                onClick={addSelectedProductToCart}
              >
                <ShoppingCart size={18} />
                Ajouter au panier
              </button>
            </div>
          )}
          {!selectedProductCanBeAdded && (
            <div className="product-detail-actions">
              <RouteLink
                className="button button-primary product-detail-cart-button"
                currentPath={currentPath}
                onNavigate={onNavigate}
                path="/contact"
              >
                Demander un devis
                <ArrowRight size={18} />
              </RouteLink>
            </div>
          )}
          {selectedProductCanBeAdded && quantity > 0 && (
            <span className="product-quantity">{quantity} dans le panier</span>
          )}
          <div className="product-detail-meta" aria-label="Informations produit">
            <span>Livraison gratuite incluse</span>
            <span>Prix affichés TTC</span>
            <span>Livraison 3 à 4 semaines</span>
            <span>France, Belgique et Suisse</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function formatDiscountPercent(percent) {
  return Number.isInteger(percent) ? `${percent}%` : `${String(percent).replace(".", ",")}%`;
}

function getProductOptionSearchText(product) {
  if (!Array.isArray(product.options)) return "";

  return product.options
    .map((option) => `${option.label} ${option.price} ${option.bgn}`)
    .join(" ");
}

function useCatalogProductsPerPage() {
  const [productsPerPage, setProductsPerPage] = useState(getCatalogProductsPerPage);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia(compactCatalogMediaQuery);
    const updateProductsPerPage = () => {
      setProductsPerPage(
        mediaQuery.matches ? compactCatalogProductsPerPage : desktopCatalogProductsPerPage,
      );
    };

    updateProductsPerPage();
    mediaQuery.addEventListener("change", updateProductsPerPage);

    return () => {
      mediaQuery.removeEventListener("change", updateProductsPerPage);
    };
  }, []);

  return productsPerPage;
}

function getCatalogProductsPerPage() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return desktopCatalogProductsPerPage;
  }

  return window.matchMedia(compactCatalogMediaQuery).matches
    ? compactCatalogProductsPerPage
    : desktopCatalogProductsPerPage;
}

export function BoutiquePage({
  categories: productCategories,
  currentPath,
  onNavigate,
  products,
  selectedCategory = "",
}) {
  return (
    <Catalog
      categories={productCategories}
      currentPath={currentPath}
      onNavigate={onNavigate}
      products={products}
      selectedCategory={selectedCategory}
    />
  );
}
