import cors from "cors";
import express from "express";
import morgan from "morgan";

import env from "./config/env.js";
import { requireAuth } from "./middleware/requireAuth.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import integrationRoutes from "./routes/integrationRoutes.js";
import leadRoutes from "./routes/leadRoutes.js";
import publicIntegrationRoutes from "./routes/publicIntegrationRoutes.js";
import { createHttpError } from "./utils/http.js";
import { getAppMode, getDemoCredentials, getTenantById } from "./lib/repository.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    mode: getAppMode(),
    timestamp: new Date().toISOString(),
    demoCredentials: env.demoMode ? getDemoCredentials() : null,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/public", publicIntegrationRoutes);

app.use(requireAuth);
app.use(async (req, _res, next) => {
  try {
    req.tenant = await getTenantById(req.user.tenantId);
    if (!req.tenant) {
      throw createHttpError(404, "Tenant not found");
    }
    return next();
  } catch (error) {
    return next(error);
  }
});

app.get("/api/session", (req, res) => {
  res.json({
    user: req.user,
    tenant: req.tenant,
  });
});

app.use("/api/dashboard", dashboardRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/integrations", integrationRoutes);

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({
    message: error.message || "Internal server error",
    issues: error.issues || undefined,
  });
});

export default app;
