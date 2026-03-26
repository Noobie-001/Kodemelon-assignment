import { createHttpError } from "../utils/http.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

const plugins = [
  {
    key: "website-form",
    label: "Website Form",
    description: "Direct website enquiries from landing pages and property microsites.",
    samplePayload: {
      fullName: "Rhea Kapoor",
      email: "rhea.kapoor@example.com",
      phone: "+91 9876500001",
      city: "Gurugram",
      budget: 12500000,
      propertyType: "3 BHK",
      notes: "Looking to close within 30 days. Urgent follow-up preferred.",
    },
    transform(payload) {
      return {
        name: payload.fullName || payload.name || "Unknown Lead",
        email: payload.email || "",
        phone: payload.phone || "",
        city: payload.city || "",
        propertyType: payload.propertyType || "Apartment",
        budget: toNumber(payload.budget),
        status: "new",
        metadata: {
          storageAutomation: "raw-to-structured",
          intent: "buy",
          campaign: payload.campaign || "landing-page",
          note: payload.notes || "",
        },
      };
    },
  },
  {
    key: "facebook-lead-ads",
    label: "Facebook Lead Ads",
    description: "Paid campaign leads captured from Meta Instant Forms.",
    samplePayload: {
      full_name: "Aarav Mehta",
      email: "aarav.mehta@example.com",
      phone_number: "+91 9812300002",
      location_city: "Noida",
      budget_range: 8000000,
      interested_in: "2 BHK",
      ad_set: "March-investors-campaign",
    },
    transform(payload) {
      return {
        name: payload.full_name || "Facebook Lead",
        email: payload.email || "",
        phone: payload.phone_number || "",
        city: payload.location_city || "",
        propertyType: payload.interested_in || "Apartment",
        budget: toNumber(payload.budget_range),
        status: "new",
        metadata: {
          storageAutomation: "raw-to-structured",
          intent: "buy",
          campaign: payload.ad_set || "meta",
        },
      };
    },
  },
  {
    key: "property-portal",
    label: "Property Portal",
    description: "Marketplace enquiries synced from housing portals and listing aggregators.",
    samplePayload: {
      leadName: "Ishita Singh",
      emailAddress: "ishita.singh@example.com",
      phone: "+91 9898700003",
      preferences: {
        city: "Pune",
        budget: 15000000,
        propertyType: "Villa",
      },
      listingId: "LST-2048",
    },
    transform(payload) {
      return {
        name: payload.leadName || "Portal Lead",
        email: payload.emailAddress || "",
        phone: payload.phone || "",
        city: payload.preferences?.city || "",
        propertyType: payload.preferences?.propertyType || "Apartment",
        budget: toNumber(payload.preferences?.budget),
        status: "new",
        metadata: {
          storageAutomation: "raw-to-structured",
          intent: "buy",
          listingId: payload.listingId || "",
        },
      };
    },
  },
  {
    key: "future-scraper",
    label: "Future Scraper",
    description: "Reserved plugin for a future scraper that can capture leads from external listing sites.",
    samplePayload: {
      leadName: "Future Scraper Lead",
      email: "scraper.lead@example.com",
      phone: "+91 9000000099",
      city: "Bengaluru",
      budget: 9500000,
      propertyType: "2 BHK",
      listingUrl: "https://example.com/listing/99",
    },
    transform(payload) {
      return {
        name: payload.leadName || "Scraper Lead",
        email: payload.email || "",
        phone: payload.phone || "",
        city: payload.city || "",
        propertyType: payload.propertyType || "Apartment",
        budget: toNumber(payload.budget),
        status: "new",
        metadata: {
          storageAutomation: "raw-to-structured",
          sourceType: "scraper",
          listingUrl: payload.listingUrl || "",
        },
      };
    },
  },
];

export const pluginRegistry = Object.fromEntries(
  plugins.map((plugin) => [plugin.key, plugin])
);

export function listPlugins() {
  return plugins.map((plugin) => ({
    key: plugin.key,
    label: plugin.label,
    description: plugin.description,
    samplePayload: plugin.samplePayload,
  }));
}

export function getPlugin(pluginKey) {
  const plugin = pluginRegistry[pluginKey];

  if (!plugin) {
    throw createHttpError(404, `Unknown integration plugin: ${pluginKey}`);
  }

  return plugin;
}

export function normalizeLead(pluginKey, payload) {
  const plugin = getPlugin(pluginKey);
  return plugin.transform(payload);
}
