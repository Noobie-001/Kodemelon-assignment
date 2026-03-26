import { verifyToken } from "../utils/jwt.js";
import { createHttpError } from "../utils/http.js";

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return next(createHttpError(401, "Missing bearer token"));
  }

  const token = header.replace("Bearer ", "").trim();

  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return next(createHttpError(401, "Invalid or expired token"));
  }
}
