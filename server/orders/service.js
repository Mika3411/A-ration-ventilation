import crypto from "node:crypto";

import { dbPool, ensureDatabaseReady } from "../database.js";
import { cleanSingleLine, formatEuroAmount } from "../helpers.js";
import {
  getDiscountedLineTotal,
  getDiscountedUnitAmount,
  getPromoDiscountedUnitAmount,
  getQuantityDiscount,
  normalizePromoCodeRecord,
} from "../../shared/pricing.js";

export function buildOrderSnapshot(cartItems, promoCode = null) {
  const normalizedPromoCode = normalizePromoCodeRecord(promoCode);
  const items = cartItems.map(({ product, quantity }) => {
    const discount = getQuantityDiscount(product.quantityDiscounts, quantity);
    const unitAmount = getDiscountedUnitAmount(product.amount, quantity, product.quantityDiscounts);
    const promoUnitAmount = normalizedPromoCode
      ? getPromoDiscountedUnitAmount(unitAmount, normalizedPromoCode)
      : unitAmount;
    const lineSubtotal = getDiscountedLineTotal(product.amount, quantity, product.quantityDiscounts);
    const lineTotal = promoUnitAmount * quantity;

    return {
      slug: product.slug,
      name: product.name,
      category: product.category,
      description: product.description,
      amount: product.amount,
      price: product.price,
      quantity,
      discount,
      unitAmount,
      promoUnitAmount,
      lineSubtotal,
      promoDiscountAmount: Math.max(0, lineSubtotal - lineTotal),
      lineTotal,
    };
  });
  const amountSubtotal = items.reduce((total, item) => total + item.lineSubtotal, 0);
  const promoDiscountAmount = items.reduce((total, item) => total + item.promoDiscountAmount, 0);
  const amountTotal = items.reduce((total, item) => total + item.lineTotal, 0);

  return {
    items,
    amountSubtotal,
    promoCode: normalizedPromoCode,
    promoDiscountAmount,
    amountTotal,
  };
}

export async function createPendingOrder({ cartItems, customer, promoCode = null }) {
  const publicId = crypto.randomUUID();
  const { items, amountSubtotal, promoCode: orderPromoCode, promoDiscountAmount, amountTotal } =
    buildOrderSnapshot(cartItems, promoCode);

  if (!dbPool) {
    return {
      publicId,
      amountSubtotal,
      promoCode: orderPromoCode,
      promoDiscountAmount,
      amountTotal,
      items,
      persisted: false,
    };
  }

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      INSERT INTO orders (
        public_id,
        customer_public_id,
        customer_email,
        status,
        payment_status,
        currency,
        amount_total,
        cart_items
      )
      VALUES ($1, $2, $3, 'pending', 'unpaid', 'eur', $4, $5::jsonb)
      RETURNING *
    `,
    [
      publicId,
      customer?.id || null,
      customer?.email || "",
      amountTotal,
      JSON.stringify(items),
    ],
  );

  const order = serializeOrderRow(result.rows[0]);

  return {
    ...order,
    publicId: order.id,
    amountSubtotal,
    promoCode: orderPromoCode,
    promoDiscountAmount,
    persisted: true,
  };
}

export async function attachStripeSessionToOrder(orderPublicId, session) {
  if (!dbPool || !orderPublicId) return null;

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      UPDATE orders
      SET
        stripe_session_id = $1,
        stripe_payment_intent_id = $2,
        stripe_customer_id = $3,
        stripe_metadata = $4::jsonb,
        updated_at = NOW()
      WHERE public_id = $5
      RETURNING *
    `,
    [
      session.id,
      getStripeId(session.payment_intent),
      getStripeId(session.customer),
      JSON.stringify(buildStoredStripeMetadata(session)),
      orderPublicId,
    ],
  );

  return result.rows[0] ? serializeOrderRow(result.rows[0]) : null;
}

export async function attachStripeInvoiceToOrder(invoice, { orderPublicId = "", stripeSessionId = "" } = {}) {
  const invoiceDetails = normalizeStripeInvoiceDetails(invoice);
  if (!dbPool || !invoiceDetails.id) return null;

  const cleanOrderPublicId =
    cleanSingleLine(orderPublicId, 140) || cleanSingleLine(invoiceDetails.metadata.orderId, 140);
  const cleanStripeSessionId =
    cleanSingleLine(stripeSessionId, 180) ||
    cleanSingleLine(invoiceDetails.metadata.checkoutSessionId, 180);

  if (!cleanOrderPublicId && !cleanStripeSessionId) return null;

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      UPDATE orders
      SET
        stripe_invoice_id = $1,
        stripe_invoice_url = COALESCE(NULLIF($2, ''), stripe_invoice_url),
        stripe_invoice_pdf_url = COALESCE(NULLIF($3, ''), stripe_invoice_pdf_url),
        updated_at = NOW()
      WHERE public_id = $4
        OR ($5 <> '' AND stripe_session_id = $5)
      RETURNING *
    `,
    [
      invoiceDetails.id,
      invoiceDetails.url,
      invoiceDetails.pdfUrl,
      cleanOrderPublicId,
      cleanStripeSessionId,
    ],
  );

  return result.rows[0] ? serializeOrderRow(result.rows[0]) : null;
}

export async function completeOrderFromCheckoutSession(session) {
  if (!dbPool) {
    return null;
  }

  await ensureDatabaseReady();

  const metadata = session.metadata || {};
  const publicId = cleanSingleLine(metadata.orderId, 140) || crypto.randomUUID();
  const metadataItems = parseMetadataItems(metadata.orderItems);
  const metadataAmount = Number.parseInt(metadata.amountTotal, 10);
  const amountTotal = Number.isInteger(session.amount_total)
    ? session.amount_total
    : Number.isInteger(metadataAmount)
      ? metadataAmount
      : 0;
  const status = session.payment_status === "paid" ? "paid" : "completed";
  const completedAt = new Date().toISOString();
  const storedStripeMetadata = buildStoredStripeMetadata(session, metadata);

  const updatedByPublicId = await dbPool.query(
    `
      UPDATE orders
      SET
        customer_email = COALESCE(NULLIF($1, ''), customer_email),
        stripe_session_id = $2,
        stripe_payment_intent_id = $3,
        stripe_customer_id = $4,
        status = $5,
        payment_status = $6,
        currency = $7,
        amount_total = $8,
        stripe_metadata = $9::jsonb,
        updated_at = NOW(),
        completed_at = COALESCE(completed_at, $10)
      WHERE public_id = $11
      RETURNING *
    `,
    [
      getSessionCustomerEmail(session, metadata),
      session.id,
      getStripeId(session.payment_intent),
      getStripeId(session.customer),
      status,
      session.payment_status || "",
      session.currency || "eur",
      amountTotal,
      JSON.stringify(storedStripeMetadata),
      completedAt,
      publicId,
    ],
  );

  if (updatedByPublicId.rows[0]) {
    return serializeOrderRow(updatedByPublicId.rows[0]);
  }

  const result = await dbPool.query(
    `
      INSERT INTO orders (
        public_id,
        customer_public_id,
        customer_email,
        stripe_session_id,
        stripe_payment_intent_id,
        stripe_customer_id,
        status,
        payment_status,
        currency,
        amount_total,
        cart_items,
        stripe_metadata,
        completed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13)
      ON CONFLICT (stripe_session_id) DO UPDATE
      SET
        customer_email = COALESCE(NULLIF(EXCLUDED.customer_email, ''), orders.customer_email),
        stripe_payment_intent_id = EXCLUDED.stripe_payment_intent_id,
        stripe_customer_id = EXCLUDED.stripe_customer_id,
        status = EXCLUDED.status,
        payment_status = EXCLUDED.payment_status,
        currency = EXCLUDED.currency,
        amount_total = EXCLUDED.amount_total,
        stripe_metadata = EXCLUDED.stripe_metadata,
        updated_at = NOW(),
        completed_at = COALESCE(orders.completed_at, EXCLUDED.completed_at)
      RETURNING *
    `,
    [
      publicId,
      cleanSingleLine(metadata.customerId, 140) || null,
      getSessionCustomerEmail(session, metadata),
      session.id,
      getStripeId(session.payment_intent),
      getStripeId(session.customer),
      status,
      session.payment_status || "",
      session.currency || "eur",
      amountTotal,
      JSON.stringify(metadataItems),
      JSON.stringify(storedStripeMetadata),
      completedAt,
    ],
  );

  return serializeOrderRow(result.rows[0]);
}

export async function claimSellerOrderNotification(orderPublicId) {
  if (!dbPool || !orderPublicId) return null;

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      UPDATE orders
      SET
        seller_notification_sent_at = NOW(),
        updated_at = NOW()
      WHERE public_id = $1
        AND seller_notification_sent_at IS NULL
        AND payment_status = 'paid'
      RETURNING *
    `,
    [orderPublicId],
  );

  return result.rows[0] ? serializeOrderRow(result.rows[0]) : null;
}

export async function releaseSellerOrderNotification(orderPublicId) {
  if (!dbPool || !orderPublicId) return null;

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      UPDATE orders
      SET
        seller_notification_sent_at = NULL,
        updated_at = NOW()
      WHERE public_id = $1
      RETURNING *
    `,
    [orderPublicId],
  );

  return result.rows[0] ? serializeOrderRow(result.rows[0]) : null;
}

export async function getCustomerOrders(customerPublicId) {
  if (!dbPool || !customerPublicId) return [];

  await ensureDatabaseReady();
  const result = await dbPool.query(
    `
      SELECT *
      FROM orders
      WHERE customer_public_id = $1
      ORDER BY created_at DESC
      LIMIT 25
    `,
    [customerPublicId],
  );

  return result.rows.map(serializeOrderRow);
}

export class OrdersUnavailableError extends Error {}

export async function getAdminOrders() {
  await ensureOrdersDatabase();

  const result = await dbPool.query(`
    SELECT
      order_row.*,
      account.first_name AS account_first_name,
      account.last_name AS account_last_name,
      account.company AS account_company,
      account.phone AS account_phone,
      account.email AS account_email
    FROM orders order_row
    LEFT JOIN customer_accounts account
      ON account.public_id = order_row.customer_public_id
    ORDER BY order_row.created_at DESC
  `);

  return result.rows.map(serializeAdminOrderRow);
}

export function buildStripeOrderMetadata({ order, customer }) {
  const cart = order.items.map((item) => `${item.slug}:${item.quantity}`).join(",");
  const orderItems = JSON.stringify(
    order.items.map((item) => ({
      s: item.slug,
      n: item.name,
      q: item.quantity,
      a: item.amount,
      t: item.lineTotal,
    })),
  );

  return {
    orderId: order.publicId || order.id,
    customerId: customer?.id || "",
    customerEmail: customer?.email || "",
    cart: cart.length <= 500 ? cart : "",
    amountSubtotal: String(order.amountSubtotal || order.amountTotal || 0),
    promoCode: order.promoCode?.code || "",
    promoDiscountPercent: order.promoCode ? String(order.promoCode.percent) : "",
    promoDiscountAmount: String(order.promoDiscountAmount || 0),
    amountTotal: String(order.amountTotal),
    orderItems: orderItems.length <= 500 ? orderItems : "",
  };
}

function parseMetadataItems(value) {
  if (!value || typeof value !== "string") return [];

  try {
    const items = JSON.parse(value);
    if (!Array.isArray(items)) return [];

    return items
      .map((item) => ({
        slug: cleanSingleLine(item.s || item.slug, 140),
        name: cleanSingleLine(item.n || item.name, 180),
        quantity: Number.parseInt(item.q ?? item.quantity, 10) || 0,
        amount: Number.parseInt(item.a ?? item.amount, 10) || 0,
        lineTotal: Number.parseInt(item.t ?? item.lineTotal, 10) || 0,
      }))
      .filter((item) => item.slug && item.quantity > 0);
  } catch {
    return [];
  }
}

function getSessionCustomerEmail(session, metadata) {
  return (
    cleanSingleLine(session.customer_details?.email, 180) ||
    cleanSingleLine(metadata.customerEmail, 180) ||
    ""
  );
}

function getStripeId(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.id || "";
}

function buildStoredStripeMetadata(session, metadata = session?.metadata || {}) {
  const storedMetadata = metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? { ...metadata }
    : {};
  const checkout = normalizeCheckoutDetails(session);

  if (hasObjectValues(checkout)) {
    storedMetadata.checkout = checkout;
  }

  return storedMetadata;
}

function normalizeCheckoutDetails(session) {
  const customerDetails = getPlainObject(session?.customer_details);
  const shippingDetails = getPlainObject(session?.shipping_details);
  const customer = compactObject({
    name: cleanSingleLine(customerDetails.name, 180),
    email: cleanSingleLine(customerDetails.email, 180),
    phone: cleanSingleLine(customerDetails.phone, 80),
    address: normalizeAddressDetails(customerDetails.address),
  });
  const shipping = compactObject({
    name: cleanSingleLine(shippingDetails.name, 180),
    address: normalizeAddressDetails(shippingDetails.address),
  });

  return compactObject({
    customer,
    shipping,
  });
}

function normalizeStripeInvoiceDetails(invoice) {
  const invoiceObject = invoice && typeof invoice === "object" ? invoice : {};

  return {
    id: getStripeId(invoice),
    url: cleanSingleLine(invoiceObject.hosted_invoice_url, 500),
    pdfUrl: cleanSingleLine(invoiceObject.invoice_pdf, 500),
    metadata: invoiceObject.metadata && typeof invoiceObject.metadata === "object"
      ? invoiceObject.metadata
      : {},
  };
}

function getPlainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function compactObject(value) {
  const entries = Object.entries(value).filter(([, entryValue]) => {
    if (!entryValue) return false;
    if (typeof entryValue === "object") return hasObjectValues(entryValue);
    return true;
  });

  return Object.fromEntries(entries);
}

function hasObjectValues(value) {
  return Object.values(getPlainObject(value)).some((entryValue) => {
    if (!entryValue) return false;
    if (typeof entryValue === "object") return hasObjectValues(entryValue);
    return true;
  });
}

function normalizeAddressDetails(address) {
  const addressObject = getPlainObject(address);
  const normalizedAddress = compactObject({
    line1: cleanSingleLine(addressObject.line1, 180),
    line2: cleanSingleLine(addressObject.line2, 180),
    postalCode: cleanSingleLine(addressObject.postalCode || addressObject.postal_code, 40),
    city: cleanSingleLine(addressObject.city, 120),
    state: cleanSingleLine(addressObject.state, 120),
    country: cleanSingleLine(addressObject.country, 80),
  });

  return hasObjectValues(normalizedAddress) ? normalizedAddress : null;
}

async function ensureOrdersDatabase() {
  if (!dbPool) {
    throw new OrdersUnavailableError(
      "La gestion des commandes nécessite DATABASE_URL sur Render Postgres.",
    );
  }

  await ensureDatabaseReady();
}

function serializeOrderRow(row) {
  const amountTotal = Number.parseInt(row.amount_total, 10) || 0;

  return {
    id: row.public_id,
    customerId: row.customer_public_id || "",
    customerEmail: row.customer_email || "",
    stripeSessionId: row.stripe_session_id || "",
    stripeInvoiceId: row.stripe_invoice_id || "",
    invoiceUrl: row.stripe_invoice_url || "",
    invoicePdfUrl: row.stripe_invoice_pdf_url || "",
    status: row.status,
    paymentStatus: row.payment_status,
    currency: row.currency,
    amountTotal,
    total: formatEuroAmount(amountTotal),
    items: Array.isArray(row.cart_items) ? row.cart_items : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
    sellerNotificationSentAt: row.seller_notification_sent_at,
  };
}

function serializeAdminOrderRow(row) {
  const order = serializeOrderRow(row);
  const firstName = row.account_first_name || "";
  const lastName = row.account_last_name || "";
  const stripeMetadata = getPlainObject(row.stripe_metadata);
  const checkout = getPlainObject(stripeMetadata.checkout);
  const checkoutCustomer = getPlainObject(checkout.customer);
  const checkoutShipping = getPlainObject(checkout.shipping);
  const customerName =
    cleanSingleLine(checkoutShipping.name, 180) ||
    cleanSingleLine(checkoutCustomer.name, 180) ||
    [firstName, lastName].filter(Boolean).join(" ");

  return {
    ...order,
    customerId: row.customer_public_id || "",
    customerEmail:
      row.customer_email ||
      cleanSingleLine(checkoutCustomer.email, 180) ||
      row.account_email ||
      "",
    customerName,
    customerCompany: row.account_company || "",
    customerPhone: cleanSingleLine(checkoutCustomer.phone, 80) || row.account_phone || "",
    shippingName: cleanSingleLine(checkoutShipping.name, 180),
    shippingAddress: formatAddress(normalizeAddressDetails(checkoutShipping.address)),
  };
}

function formatAddress(address) {
  if (!address) return "";

  const postalCity = [address.postalCode, address.city].filter(Boolean).join(" ");

  return [address.line1, address.line2, postalCity, address.state, address.country]
    .filter(Boolean)
    .join("\n");
}
