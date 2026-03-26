import express from "express";

import { z } from "zod";

import { ingestLeadForTenant } from "../lib/leadIngestion.js";
import { listPlugins } from "../lib/pluginRegistry.js";

const router = express.Router();

const payloadSchema = z.object({
  payload: z.record(z.any()),
});

router.get("/", async (req, res, next) => {
  try {
    const tenant = req.tenant;
    const baseUrl = req.protocol + "://" + req.get("host");
    const integrations = listPlugins().map((plugin) => ({
      ...plugin,
      webhookUrl: `${baseUrl}/api/public/${tenant.slug}/integrations/${plugin.key}/ingest`,
    }));

    res.json({ integrations });
  } catch (error) {
    next(error);
  }
});

router.post("/:pluginKey/test", async (req, res, next) => {
  try {
    const { payload } = payloadSchema.parse(req.body);
    const result = await ingestLeadForTenant({
      tenant: req.tenant,
      pluginKey: req.params.pluginKey,
      payload,
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
