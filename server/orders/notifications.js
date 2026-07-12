import { getMailFromAddress, getMailTransport, getMissingMailConfig } from "../email/mailer.js";
import { cleanSingleLine, escapeHtml, formatEuroAmount } from "../helpers.js";
import { claimSellerOrderNotification, releaseSellerOrderNotification } from "./service.js";

const defaultOrderRecipient = "contact@aeration-ventilation.fr";

export async function sendSellerOrderPaidNotification(order, { session = null } = {}) {
  if (!shouldSendSellerOrderNotification(order)) return false;

  const missingConfig = getMissingMailConfig();
  if (missingConfig.length > 0) {
    throw new Error(`Order email configuration missing: ${missingConfig.join(", ")}`);
  }

  const claimedOrder = await claimSellerOrderNotification(getOrderPublicId(order));
  if (!claimedOrder) return false;

  try {
    const customer = getSessionCustomerDetails(session);
    const orderForEmail = {
      ...claimedOrder,
      customerEmail: claimedOrder.customerEmail || customer.email || "",
    };

    await getMailTransport().sendMail({
      from: getMailFromAddress(),
      to: getSellerOrderRecipient(),
      subject: `Commande payée ${orderForEmail.id} - ${getOrderTotalLabel(orderForEmail)}`,
      text: buildSellerOrderPaidEmailText({ order: orderForEmail, customer }),
      html: buildSellerOrderPaidEmailHtml({ order: orderForEmail, customer }),
    });

    return true;
  } catch (error) {
    await releaseSellerOrderNotification(claimedOrder.id);
    throw error;
  }
}

export function getSellerOrderRecipient() {
  return (
    cleanSingleLine(process.env.ORDER_TO, 180) ||
    cleanSingleLine(process.env.CONTACT_TO, 180) ||
    defaultOrderRecipient
  );
}

export function buildSellerOrderPaidEmailText({ order, customer = {} }) {
  const lines = [
    "Nouvelle commande payée",
    "",
    `Commande: ${getOrderPublicId(order) || "Non renseignée"}`,
    `Total TTC: ${getOrderTotalLabel(order)}`,
    `Email client: ${customer.email || order.customerEmail || "Non renseigné"}`,
    "",
    "Client:",
    `Nom: ${customer.name || "Non renseigné"}`,
    `Téléphone: ${customer.phone || "Non renseigné"}`,
  ];

  if (customer.address) {
    lines.push("Adresse:", customer.address);
  }

  lines.push("", "Articles:");

  const items = getOrderItems(order);
  if (items.length === 0) {
    lines.push("Non renseignés");
  } else {
    for (const item of items) {
      lines.push(
        `${item.quantity} x ${item.name || item.slug || "Produit"} - ${formatEuroAmountWithTax(item.lineAmount)}`,
      );
    }
  }

  lines.push("");

  if (order.invoiceUrl) {
    lines.push(`Facture Stripe: ${order.invoiceUrl}`);
  }

  if (order.invoicePdfUrl) {
    lines.push(`PDF facture: ${order.invoicePdfUrl}`);
  }

  if (order.stripeSessionId) {
    lines.push(`Session Stripe: ${order.stripeSessionId}`);
  }

  return lines.filter((line) => line !== null && line !== undefined).join("\n");
}

export function buildSellerOrderPaidEmailHtml({ order, customer = {} }) {
  const items = getOrderItems(order);
  const itemRows = items.length
    ? items
        .map(
          (item) => `
            <tr>
              <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">${safeHtml(
                item.name || item.slug || "Produit",
              )}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;text-align:center;">${safeHtml(
                item.quantity,
              )}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #e6e6e6;text-align:right;">${safeHtml(
                formatEuroAmountWithTax(item.lineAmount),
              )}</td>
            </tr>
          `,
        )
        .join("")
    : `
        <tr>
          <td colspan="3" style="padding:8px 10px;border-bottom:1px solid #e6e6e6;">Non renseignés</td>
        </tr>
      `;

  const invoiceLinks = [
    order.invoiceUrl
      ? `<p><strong>Facture Stripe :</strong> <a href="${safeAttribute(order.invoiceUrl)}">${safeHtml(
          order.invoiceUrl,
        )}</a></p>`
      : "",
    order.invoicePdfUrl
      ? `<p><strong>PDF facture :</strong> <a href="${safeAttribute(order.invoicePdfUrl)}">${safeHtml(
          order.invoicePdfUrl,
        )}</a></p>`
      : "",
  ].join("");

  return `
    <h2>Nouvelle commande payée</h2>
    <p><strong>Commande :</strong> ${safeHtml(getOrderPublicId(order) || "Non renseignée")}</p>
    <p><strong>Total TTC :</strong> ${safeHtml(getOrderTotalLabel(order))}</p>
    <p><strong>Email client :</strong> ${safeHtml(customer.email || order.customerEmail || "Non renseigné")}</p>

    <h3>Client</h3>
    <p><strong>Nom :</strong> ${safeHtml(customer.name || "Non renseigné")}</p>
    <p><strong>Téléphone :</strong> ${safeHtml(customer.phone || "Non renseigné")}</p>
    ${
      customer.address
        ? `<p><strong>Adresse :</strong><br>${safeHtml(customer.address).replace(/\n/g, "<br>")}</p>`
        : ""
    }

    <h3>Articles</h3>
    <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:720px;">
      <thead>
        <tr>
          <th align="left" style="padding:8px 10px;border-bottom:2px solid #222;">Produit</th>
          <th align="center" style="padding:8px 10px;border-bottom:2px solid #222;">Qté</th>
          <th align="right" style="padding:8px 10px;border-bottom:2px solid #222;">Total TTC</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    ${invoiceLinks}
    ${order.stripeSessionId ? `<p><strong>Session Stripe :</strong> ${safeHtml(order.stripeSessionId)}</p>` : ""}
  `;
}

function shouldSendSellerOrderNotification(order) {
  return Boolean(
    getOrderPublicId(order) &&
      !order.sellerNotificationSentAt &&
      (order.paymentStatus === "paid" || order.status === "paid"),
  );
}

function getSessionCustomerDetails(session) {
  const customerDetails = getObject(session?.customer_details);
  const shippingDetails = getObject(session?.shipping_details);
  const billingAddress = getObject(customerDetails.address);
  const shippingAddress = getObject(shippingDetails.address);

  return {
    name: cleanSingleLine(shippingDetails.name, 180) || cleanSingleLine(customerDetails.name, 180),
    email: cleanSingleLine(customerDetails.email, 180),
    phone: cleanSingleLine(customerDetails.phone, 80),
    address: formatAddress(shippingAddress) || formatAddress(billingAddress),
  };
}

function formatAddress(address) {
  if (!address) return "";

  const postalCity = [
    cleanSingleLine(address.postal_code, 40),
    cleanSingleLine(address.city, 120),
  ]
    .filter(Boolean)
    .join(" ");

  return [
    cleanSingleLine(address.line1, 180),
    cleanSingleLine(address.line2, 180),
    postalCity,
    cleanSingleLine(address.state, 120),
    cleanSingleLine(address.country, 80),
  ]
    .filter(Boolean)
    .join("\n");
}

function getObject(value) {
  return value && typeof value === "object" ? value : {};
}

function getOrderPublicId(order) {
  return cleanSingleLine(order?.id || order?.publicId, 140);
}

function getOrderTotalLabel(order) {
  return withTaxLabel(
    cleanSingleLine(order?.total, 80) || formatEuroAmount(Number.parseInt(order?.amountTotal, 10) || 0),
  );
}

function formatEuroAmountWithTax(amount) {
  return withTaxLabel(formatEuroAmount(amount));
}

function withTaxLabel(value) {
  const label = cleanSingleLine(value, 80);
  if (!label || /ttc/i.test(label)) return label;

  return `${label} TTC`;
}

function getOrderItems(order) {
  if (!Array.isArray(order?.items)) return [];

  return order.items.map((item) => {
    const quantity = Math.max(0, Number.parseInt(item.quantity, 10) || 0);
    const lineAmount = getLineAmount(item, quantity);

    return {
      slug: cleanSingleLine(item.slug, 140),
      name: cleanSingleLine(item.name, 180),
      quantity,
      lineAmount,
    };
  });
}

function getLineAmount(item, quantity) {
  const lineTotal = Number.parseInt(item.lineTotal, 10);
  if (Number.isInteger(lineTotal) && lineTotal >= 0) return lineTotal;

  const promoUnitAmount = Number.parseInt(item.promoUnitAmount, 10);
  if (Number.isInteger(promoUnitAmount) && promoUnitAmount >= 0) return promoUnitAmount * quantity;

  const amount = Number.parseInt(item.amount, 10);
  return Number.isInteger(amount) && amount >= 0 ? amount * quantity : 0;
}

function safeHtml(value) {
  return escapeHtml(String(value));
}

function safeAttribute(value) {
  return safeHtml(value);
}
