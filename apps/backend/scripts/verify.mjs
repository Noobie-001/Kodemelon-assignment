import bcrypt from "bcryptjs";

import { ingestLeadForTenant } from "../src/lib/leadIngestion.js";
import { listPlugins } from "../src/lib/pluginRegistry.js";
import {
  countRawLeads,
  deleteLead,
  getAppMode,
  getDemoCredentials,
  getTenantBySlug,
  getUserByEmail,
  initializeRepository,
  listLeads,
} from "../src/lib/repository.js";
import { signToken, verifyToken } from "../src/utils/jwt.js";

await initializeRepository();

const demoCredentials = getDemoCredentials();
const user = await getUserByEmail(demoCredentials.email);
const tenant = await getTenantBySlug(demoCredentials.companySlug);
const passwordMatches = user
  ? await bcrypt.compare(demoCredentials.password, user.passwordHash)
  : false;
const token = signToken({
  userId: user?.id,
  tenantId: tenant?.id,
  email: user?.email,
  role: user?.role,
});
const verifiedToken = verifyToken(token);
const integrations = listPlugins();

if (!tenant || !user || !passwordMatches) {
  throw new Error("Demo auth verification failed");
}

const ingestion = await ingestLeadForTenant({
  tenant,
  pluginKey: "website-form",
  payload: {
    fullName: "Demo Buyer",
    email: "buyer@example.com",
    phone: "+91 9000000000",
    city: "Gurugram",
    budget: 18000000,
    propertyType: "Penthouse",
    notes: "urgent deal",
  },
});

const leads = await listLeads({ tenantId: tenant.id });
const rawLeads = await countRawLeads(tenant.id);
const deletedLead = await deleteLead(tenant.id, ingestion.lead.id);
const leadsAfterDelete = await listLeads({ tenantId: tenant.id });

const report = {
  mode: getAppMode(),
  passwordMatches,
  verifiedTokenTenant: verifiedToken.tenantId,
  integrationCount: integrations.length,
  rawSavedIn: ingestion.storagePipeline.rawSavedIn,
  structuredSavedIn: ingestion.storagePipeline.structuredSavedIn,
  futureIntegrationReady: ingestion.storagePipeline.futureIntegrationReady,
  structuredLeadCount: leads.length,
  rawLeadCount: rawLeads,
  deletedLeadId: deletedLead?.id ?? null,
  structuredLeadCountAfterDelete: leadsAfterDelete.length,
};

console.log(JSON.stringify(report, null, 2));
