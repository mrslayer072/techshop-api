import { z } from "zod";

/**
 * User profile + address book schemas. Password changes need the current
 * password as a guard against session hijacks (token alone isn't enough).
 */

const phoneSchema = z
  .string()
  .trim()
  .regex(/^09\d{9}$/, "شماره موبایل نامعتبر است");

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phoneSchema.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: "رمز عبور فعلی الزامی است" })
    .min(1, "رمز عبور فعلی الزامی است"),
  newPassword: z
    .string({ required_error: "رمز عبور جدید الزامی است" })
    .min(8, "رمز عبور جدید باید حداقل ۸ کاراکتر باشد")
    .max(128),
});

export const createAddressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  province: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(500),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "کد پستی باید ۱۰ رقم باشد"),
  isDefault: z.boolean().default(false),
});

export const updateAddressSchema = createAddressSchema.partial();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
