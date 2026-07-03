import { defaultShopCategories, defaultShopProducts } from "../products/defaultProducts.js";

export async function seedDefaultShopProducts(pool) {
  for (const product of defaultShopProducts) {
    await pool.query(
      `
        INSERT INTO shop_products (
          slug,
          name,
          category,
          description,
          amount,
          options,
          quantity_discounts,
          image_key,
          image_url,
          image_data,
          images,
          featured,
          active,
          sort_order
        )
        VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10, $11::jsonb, $12, $13, $14)
        ON CONFLICT (slug) DO NOTHING
      `,
      [
        product.slug,
        product.name,
        product.category,
        product.description,
        product.amount,
        JSON.stringify(product.options || []),
        JSON.stringify(product.quantityDiscounts || []),
        product.imageKey,
        product.imageUrl,
        product.imageData || "",
        JSON.stringify(product.images || []),
        product.featured,
        product.active,
        product.sortOrder,
      ],
    );
  }
}

export async function seedDefaultShopCategories(pool) {
  const existingCategories = await pool.query(`
    SELECT COUNT(*)::int AS count
    FROM shop_categories
  `);
  const categoryCount = Number.parseInt(existingCategories.rows[0]?.count, 10) || 0;

  if (categoryCount > 0) return;

  for (const [index, category] of defaultShopCategories.entries()) {
    await pool.query(
      `
        INSERT INTO shop_categories (name, sort_order)
        VALUES ($1, $2)
        ON CONFLICT (name) DO NOTHING
      `,
      [category, (index + 1) * 10],
    );
  }
}

export async function seedMissingProductCategories(pool) {
  await pool.query(`
    INSERT INTO shop_categories (name, sort_order)
    SELECT DISTINCT category, 1000
    FROM shop_products
    WHERE category <> ''
    ON CONFLICT (name) DO NOTHING
  `);
}
