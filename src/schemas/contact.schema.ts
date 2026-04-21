import { z } from "zod";

/**
 * Public contact form — validation mirrors the frontend's ContactForm rules.
 * Rate limited aggressively at the route layer (3/15min/IP) to deter abuse.
 */
export const createContactSchema = z.object({
  name: z
    .string({ required_error: "نام الزامی است" })
    .trim()
    .min(2, "نام باید حداقل ۲ کاراکتر باشد")
    .max(80),
  email: z
    .string({ required_error: "ایمیل الزامی است" })
    .trim()
    .toLowerCase()
    .email("ایمیل نامعتبر است"),
  subject: z
    .string({ required_error: "موضوع الزامی است" })
    .trim()
    .min(3, "موضوع باید حداقل ۳ کاراکتر باشد")
    .max(200),
  message: z
    .string({ required_error: "پیام الزامی است" })
    .trim()
    .min(10, "پیام باید حداقل ۱۰ کاراکتر باشد")
    .max(2000),
});

export const listContactQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type ListContactQuery = z.infer<typeof listContactQuerySchema>;
