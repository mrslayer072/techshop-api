import { prisma } from "../config/db";
import { NotFoundError } from "../utils/errors";
import type {
  CreateContactInput,
  ListContactQuery,
} from "../schemas/contact.schema";

/**
 * Contact form = append-only inbox. Anyone can POST; only admins can read
 * or mark messages as read. No delete path intentionally — audit trail.
 */

export async function createContactMessage(input: CreateContactInput) {
  return prisma.contactMessage.create({
    data: { ...input, isRead: false },
    select: { id: true, createdAt: true },
  });
}

export async function listContactMessages(q: ListContactQuery) {
  const where = q.unreadOnly ? { isRead: false } : {};
  const [items, total] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
    prisma.contactMessage.count({ where }),
  ]);
  return {
    items,
    pagination: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.ceil(total / q.limit),
    },
  };
}

export async function markContactRead(messageId: string) {
  const existing = await prisma.contactMessage.findUnique({
    where: { id: messageId },
  });
  if (!existing) throw new NotFoundError("پیام یافت نشد");
  return prisma.contactMessage.update({
    where: { id: messageId },
    data: { isRead: true },
  });
}
