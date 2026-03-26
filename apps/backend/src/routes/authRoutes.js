import express from "express";

import bcrypt from "bcryptjs";
import { z } from "zod";

import {
  createTenant,
  createUser,
  getTenantById,
  getTenantBySlug,
  getUserByEmail,
} from "../lib/repository.js";
import { createHttpError } from "../utils/http.js";
import { signToken } from "../utils/jwt.js";
import { slugify } from "../utils/strings.js";

const router = express.Router();

const registerSchema = z.object({
  companyName: z.string().min(2),
  companySlug: z.string().optional(),
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  companySlug: z.string().optional(),
});

function buildAuthPayload(user, tenant) {
  const token = signToken({
    userId: user.id,
    tenantId: tenant.id,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    tenant,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const payload = registerSchema.parse(req.body);
    const companySlug = slugify(payload.companySlug || payload.companyName);

    const [existingTenant, existingUser] = await Promise.all([
      getTenantBySlug(companySlug),
      getUserByEmail(payload.email),
    ]);

    if (existingTenant) {
      throw createHttpError(409, "Company slug already exists");
    }

    if (existingUser) {
      throw createHttpError(409, "Email already exists");
    }

    const tenant = await createTenant({
      name: payload.companyName,
      slug: companySlug,
    });

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const user = await createUser({
      tenantId: tenant.id,
      name: payload.name,
      email: payload.email,
      passwordHash,
    });

    res.status(201).json(buildAuthPayload(user, tenant));
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const payload = loginSchema.parse(req.body);
    const user = await getUserByEmail(payload.email);

    if (!user) {
      throw createHttpError(401, "Invalid email or password");
    }

    const tenant = await getTenantById(user.tenantId);

    if (!tenant) {
      throw createHttpError(404, "Tenant not found");
    }

    if (payload.companySlug && tenant.slug !== payload.companySlug) {
      throw createHttpError(401, "Company slug does not match this account");
    }

    const isMatch = await bcrypt.compare(payload.password, user.passwordHash);

    if (!isMatch) {
      throw createHttpError(401, "Invalid email or password");
    }

    res.json(buildAuthPayload(user, tenant));
  } catch (error) {
    next(error);
  }
});

export default router;
