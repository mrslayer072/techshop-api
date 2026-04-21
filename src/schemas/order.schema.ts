import { z } from "zod";

/**
 * Orders denormalize the shipping address at creation time (so later edits
 * to the customer's address book don't retroactively alter historical
 * orders). The frontend can either send a saved `addressId` or pass the
 * full ship* fields inline — the service resolves `addressId` into fields.
 */

const phoneSchema = z
  .string()
  .trim()
  .regex(/^09\d{9}$/, "شماره موبایل نامعتبر است");

const shipFieldsSchema = z.object({
  shipFullName: z.string().trim().min(2).max(120),
  shipPhone: phoneSchema,
  shipProvince: z.string().trim().min(2).max(80),
  shipCity: z.string().trim().min(2).max(80),
  shipAddress: z.string().trim().min(5).max(500),
  shipPostalCode: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "کد پستی باید ۱۰ رقم باشد"),
});

const orderItemSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.number().int().positive().max(99),
});

export const createOrderSchema = z
  .object({
    items: z.array(orderItemSchema).min(1, "سبد خرید خالی است"),
    addressId: z.string().cuid().optional(),
    paymentMethod: z.enum(["ONLINE", "CASH_ON_DELIVERY"]),
    notes: z.string().trim().max(1000).optional(),
  })
  .and(shipFieldsSchema.partial())
  .refine(
    // Either a saved address OR a complete inline ship* block is required.
    (data) => {
      if (data.addressId) return true;
      return !!(
        data.shipFullName &&
        data.shipPhone &&
        data.shipProvince &&
        data.shipCity &&
        data.shipAddress &&
        data.shipPostalCode
      );
    },
    { message: "اطلاعات ارسال کامل نیست" },
  );

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z
    .enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
