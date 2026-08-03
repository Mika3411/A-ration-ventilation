import { parseDiscountPercent, parseEuroAmountToCents } from "../utils/format.js";

export const adminProductsPerPage = 6;
export const adminProductSortOptions = [
  { value: "manual", label: "Ordre manuel" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "created-desc", label: "Date d'ajout récente" },
  { value: "created-asc", label: "Date d'ajout ancienne" },
  { value: "updated-desc", label: "Dernière modification" },
  { value: "name-asc", label: "Nom A-Z" },
  { value: "category-asc", label: "Catégorie A-Z" },
];
const adminProductCollator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
export const maxAdminImageFileSize = 1 * 1024 * 1024;
export const maxAdminProductImages = 8;
export const adminProductStatusFilters = [
  { value: "active", label: "Actifs" },
  { value: "archived", label: "Archivé" },
];

export const emptyAdminProductForm = {
  name: "",
  category: "Ventilation industrielle",
  amount: "",
  description: "",
  options: [],
  quantityDiscounts: [],
  imageKey: "ductFanYka",
  imageUrl: "",
  imageData: "",
  imagePreview: "",
  imageFileName: "",
  images: [],
  featured: false,
  active: true,
  sortOrder: "0",
};

export function createEmptyAdminProductForm(overrides = {}) {
  return {
    ...emptyAdminProductForm,
    options: [],
    quantityDiscounts: [],
    images: [],
    ...overrides,
  };
}

export function getAdminProductForm(product) {
  if (!product) return createEmptyAdminProductForm();

  const images = getAdminProductImageForm(product.images, product);
  const primaryImage = images[0] || {};

  return {
    name: product.name,
    category: product.category,
    amount: String(product.amount / 100),
    description: product.description || product.text,
    options: getAdminProductOptionForm(product.options),
    quantityDiscounts: getAdminQuantityDiscountForm(product.quantityDiscounts),
    imageKey: primaryImage.imageKey || product.imageKey || "ductFanYka",
    imageUrl: primaryImage.imageUrl || product.imageUrl || "",
    imageData: primaryImage.imageData || product.imageData || "",
    imagePreview: primaryImage.imagePreview || product.image || product.imageData || product.imageUrl || "",
    imageFileName: "",
    images,
    featured: product.featured === true,
    active: product.active !== false,
    sortOrder: String(product.sortOrder || 0),
  };
}

function getAdminQuantityDiscountForm(discounts) {
  if (!Array.isArray(discounts)) return [];

  return discounts.map((discount) => ({
    minQuantity: String(discount.minQuantity || ""),
    percent: String(discount.percent || "").replace(".", ","),
  }));
}

function getAdminProductOptionForm(options) {
  if (!Array.isArray(options)) return [];

  return options.map((option) => ({
    label: option.label || "",
    amount: Number.isInteger(option.amount) ? String(option.amount / 100) : "",
    bgn: option.bgn || "",
    description: option.description || "",
    slug: option.slug || "",
    value: option.value || "",
    images: option.hasCustomImages ? getAdminProductImageForm(option.images) : [],
  }));
}

function getAdminProductImageForm(images, fallbackImage) {
  const sourceImages = Array.isArray(images) && images.length ? images : [fallbackImage].filter(Boolean);

  return sourceImages
    .map((image) => ({
      imageKey: image?.imageKey || "",
      imageUrl: image?.imageUrl || "",
      imageData: image?.imageData || "",
      imagePreview: image?.src || image?.image || image?.imageData || image?.imageUrl || "",
      imageFileName: "",
    }))
    .filter((image) => image.imageKey || image.imageUrl || image.imageData || image.imagePreview);
}

export function createEmptyQuantityDiscountForm() {
  return {
    minQuantity: "",
    percent: "",
  };
}

export function createEmptyProductOptionForm() {
  return {
    label: "",
    amount: "",
    bgn: "",
    description: "",
    slug: "",
    value: "",
    images: [],
  };
}

export function getAdminProductPayload(form) {
  const images = getAdminProductPayloadImages(form.images);
  const primaryImage = images[0] || {
    imageKey: form.imageKey,
    imageUrl: form.imageUrl,
    imageData: form.imageData,
  };

  return {
    name: form.name,
    category: form.category,
    amount: parseEuroAmountToCents(form.amount),
    description: form.description,
    options: form.options.map((option) => ({
      label: option.label,
      amount: parseEuroAmountToCents(option.amount),
      bgn: option.bgn,
      description: option.description,
      slug: option.slug,
      value: option.value,
      images: getAdminProductPayloadImages(option.images),
    })),
    quantityDiscounts: form.quantityDiscounts
      .filter((discount) => String(discount.minQuantity || "").trim() || String(discount.percent || "").trim())
      .map((discount) => ({
        minQuantity: Number.parseInt(discount.minQuantity, 10),
        percent: parseDiscountPercent(discount.percent),
      })),
    imageKey: primaryImage.imageKey || "ductFanYka",
    imageUrl: primaryImage.imageUrl || "",
    imageData: primaryImage.imageData || "",
    images,
    featured: form.featured,
    active: form.active,
    sortOrder: Number.parseInt(form.sortOrder, 10) || 0,
  };
}

function getAdminProductPayloadImages(images) {
  if (!Array.isArray(images)) return [];

  return images
    .slice(0, maxAdminProductImages)
    .map((image) => ({
      imageKey: image?.imageKey || "",
      imageUrl: image?.imageUrl || "",
      imageData: image?.imageData || "",
    }))
    .filter((image) => image.imageKey || image.imageUrl || image.imageData);
}

export function isAdminProductInStatusFilter(product, statusFilter) {
  return statusFilter === "archived" ? product.active === false : product.active !== false;
}

function getAdminProductTimestamp(product, field) {
  const timestamp = new Date(product?.[field]).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function compareAdminProductManualOrder(first, second) {
  return (
    (Number.parseInt(first.sortOrder, 10) || 0) - (Number.parseInt(second.sortOrder, 10) || 0) ||
    adminProductCollator.compare(first.name || "", second.name || "")
  );
}

export function sortAdminProducts(products, sortMode) {
  return [...products].sort((first, second) => {
    switch (sortMode) {
      case "price-asc":
        return first.amount - second.amount || compareAdminProductManualOrder(first, second);
      case "price-desc":
        return second.amount - first.amount || compareAdminProductManualOrder(first, second);
      case "created-desc":
        return (
          getAdminProductTimestamp(second, "createdAt") -
            getAdminProductTimestamp(first, "createdAt") ||
          compareAdminProductManualOrder(first, second)
        );
      case "created-asc":
        return (
          getAdminProductTimestamp(first, "createdAt") -
            getAdminProductTimestamp(second, "createdAt") ||
          compareAdminProductManualOrder(first, second)
        );
      case "updated-desc":
        return (
          getAdminProductTimestamp(second, "updatedAt") -
            getAdminProductTimestamp(first, "updatedAt") ||
          compareAdminProductManualOrder(first, second)
        );
      case "name-asc":
        return adminProductCollator.compare(first.name || "", second.name || "");
      case "category-asc":
        return (
          adminProductCollator.compare(first.category || "", second.category || "") ||
          compareAdminProductManualOrder(first, second)
        );
      default:
        return compareAdminProductManualOrder(first, second);
    }
  });
}
