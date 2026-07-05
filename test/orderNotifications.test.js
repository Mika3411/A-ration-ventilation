import assert from "node:assert/strict";
import test from "node:test";

import {
  buildSellerOrderPaidEmailHtml,
  buildSellerOrderPaidEmailText,
  getSellerOrderRecipient,
} from "../server/orders/notifications.js";

async function withEnv(overrides, callback) {
  const previousValues = new Map(Object.keys(overrides).map((key) => [key, process.env[key]]));

  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return await callback();
  } finally {
    for (const [key, value] of previousValues.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test("getSellerOrderRecipient privilégie ORDER_TO puis CONTACT_TO", async () => {
  await withEnv(
    {
      ORDER_TO: "commandes@example.com",
      CONTACT_TO: "contact@example.com",
    },
    async () => {
      assert.equal(getSellerOrderRecipient(), "commandes@example.com");
    },
  );

  await withEnv(
    {
      ORDER_TO: undefined,
      CONTACT_TO: "contact@example.com",
    },
    async () => {
      assert.equal(getSellerOrderRecipient(), "contact@example.com");
    },
  );
});

test("email vendeur commande payée contient les détails et échappe le HTML", () => {
  const order = {
    id: "order-123",
    customerEmail: "client@example.com",
    total: "184,06 €",
    stripeSessionId: "cs_test_123",
    invoiceUrl: "https://stripe.example/invoice",
    items: [
      {
        slug: "ventilateur-axial-draf",
        name: "Ventilateur <DRAF>",
        quantity: 2,
        lineTotal: 18406,
      },
    ],
  };
  const customer = {
    name: "Jean Client",
    email: "client@example.com",
    phone: "01 02 03 04 05",
    address: "1 rue de Paris\n75000 Paris\nFR",
  };

  const text = buildSellerOrderPaidEmailText({ order, customer });
  const html = buildSellerOrderPaidEmailHtml({ order, customer });

  assert.match(text, /Nouvelle commande payée/);
  assert.match(text, /Commande: order-123/);
  assert.match(text, /2 x Ventilateur <DRAF> - 184,06 €/);
  assert.match(text, /Session Stripe: cs_test_123/);
  assert.match(html, /Ventilateur &lt;DRAF&gt;/);
  assert.equal(html.includes("Ventilateur <DRAF>"), false);
});
