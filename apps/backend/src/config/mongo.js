import mongoose from "mongoose";

import env from "./env.js";

const rawLeadSchema = new mongoose.Schema(
  {
    tenantId: { type: String, required: true, index: true },
    pluginKey: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    normalizedLead: { type: mongoose.Schema.Types.Mixed, required: true },
    receivedAt: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
  }
);

export const RawLeadModel =
  mongoose.models.RawLead || mongoose.model("RawLead", rawLeadSchema);

let connectionPromise;

export async function connectMongo() {
  if (env.demoMode) {
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(env.mongodbUri, {
      dbName: "kodemelon_crm",
    });
  }

  return connectionPromise;
}
