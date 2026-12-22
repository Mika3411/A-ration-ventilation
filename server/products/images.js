import crypto from "node:crypto";

// Les photos importées depuis l'administration sont stockées en base sous forme de data URL.
// Les listes de produits ne renvoient jamais ces données : elles donnent l'adresse de chaque
// photo, qui contient l'empreinte de son contenu et peut donc rester en cache sans limite.
const productImagePathPrefix = "/images/produits/";
const productImagePathPattern = /^\/images\/produits\/([a-z0-9-]{1,140})\/([a-f0-9]{32})$/;
const productImageDataPattern = /^data:image\/(png|jpe?g|webp|gif);base64,([a-z0-9+/=]+)$/i;

export function getProductImagePath(slug, imageHash) {
  return imageHash ? `${productImagePathPrefix}${slug}/${imageHash}` : "";
}

export function getProductImageHash(imageData) {
  return imageData ? crypto.createHash("md5").update(imageData).digest("hex") : "";
}

export function parseProductImagePath(value) {
  const match = typeof value === "string" ? value.match(productImagePathPattern) : null;
  return match ? { slug: match[1], imageHash: match[2] } : null;
}

export function isProductImageData(value) {
  return productImageDataPattern.test(value);
}

export function decodeProductImage(imageData) {
  const match = String(imageData || "").match(productImageDataPattern);
  if (!match) return null;

  const format = match[1].toLowerCase();

  return {
    contentType: `image/${format === "jpg" ? "jpeg" : format}`,
    content: Buffer.from(match[2], "base64"),
  };
}

export function replaceImageDataWithPath(image, slug) {
  if (!image.imageData || parseProductImagePath(image.imageData)) return image;

  return { ...image, imageData: getProductImagePath(slug, getProductImageHash(image.imageData)) };
}

function jsonArraySql(expression) {
  return `CASE WHEN jsonb_typeof(${expression}) = 'array' THEN ${expression} ELSE '[]'::jsonb END`;
}

function lightImagesSql(imagesExpression, slugExpression) {
  return `
    COALESCE((
      SELECT jsonb_agg(
        (image.value - 'imageData') || jsonb_build_object(
          'imageData',
          CASE
            WHEN COALESCE(image.value->>'imageData', '') = '' THEN ''
            ELSE '${productImagePathPrefix}' || ${slugExpression} || '/' || md5(image.value->>'imageData')
          END
        )
        ORDER BY image.position
      )
      FROM jsonb_array_elements(${jsonArraySql(imagesExpression)})
        WITH ORDINALITY AS image(value, position)
      WHERE jsonb_typeof(image.value) = 'object'
    ), '[]'::jsonb)`;
}

function optionsSql(optionImagesSql) {
  return `
    COALESCE((
      SELECT jsonb_agg(
        (option.value - 'images') || jsonb_build_object('images', ${optionImagesSql})
        ORDER BY option.position
      )
      FROM jsonb_array_elements(${jsonArraySql("p.options")})
        WITH ORDINALITY AS option(value, position)
      WHERE jsonb_typeof(option.value) = 'object'
    ), '[]'::jsonb)`;
}

const productTextColumnsSql = `
  p.id, p.slug, p.name, p.category, p.description, p.amount, p.quantity_discounts,
  p.image_key, p.image_url, p.featured, p.active, p.sort_order, p.created_at, p.updated_at`;

// Produits complets, chaque photo étant remplacée par son adresse directement par Postgres.
export const productListColumnsSql = `
  ${productTextColumnsSql},
  CASE
    WHEN p.image_data = '' THEN ''
    ELSE '${productImagePathPrefix}' || p.slug || '/' || md5(p.image_data)
  END AS image_data,
  ${lightImagesSql("p.images", "p.slug")} AS images,
  ${optionsSql(lightImagesSql("option.value->'images'", "p.slug"))} AS options`;

// Produits sans aucune photo, pour calculer un panier avec les prix du moment.
export const productPricingColumnsSql = `
  ${productTextColumnsSql},
  '' AS image_data,
  '[]'::jsonb AS images,
  ${optionsSql("'[]'::jsonb")} AS options`;

export const productImageLookupSql = `
  SELECT image.data
  FROM shop_products p
  CROSS JOIN LATERAL (
    SELECT p.image_data AS data
    UNION ALL
    SELECT item.value->>'imageData'
    FROM jsonb_array_elements(${jsonArraySql("p.images")}) AS item(value)
    UNION ALL
    SELECT item.value->>'imageData'
    FROM jsonb_array_elements(${jsonArraySql("p.options")}) AS option(value)
    CROSS JOIN LATERAL jsonb_array_elements(${jsonArraySql("option.value->'images'")}) AS item(value)
  ) AS image
  WHERE p.slug = $1 AND image.data <> '' AND md5(image.data) = $2
  LIMIT 1`;
