import express from "express";

import { listPlugins } from "../lib/pluginRegistry.js";
import { countRawLeads, listLeads } from "../lib/repository.js";

const router = express.Router();

router.get("/summary", async (req, res, next) => {
  try {
    const tenantId = req.user.tenantId;
    const [leads, rawLeads] = await Promise.all([listLeads({ tenantId }), countRawLeads(tenantId)]);

    const sourceBreakdownMap = new Map();

    for (const lead of leads) {
      sourceBreakdownMap.set(lead.sourceName, (sourceBreakdownMap.get(lead.sourceName) || 0) + 1);
    }

    res.json({
      metrics: {
        structuredLeads: leads.length,
        rawLeads,
        integrations: listPlugins().length,
        futureScraperReady: true,
      },
      sourceBreakdown: [...sourceBreakdownMap.entries()].map(([source, count]) => ({
        source,
        count,
      })),
      recentLeads: leads.slice(0, 5),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
