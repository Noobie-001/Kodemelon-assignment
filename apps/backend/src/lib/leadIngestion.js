import { getPlugin, normalizeLead } from "./pluginRegistry.js";
import { createLead, createRawLead } from "./repository.js";

export async function ingestLeadForTenant({ tenant, pluginKey, payload }) {
  const plugin = getPlugin(pluginKey);
  const normalizedLead = normalizeLead(pluginKey, payload);
  const rawLead = await createRawLead({
    tenantId: tenant.id,
    pluginKey,
    payload,
    normalizedLead,
  });

  const lead = await createLead({
    tenantId: tenant.id,
    sourceKey: plugin.key,
    sourceName: plugin.label,
    rawLeadId: rawLead.id,
    name: normalizedLead.name,
    email: normalizedLead.email,
    phone: normalizedLead.phone,
    city: normalizedLead.city,
    propertyType: normalizedLead.propertyType,
    budget: normalizedLead.budget,
    status: normalizedLead.status,
    metadata: normalizedLead.metadata || {},
  });

  return {
    rawLead,
    lead,
    storagePipeline: {
      rawSavedIn: "MongoDB",
      structuredSavedIn: "Supabase",
      futureIntegrationReady: "scraper",
    },
  };
}
