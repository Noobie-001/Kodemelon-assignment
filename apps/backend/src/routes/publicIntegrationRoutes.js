import express from "express";

import { ingestLeadForTenant } from "../lib/leadIngestion.js";
import { getTenantBySlug } from "../lib/repository.js";
import { createHttpError } from "../utils/http.js";

const router = express.Router();

router.post("/:tenantSlug/integrations/:pluginKey/ingest", async (req, res, next) => {
  try {
    const tenant = await getTenantBySlug(req.params.tenantSlug);

    if (!tenant) {
      throw createHttpError(404, "Tenant not found");
    }

    const result = await ingestLeadForTenant({
      tenant,
      pluginKey: req.params.pluginKey,
      payload: req.body,
    });

    res.status(202).json({
      message: "Lead accepted",
      ...result,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
