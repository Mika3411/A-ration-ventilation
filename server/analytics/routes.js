import express from "express";

import { requireAdmin } from "../auth/adminAuth.js";
import { AnalyticsUnavailableError, getAdminAnalytics, recordSiteVisit } from "./service.js";

export function createPublicAnalyticsRouter() {
  const router = express.Router();

  router.post("/analytics/visit", async (request, response) => {
    try {
      await recordSiteVisit(request.body);
      response.status(204).end();
    } catch (error) {
      console.error("Visit tracking failed:", error);
      response.status(204).end();
    }
  });

  return router;
}

export function createAdminAnalyticsRouter() {
  const router = express.Router();

  router.get("/analytics", requireAdmin, async (_request, response) => {
    try {
      const analytics = await getAdminAnalytics();
      response.status(200).json({ analytics });
    } catch (error) {
      if (error instanceof AnalyticsUnavailableError) {
        response.status(503).json({ error: error.message });
        return;
      }

      console.error("Admin analytics lookup failed:", error);
      response.status(500).json({ error: "Impossible de charger les analytics." });
    }
  });

  return router;
}
