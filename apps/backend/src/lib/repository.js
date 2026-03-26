import { randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";

import env from "../config/env.js";
import { connectMongo, RawLeadModel } from "../config/mongo.js";
import { getSupabaseClient } from "../config/supabase.js";

const demoStore = {
  tenants: [],
  users: [],
  leads: [],
  rawLeads: [],
};

let initialized = false;

const demoCredentials = {
  email: "admin@kodemelon.test",
  password: "Password123!",
  companySlug: "kodemelon",
};

function timestamp() {
  return new Date().toISOString();
}

function normalizeLeadRecord(record) {
  return {
    id: record.id,
    tenantId: record.tenantId ?? record.tenant_id,
    sourceKey: record.sourceKey ?? record.source_key,
    sourceName: record.sourceName ?? record.source_name,
    rawLeadId: record.rawLeadId ?? record.raw_lead_id ?? "",
    name: record.name,
    email: record.email ?? "",
    phone: record.phone ?? "",
    city: record.city ?? "",
    propertyType: record.propertyType ?? record.property_type ?? "",
    budget: Number(record.budget ?? 0),
    status: record.status ?? "new",
    metadata: record.metadata ?? {},
    createdAt: record.createdAt ?? record.created_at,
    updatedAt: record.updatedAt ?? record.updated_at,
  };
}

function normalizeUserRecord(record) {
  if (!record) {
    return null;
  }

  return {
    id: record.id,
    tenantId: record.tenantId ?? record.tenant_id,
    name: record.name,
    email: record.email,
    passwordHash: record.passwordHash ?? record.password_hash,
    role: record.role ?? "admin",
    createdAt: record.createdAt ?? record.created_at,
  };
}

async function createSupabaseRow(table, row) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(table).insert(row).select().single();

  if (error) {
    throw error;
  }

  return data;
}

async function updateSupabaseRow(table, tenantId, id, updates) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(table)
    .update(updates)
    .eq("tenant_id", tenantId)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function deleteSupabaseRow(table, tenantId, id) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(table)
    .delete()
    .eq("tenant_id", tenantId)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function seedDemoStore() {
  if (demoStore.tenants.length) {
    return;
  }

  const tenantId = randomUUID();
  const userId = randomUUID();
  const leadOneId = randomUUID();
  const leadTwoId = randomUUID();
  const leadThreeId = randomUUID();
  const rawOneId = `demo-raw-${randomUUID()}`;
  const rawTwoId = `demo-raw-${randomUUID()}`;
  const rawThreeId = `demo-raw-${randomUUID()}`;

  demoStore.tenants.push({
    id: tenantId,
    name: "KodeMelon",
    slug: demoCredentials.companySlug,
    createdAt: timestamp(),
  });

  demoStore.users.push({
    id: userId,
    tenantId,
    name: "KodeMelon Admin",
    email: demoCredentials.email,
    passwordHash: await bcrypt.hash(demoCredentials.password, 10),
    role: "admin",
    createdAt: timestamp(),
  });

  demoStore.rawLeads.push(
    {
      id: rawOneId,
      tenantId,
      pluginKey: "website-form",
      payload: { fullName: "Rhea Kapoor", city: "Gurugram", budget: 12500000 },
      normalizedLead: { name: "Rhea Kapoor" },
      receivedAt: timestamp(),
    },
    {
      id: rawTwoId,
      tenantId,
      pluginKey: "facebook-lead-ads",
      payload: { full_name: "Aarav Mehta", location_city: "Noida", budget_range: 8000000 },
      normalizedLead: { name: "Aarav Mehta" },
      receivedAt: timestamp(),
    },
    {
      id: rawThreeId,
      tenantId,
      pluginKey: "property-portal",
      payload: { leadName: "Ishita Singh", listingId: "LST-2048" },
      normalizedLead: { name: "Ishita Singh" },
      receivedAt: timestamp(),
    }
  );

  demoStore.leads.push(
    {
      id: leadOneId,
      tenantId,
      sourceKey: "website-form",
      sourceName: "Website Form",
      rawLeadId: rawOneId,
      name: "Rhea Kapoor",
      email: "rhea.kapoor@example.com",
      phone: "+91 9876500001",
      city: "Gurugram",
      propertyType: "3 BHK",
      budget: 12500000,
      status: "new",
      metadata: { storageAutomation: "raw-to-structured" },
      createdAt: timestamp(),
      updatedAt: timestamp(),
    },
    {
      id: leadTwoId,
      tenantId,
      sourceKey: "facebook-lead-ads",
      sourceName: "Facebook Lead Ads",
      rawLeadId: rawTwoId,
      name: "Aarav Mehta",
      email: "aarav.mehta@example.com",
      phone: "+91 9812300002",
      city: "Noida",
      propertyType: "2 BHK",
      budget: 8000000,
      status: "new",
      metadata: { storageAutomation: "raw-to-structured" },
      createdAt: timestamp(),
      updatedAt: timestamp(),
    },
    {
      id: leadThreeId,
      tenantId,
      sourceKey: "property-portal",
      sourceName: "Property Portal",
      rawLeadId: rawThreeId,
      name: "Ishita Singh",
      email: "ishita.singh@example.com",
      phone: "+91 9898700003",
      city: "Pune",
      propertyType: "Villa",
      budget: 15000000,
      status: "new",
      metadata: { storageAutomation: "raw-to-structured" },
      createdAt: timestamp(),
      updatedAt: timestamp(),
    }
  );
}

async function ensureInitialized() {
  if (initialized) {
    return;
  }

  if (env.demoMode) {
    await seedDemoStore();
  } else {
    await connectMongo();
  }

  initialized = true;
}

export async function initializeRepository() {
  await ensureInitialized();
}

export function getAppMode() {
  return env.demoMode ? "demo" : "live";
}

export function getDemoCredentials() {
  return demoCredentials;
}

export async function createTenant({ name, slug }) {
  await ensureInitialized();

  const tenant = {
    id: randomUUID(),
    name,
    slug,
    createdAt: timestamp(),
  };

  if (env.demoMode) {
    demoStore.tenants.push(tenant);
    return tenant;
  }

  const created = await createSupabaseRow("tenants", {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
  });

  return {
    id: created.id,
    name: created.name,
    slug: created.slug,
    createdAt: created.created_at,
  };
}

export async function getTenantBySlug(slug) {
  await ensureInitialized();

  if (env.demoMode) {
    return demoStore.tenants.find((tenant) => tenant.slug === slug) || null;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from("tenants").select("*").eq("slug", slug).maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    createdAt: data.created_at,
  };
}

export async function getTenantById(id) {
  await ensureInitialized();

  if (env.demoMode) {
    return demoStore.tenants.find((tenant) => tenant.id === id) || null;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from("tenants").select("*").eq("id", id).maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    createdAt: data.created_at,
  };
}

export async function createUser({ tenantId, name, email, passwordHash, role = "admin" }) {
  await ensureInitialized();

  const user = {
    id: randomUUID(),
    tenantId,
    name,
    email,
    passwordHash,
    role,
    createdAt: timestamp(),
  };

  if (env.demoMode) {
    demoStore.users.push(user);
    return user;
  }

  const created = await createSupabaseRow("users", {
    id: user.id,
    tenant_id: user.tenantId,
    name: user.name,
    email: user.email,
    password_hash: user.passwordHash,
    role: user.role,
  });

  return normalizeUserRecord(created);
}

export async function getUserByEmail(email) {
  await ensureInitialized();

  if (env.demoMode) {
    return demoStore.users.find((user) => user.email === email) || null;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from("users").select("*").eq("email", email).maybeSingle();

  if (error) {
    throw error;
  }

  return normalizeUserRecord(data);
}

export async function createRawLead({ tenantId, pluginKey, payload, normalizedLead }) {
  await ensureInitialized();

  if (env.demoMode) {
    const rawLead = {
      id: `demo-raw-${randomUUID()}`,
      tenantId,
      pluginKey,
      payload,
      normalizedLead,
      receivedAt: timestamp(),
    };
    demoStore.rawLeads.push(rawLead);
    return rawLead;
  }

  const document = await RawLeadModel.create({
    tenantId,
    pluginKey,
    payload,
    normalizedLead,
    receivedAt: new Date(),
  });

  return {
    id: document._id.toString(),
    tenantId: document.tenantId,
    pluginKey: document.pluginKey,
    payload: document.payload,
    normalizedLead: document.normalizedLead,
    receivedAt: document.receivedAt.toISOString(),
  };
}

export async function countRawLeads(tenantId) {
  await ensureInitialized();

  if (env.demoMode) {
    return demoStore.rawLeads.filter((lead) => lead.tenantId === tenantId).length;
  }

  return RawLeadModel.countDocuments({ tenantId });
}

export async function createLead(leadInput) {
  await ensureInitialized();

  const lead = {
    id: randomUUID(),
    ...leadInput,
    createdAt: timestamp(),
    updatedAt: timestamp(),
  };

  if (env.demoMode) {
    demoStore.leads.push(lead);
    return lead;
  }

  const created = await createSupabaseRow("leads", {
    id: lead.id,
    tenant_id: lead.tenantId,
    source_key: lead.sourceKey,
    source_name: lead.sourceName,
    raw_lead_id: lead.rawLeadId,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    city: lead.city,
    property_type: lead.propertyType,
    budget: lead.budget,
    status: lead.status,
    metadata: lead.metadata,
  });

  return normalizeLeadRecord(created);
}

export async function listLeads({ tenantId, status, source, search } = {}) {
  await ensureInitialized();

  let leads;

  if (env.demoMode) {
    leads = demoStore.leads.filter((lead) => lead.tenantId === tenantId);
  } else {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    leads = data.map(normalizeLeadRecord);
  }

  return leads.filter((lead) => {
    const matchesStatus = status ? lead.status === status : true;
    const matchesSource = source ? lead.sourceKey === source : true;
    const matchesSearch = search
      ? [lead.name, lead.email, lead.phone, lead.city]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(search.toLowerCase()))
      : true;

    return matchesStatus && matchesSource && matchesSearch;
  });
}

export async function updateLead(tenantId, leadId, updates) {
  await ensureInitialized();

  if (env.demoMode) {
    const index = demoStore.leads.findIndex(
      (lead) => lead.id === leadId && lead.tenantId === tenantId
    );

    if (index === -1) {
      return null;
    }

    demoStore.leads[index] = {
      ...demoStore.leads[index],
      ...updates,
      updatedAt: timestamp(),
    };

    return demoStore.leads[index];
  }

  const created = await updateSupabaseRow("leads", tenantId, leadId, {
    ...(updates.status !== undefined ? { status: updates.status } : {}),
    ...(updates.metadata !== undefined ? { metadata: updates.metadata } : {}),
    updated_at: timestamp(),
  });

  return normalizeLeadRecord(created);
}

export async function deleteLead(tenantId, leadId) {
  await ensureInitialized();

  if (env.demoMode) {
    const index = demoStore.leads.findIndex(
      (lead) => lead.id === leadId && lead.tenantId === tenantId
    );

    if (index === -1) {
      return null;
    }

    const [deletedLead] = demoStore.leads.splice(index, 1);
    return deletedLead;
  }

  const deleted = await deleteSupabaseRow("leads", tenantId, leadId);
  return normalizeLeadRecord(deleted);
}
