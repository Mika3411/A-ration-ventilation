import { dbPool, ensureDatabaseReady } from "../database.js";
import { cleanSingleLine, formatEuroAmount } from "../helpers.js";

export class AnalyticsUnavailableError extends Error {}

export async function recordSiteVisit(visitInput) {
  if (!dbPool) return false;

  const visit = normalizeVisitInput(visitInput);
  if (!visit.visitSessionId || isAdminPath(visit.path)) return false;

  await ensureDatabaseReady();
  await dbPool.query(
    `
      INSERT INTO site_visits (visit_session_id, path, referrer)
      VALUES ($1, $2, $3)
    `,
    [visit.visitSessionId, visit.path, visit.referrer],
  );

  return true;
}

export async function getAdminAnalytics() {
  await ensureAnalyticsDatabase();

  const [summaryResult, dailySalesResult, topProductsResult, categorySalesResult] =
    await Promise.all([
      dbPool.query(`
        SELECT
          COUNT(order_row.id)::int AS order_count,
          COUNT(order_row.id) FILTER (WHERE order_row.payment_status = 'paid')::int AS paid_order_count,
          COALESCE(SUM(order_row.amount_total) FILTER (WHERE order_row.payment_status = 'paid'), 0)::int AS revenue_total,
          COALESCE(AVG(order_row.amount_total) FILTER (WHERE order_row.payment_status = 'paid'), 0)::int AS average_order_value,
          COUNT(order_row.id) FILTER (
            WHERE order_row.payment_status = 'paid'
              AND COALESCE(order_row.completed_at, order_row.created_at) >= NOW() - INTERVAL '30 days'
          )::int AS paid_orders_30_days,
          COALESCE(SUM(order_row.amount_total) FILTER (
            WHERE order_row.payment_status = 'paid'
              AND COALESCE(order_row.completed_at, order_row.created_at) >= NOW() - INTERVAL '30 days'
          ), 0)::int AS revenue_30_days,
          COUNT(order_row.id) FILTER (
            WHERE order_row.payment_status = 'paid'
              AND order_row.seller_notification_sent_at IS NULL
          )::int AS pending_notification_count,
          (SELECT COUNT(*)::int FROM customer_accounts) AS member_count,
          (SELECT COUNT(*)::int FROM customer_accounts WHERE created_at >= NOW() - INTERVAL '30 days') AS new_members_30_days,
          (SELECT COUNT(*)::int FROM shop_products) AS product_count,
          (SELECT COUNT(*)::int FROM shop_products WHERE active = TRUE) AS active_product_count,
          (SELECT COUNT(DISTINCT visit_session_id)::int FROM site_visits) AS visit_count,
          (SELECT COUNT(DISTINCT visit_session_id)::int FROM site_visits WHERE created_at >= NOW() - INTERVAL '30 days') AS visit_count_30_days,
          (SELECT COUNT(*)::int FROM site_visits) AS page_view_count,
          (SELECT COUNT(*)::int FROM site_visits WHERE created_at >= NOW() - INTERVAL '30 days') AS page_view_count_30_days
        FROM orders order_row
      `),
      dbPool.query(`
        WITH days AS (
          SELECT generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day')::date AS day
        )
        SELECT
          days.day::text AS date,
          COUNT(order_row.id)::int AS order_count,
          COALESCE(SUM(order_row.amount_total), 0)::int AS revenue
        FROM days
        LEFT JOIN orders order_row
          ON order_row.payment_status = 'paid'
          AND COALESCE(order_row.completed_at, order_row.created_at)::date = days.day
        GROUP BY days.day
        ORDER BY days.day ASC
      `),
      dbPool.query(`
        SELECT
          COALESCE(NULLIF(item.value->>'slug', ''), 'produit') AS slug,
          COALESCE(NULLIF(item.value->>'name', ''), NULLIF(item.value->>'slug', ''), 'Produit') AS name,
          COALESCE(NULLIF(item.value->>'category', ''), 'Sans catégorie') AS category,
          SUM(metrics.quantity)::int AS quantity,
          SUM(metrics.revenue)::int AS revenue
        FROM orders order_row
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(order_row.cart_items) = 'array' THEN order_row.cart_items
            ELSE '[]'::jsonb
          END
        ) AS item(value)
        CROSS JOIN LATERAL (
          SELECT
            CASE
              WHEN item.value->>'quantity' ~ '^[0-9]+$' THEN (item.value->>'quantity')::int
              ELSE 0
            END AS quantity,
            CASE
              WHEN item.value->>'lineTotal' ~ '^[0-9]+$' THEN (item.value->>'lineTotal')::int
              WHEN item.value->>'amount' ~ '^[0-9]+$' AND item.value->>'quantity' ~ '^[0-9]+$'
                THEN (item.value->>'amount')::int * (item.value->>'quantity')::int
              ELSE 0
            END AS revenue
        ) AS metrics
        WHERE order_row.payment_status = 'paid'
        GROUP BY slug, name, category
        ORDER BY revenue DESC, quantity DESC, name ASC
        LIMIT 6
      `),
      dbPool.query(`
        SELECT
          COALESCE(NULLIF(item.value->>'category', ''), 'Sans catégorie') AS category,
          SUM(metrics.quantity)::int AS quantity,
          SUM(metrics.revenue)::int AS revenue
        FROM orders order_row
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(order_row.cart_items) = 'array' THEN order_row.cart_items
            ELSE '[]'::jsonb
          END
        ) AS item(value)
        CROSS JOIN LATERAL (
          SELECT
            CASE
              WHEN item.value->>'quantity' ~ '^[0-9]+$' THEN (item.value->>'quantity')::int
              ELSE 0
            END AS quantity,
            CASE
              WHEN item.value->>'lineTotal' ~ '^[0-9]+$' THEN (item.value->>'lineTotal')::int
              WHEN item.value->>'amount' ~ '^[0-9]+$' AND item.value->>'quantity' ~ '^[0-9]+$'
                THEN (item.value->>'amount')::int * (item.value->>'quantity')::int
              ELSE 0
            END AS revenue
        ) AS metrics
        WHERE order_row.payment_status = 'paid'
        GROUP BY category
        ORDER BY revenue DESC, quantity DESC, category ASC
        LIMIT 6
      `),
    ]);

  return {
    summary: serializeSummaryRow(summaryResult.rows[0]),
    dailySales: dailySalesResult.rows.map(serializeDailySalesRow),
    topProducts: topProductsResult.rows.map(serializeSalesBreakdownRow),
    categorySales: categorySalesResult.rows.map(serializeCategorySalesRow),
  };
}

async function ensureAnalyticsDatabase() {
  if (!dbPool) {
    throw new AnalyticsUnavailableError(
      "Les analytics nécessitent DATABASE_URL sur Render Postgres.",
    );
  }

  await ensureDatabaseReady();
}

function serializeSummaryRow(row = {}) {
  const revenueTotal = parseAmount(row.revenue_total);
  const revenue30Days = parseAmount(row.revenue_30_days);
  const averageOrderValue = parseAmount(row.average_order_value);

  return {
    orderCount: parseCount(row.order_count),
    paidOrderCount: parseCount(row.paid_order_count),
    revenueTotal,
    revenueTotalLabel: formatEuroAmount(revenueTotal),
    averageOrderValue,
    averageOrderValueLabel: formatEuroAmount(averageOrderValue),
    paidOrders30Days: parseCount(row.paid_orders_30_days),
    revenue30Days,
    revenue30DaysLabel: formatEuroAmount(revenue30Days),
    pendingNotificationCount: parseCount(row.pending_notification_count),
    memberCount: parseCount(row.member_count),
    newMembers30Days: parseCount(row.new_members_30_days),
    productCount: parseCount(row.product_count),
    activeProductCount: parseCount(row.active_product_count),
    visitCount: parseCount(row.visit_count),
    visitCount30Days: parseCount(row.visit_count_30_days),
    pageViewCount: parseCount(row.page_view_count),
    pageViewCount30Days: parseCount(row.page_view_count_30_days),
  };
}

function serializeDailySalesRow(row) {
  const revenue = parseAmount(row.revenue);

  return {
    date: row.date,
    orderCount: parseCount(row.order_count),
    revenue,
    revenueLabel: formatEuroAmount(revenue),
  };
}

function serializeSalesBreakdownRow(row) {
  const revenue = parseAmount(row.revenue);

  return {
    slug: row.slug || "",
    name: row.name || "Produit",
    category: row.category || "Sans catégorie",
    quantity: parseCount(row.quantity),
    revenue,
    revenueLabel: formatEuroAmount(revenue),
  };
}

function serializeCategorySalesRow(row) {
  const revenue = parseAmount(row.revenue);

  return {
    category: row.category || "Sans catégorie",
    quantity: parseCount(row.quantity),
    revenue,
    revenueLabel: formatEuroAmount(revenue),
  };
}

function parseAmount(value) {
  const amount = Number.parseInt(value, 10);
  return Number.isInteger(amount) ? amount : 0;
}

function parseCount(value) {
  const count = Number.parseInt(value, 10);
  return Number.isInteger(count) ? count : 0;
}

function normalizeVisitInput(input) {
  const path = normalizeVisitPath(input?.path);

  return {
    visitSessionId: cleanSingleLine(input?.visitSessionId, 80),
    path,
    referrer: cleanSingleLine(input?.referrer, 500),
  };
}

function normalizeVisitPath(value) {
  const path = cleanSingleLine(value, 240);
  if (!path || !path.startsWith("/")) return "/";

  return path;
}

function isAdminPath(path) {
  return path === "/admin" || path.startsWith("/admin/");
}
