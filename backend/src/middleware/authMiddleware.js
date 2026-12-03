import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { findByIdSafe } from "../repositories/adminRepository.js";
import { COOKIE_NAME } from "../constants/index.js";

const SESSION_CACHE_TTL_MS = 60 * 1000;
const adminSessionCache = new Map();

export function invalidateAdminSessionCache(adminId) {
  if (!adminId) {
    adminSessionCache.clear();
    return;
  }
  adminSessionCache.delete(String(adminId));
}

async function resolveVerifiedAdmin(decoded) {
  const cacheKey = String(decoded.id);
  const now = Date.now();
  const cached = adminSessionCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    if ((decoded.tokenVersion ?? 0) !== (cached.admin.tokenVersion ?? 0)) {
      adminSessionCache.delete(cacheKey);
      return { admin: null, reason: "invalidated" };
    }
    return { admin: cached.admin, reason: null };
  }

  const admin = await findByIdSafe(decoded.id);
  if (!admin) {
    adminSessionCache.delete(cacheKey);
    return { admin: null, reason: "not_found" };
  }

  if ((decoded.tokenVersion ?? 0) !== (admin.tokenVersion ?? 0)) {
    adminSessionCache.delete(cacheKey);
    return { admin: null, reason: "invalidated" };
  }

  const cachedAdmin = {
    _id: admin._id,
    username: admin.username,
    email: admin.email,
    tokenVersion: admin.tokenVersion ?? 0,
  };
  adminSessionCache.set(cacheKey, {
    admin: cachedAdmin,
    expiresAt: now + SESSION_CACHE_TTL_MS,
  });

  return { admin: cachedAdmin, reason: null };
}

function extractToken(req) {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[1].trim().length > 0) {
      return parts[1].trim();
    }
  }

  return null;
}

export const optionalProtect = asyncHandler(async (req, _res, next) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  const token = extractToken(req);
  if (!token) {
    req.admin = null;
    return next();
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      req.admin = null;
      return next();
    }
    throw error;
  }

  if (!decoded?.id) {
    req.admin = null;
    return next();
  }

  const { admin } = await resolveVerifiedAdmin(decoded);
  req.admin = admin;
  return next();
});

export const protect = asyncHandler(async (req, res, next) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  const token = extractToken(req);

  if (!token) {
    throw new AppError("Not authorized — no token provided.", 401);
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (!decoded?.id) {
    throw new AppError("Not authorized — malformed token payload.", 401);
  }

  const { admin, reason } = await resolveVerifiedAdmin(decoded);

  if (reason === "not_found" || !admin) {
    throw new AppError("Not authorized — account not found.", 401);
  }

  if (reason === "invalidated") {
    throw new AppError("Not authorized — session has been invalidated.", 401);
  }

  req.admin = admin;
  next();
});
