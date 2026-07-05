import express from "express";

import { requireAdmin } from "../auth/adminAuth.js";
import { getAuthenticatedCustomer } from "../auth/customerAuth.js";
import { getAdminOrders, getCustomerOrders, OrdersUnavailableError } from "./service.js";

export function createOrdersRouter() {
  const router = express.Router();

  router.get("/orders", async (request, response) => {
    try {
      const customer = await getAuthenticatedCustomer(request);

      if (!customer) {
        response.status(401).json({ error: "Connexion client requise." });
        return;
      }

      const orders = await getCustomerOrders(customer.id);
      response.status(200).json({ orders });
    } catch (error) {
      console.error("Customer orders lookup failed:", error);
      response.status(500).json({ error: "Impossible de charger les commandes." });
    }
  });

  return router;
}

export function createAdminOrdersRouter() {
  const router = express.Router();

  router.get("/orders", requireAdmin, async (_request, response) => {
    try {
      const orders = await getAdminOrders();
      response.status(200).json({ orders });
    } catch (error) {
      if (error instanceof OrdersUnavailableError) {
        response.status(503).json({ error: error.message });
        return;
      }

      console.error("Admin orders lookup failed:", error);
      response.status(500).json({ error: "Impossible de charger les commandes." });
    }
  });

  return router;
}
