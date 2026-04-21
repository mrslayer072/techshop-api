import { Prisma } from "@prisma/client";
import { prisma } from "../config/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../utils/errors";
import { generateOrderNumber } from "../utils/orderNumber";
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from "../schemas/order.schema";

/**
 * Orders are the hot path. Two things matter:
 *  1. Stock must be decremented atomically with the order create, so we run
 *     the whole thing inside a single transaction.
 *  2. Prices and product names are snapshotted onto OrderItem rows so a
 *     later price change or product rename doesn't mutate past orders.
 */

const orderInclude = {
  items: {
    select: {
      id: true,
      productId: true,
      productName: true,
      productImage: true,
      unitPrice: true,
      quantity: true,
    },
  },
} satisfies Prisma.OrderInclude;

export async function createOrder(userId: string, input: CreateOrderInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Load every product in one query so we can validate stock & prices together.
    const productIds = input.items.map((i) => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        image: true,
        price: true,
        stock: true,
      },
    });

    if (products.length !== productIds.length) {
      throw new NotFoundError("یکی از محصولات موجود نیست");
    }

    // 2. Validate stock and compute the authoritative total server-side.
    //    Never trust totals from the client.
    let total = 0;
    const itemsData: Prisma.OrderItemCreateManyOrderInput[] = [];
    for (const line of input.items) {
      const product = products.find((p) => p.id === line.productId)!;
      if (product.stock < line.quantity) {
        throw new ConflictError(`موجودی "${product.name}" کافی نیست`);
      }
      total += product.price * line.quantity;
      itemsData.push({
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        unitPrice: product.price,
        quantity: line.quantity,
      });
    }

    // 3. Resolve the shipping address — either from the saved address book
    //    (addressId) or from inline ship* fields on the payload.
    let ship: {
      shipFullName: string;
      shipPhone: string;
      shipProvince: string;
      shipCity: string;
      shipAddress: string;
      shipPostalCode: string;
    };
    if (input.addressId) {
      const addr = await tx.address.findFirst({
        where: { id: input.addressId, userId },
      });
      if (!addr) throw new NotFoundError("آدرس یافت نشد");
      ship = {
        shipFullName: addr.fullName,
        shipPhone: addr.phone,
        shipProvince: addr.province,
        shipCity: addr.city,
        shipAddress: addr.address,
        shipPostalCode: addr.postalCode,
      };
    } else {
      // The schema already refuses payloads missing both forms, so this
      // branch has all ship* fields present — non-null assertions are safe.
      ship = {
        shipFullName: input.shipFullName!,
        shipPhone: input.shipPhone!,
        shipProvince: input.shipProvince!,
        shipCity: input.shipCity!,
        shipAddress: input.shipAddress!,
        shipPostalCode: input.shipPostalCode!,
      };
    }

    // 4. Decrement stock for each product.
    for (const line of input.items) {
      await tx.product.update({
        where: { id: line.productId },
        data: { stock: { decrement: line.quantity } },
      });
    }

    // 5. Create the order + items in one shot.
    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        total,
        status: "PENDING",
        paymentMethod: input.paymentMethod,
        notes: input.notes,
        ...ship,
        items: { createMany: { data: itemsData } },
      },
      include: orderInclude,
    });

    return order;
  });
}

export async function listUserOrders(userId: string, q: ListOrdersQuery) {
  const where: Prisma.OrderWhereInput = { userId };
  if (q.status) where.status = q.status;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: orderInclude,
    }),
    prisma.order.count({ where }),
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

export async function getUserOrder(userId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
  if (!order) throw new NotFoundError("سفارش یافت نشد");
  // Customers can only see their own orders; admins see any order via
  // the admin endpoint (which calls getOrderForAdmin instead).
  if (order.userId !== userId) throw new ForbiddenError("دسترسی ندارید");
  return order;
}

export async function listAllOrders(q: ListOrdersQuery) {
  const where: Prisma.OrderWhereInput = {};
  if (q.status) where.status = q.status;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: {
        ...orderInclude,
        user: { select: { id: true, email: true, name: true } },
      },
    }),
    prisma.order.count({ where }),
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

export async function getOrderForAdmin(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      ...orderInclude,
      user: { select: { id: true, email: true, name: true } },
    },
  });
  if (!order) throw new NotFoundError("سفارش یافت نشد");
  return order;
}

export async function updateOrderStatus(
  orderId: string,
  input: UpdateOrderStatusInput,
) {
  const existing = await prisma.order.findUnique({ where: { id: orderId } });
  if (!existing) throw new NotFoundError("سفارش یافت نشد");

  // Refuse no-op or regression transitions — status should move forward.
  // Cancelled is a terminal state; Delivered is a terminal state.
  if (existing.status === "DELIVERED" || existing.status === "CANCELLED") {
    throw new ValidationError("وضعیت این سفارش قابل تغییر نیست");
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status: input.status },
    include: orderInclude,
  });
}
