import express from "express";

import { z } from "zod";

import { deleteLead, listLeads, updateLead } from "../lib/repository.js";
import { createHttpError } from "../utils/http.js";

const router = express.Router();

const updateLeadSchema = z.object({
  status: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

router.get("/", async (req, res, next) => {
  try {
    const leads = await listLeads({
      tenantId: req.user.tenantId,
      status: req.query.status,
      source: req.query.source,
      search: req.query.search,
    });

    res.json({ leads });
  } catch (error) {
    next(error);
  }
});

router.patch("/:leadId", async (req, res, next) => {
  try {
    const payload = updateLeadSchema.parse(req.body);
    const lead = await updateLead(req.user.tenantId, req.params.leadId, payload);

    if (!lead) {
      throw createHttpError(404, "Lead not found");
    }

    res.json({ lead });
  } catch (error) {
    next(error);
  }
});

router.delete("/:leadId", async (req, res, next) => {
  try {
    const lead = await deleteLead(req.user.tenantId, req.params.leadId);

    if (!lead) {
      throw createHttpError(404, "Lead not found");
    }

    res.json({ lead, message: "Lead deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
