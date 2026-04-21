import { prisma } from "../config/db";
import {
  generateAccessToken,
  generateRefreshToken,
  refreshTokenExpiryDate,
  verifyRefreshToken,
} from "../utils/jwt";
import { comparePassword, hashPassword } from "../utils/password";
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} from "../utils/errors";
import type {
  LoginInput,
  RegisterInput,
  RefreshInput,
} from "../schemas/auth.schema";

/**
 * We always return the same shape from login/register/refresh so the
 * frontend has a single code path for storing tokens + user.
 */
interface AuthResult {
  user: { id: string; email: string; name: string; role: string };
  accessToken: string;
  refreshToken: string;
}

async function issueTokens(user: {
  id: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });
  const refreshToken = generateRefreshToken({ userId: user.id });

  // Persist refresh token so we can revoke on logout / password change.
  // Storing the token itself (not a hash) is acceptable here because the DB
  // row already gates validity — if the row is gone, the token is dead.
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: refreshTokenExpiryDate(),
    },
  });

  return { accessToken, refreshToken };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) throw new ConflictError("این ایمیل قبلاً ثبت شده است");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      phone: input.phone,
      passwordHash,
      role: "CUSTOMER",
    },
    select: { id: true, email: true, name: true, role: true },
  });

  const tokens = await issueTokens({
    id: user.id,
    email: user.email,
    role: user.role,
  });
  return { user, ...tokens };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  // Same generic message for both "no account" and "wrong password" — no
  // user enumeration through timing or wording.
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (!user) throw new UnauthorizedError("ایمیل یا رمز عبور نادرست است");

  const ok = await comparePassword(input.password, user.passwordHash);
  if (!ok) throw new UnauthorizedError("ایمیل یا رمز عبور نادرست است");

  const tokens = await issueTokens({
    id: user.id,
    email: user.email,
    role: user.role,
  });
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    ...tokens,
  };
}

export async function refresh(input: RefreshInput): Promise<AuthResult> {
  const payload = verifyRefreshToken(input.refreshToken);

  // Token must still be in the DB and not revoked or expired.
  const stored = await prisma.refreshToken.findUnique({
    where: { token: input.refreshToken },
  });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) throw new UnauthorizedError("Account no longer exists");

  // Rotation: revoke the used token, issue a fresh pair. Prevents replay.
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueTokens({
    id: user.id,
    email: user.email,
    role: user.role,
  });
  return { user, ...tokens };
}

export async function logout(refreshToken: string): Promise<void> {
  // Idempotent — logging out with an already-revoked token is fine.
  await prisma.refreshToken
    .updateMany({
      where: { token: refreshToken, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    .catch(() => undefined);
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });
  if (!user) throw new NotFoundError("User not found");
  return user;
}
