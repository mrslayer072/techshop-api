import { prisma } from "../config/db";
import { comparePassword, hashPassword } from "../utils/password";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors";
import type {
  ChangePasswordInput,
  CreateAddressInput,
  UpdateAddressInput,
  UpdateProfileInput,
} from "../schemas/user.schema";

/**
 * User-owned resources: profile + address book. Every address operation
 * must scope to the calling user's id so customers can never read or
 * mutate someone else's address.
 */

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: input,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });
  return updated;
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found");

  const ok = await comparePassword(input.currentPassword, user.passwordHash);
  if (!ok) throw new UnauthorizedError("رمز عبور فعلی نادرست است");

  const passwordHash = await hashPassword(input.newPassword);

  // Change the hash + revoke every active refresh token so existing
  // sessions are forced to re-authenticate. Same transaction to avoid
  // a window where the password is new but tokens still work.
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

export async function createAddress(userId: string, input: CreateAddressInput) {
  return prisma.$transaction(async (tx) => {
    // If this is marked default, clear default from any other addresses
    // owned by the same user (there can only be one default at a time).
    if (input.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }
    return tx.address.create({
      data: { ...input, userId },
    });
  });
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: UpdateAddressInput,
) {
  // Ownership check first — findFirst scoped to userId prevents IDOR.
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) throw new NotFoundError("آدرس یافت نشد");

  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, NOT: { id: addressId } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({
      where: { id: addressId },
      data: input,
    });
  });
}

export async function deleteAddress(userId: string, addressId: string) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) throw new NotFoundError("آدرس یافت نشد");
  await prisma.address.delete({ where: { id: addressId } });
}

/**
 * Admin-only: list users with a small safe projection. Never include the
 * password hash or any refresh tokens in admin listings.
 */
export async function listUsersForAdmin(page: number, limit: number) {
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.user.count(),
  ]);
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUserForAdmin(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      createdAt: true,
      addresses: true,
      orders: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
  if (!user) throw new NotFoundError("کاربر یافت نشد");
  return user;
}

export async function setUserRole(
  userId: string,
  role: "CUSTOMER" | "ADMIN",
  actingUserId: string,
) {
  // Guard: an admin can't demote themselves — we'd end up with zero admins
  // if they were the last one, and there's no recovery path in the UI.
  if (userId === actingUserId && role !== "ADMIN") {
    throw new ForbiddenError("نمی‌توانید نقش خودتان را تغییر دهید");
  }
  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, email: true, role: true },
  });
}
