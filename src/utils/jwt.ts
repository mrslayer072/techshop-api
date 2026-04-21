import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env";
import { UnauthorizedError } from "./errors";

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: Role;
}

export interface RefreshTokenPayload {
  userId: string;
}

type AccessExpiry = SignOptions["expiresIn"];
type RefreshExpiry = SignOptions["expiresIn"];

/**
 * Access tokens are short-lived and carry the minimum claims the API needs
 * to authorize a request. Refresh tokens carry only userId — everything
 * else is re-fetched from the DB on refresh so role changes take effect.
 */
export function generateAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY as AccessExpiry,
  });
}

export function generateRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRY as RefreshExpiry,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  } catch {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }
}

/**
 * The refresh-token expiry stored in Prisma. jsonwebtoken parses the string
 * itself but we need the same duration server-side to compute the DB row's
 * `expiresAt` — easiest to just add 7 days here and trust env-validated values.
 */
export function refreshTokenExpiryDate(): Date {
  const d = new Date();
  const raw = env.JWT_REFRESH_EXPIRY;
  const match = /^(\d+)([smhd])$/.exec(raw);
  if (!match) {
    // default 7d if malformed (env validator should already catch this)
    d.setDate(d.getDate() + 7);
    return d;
  }
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const ms =
    unit === "s"
      ? value * 1000
      : unit === "m"
        ? value * 60 * 1000
        : unit === "h"
          ? value * 60 * 60 * 1000
          : value * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + ms);
}
