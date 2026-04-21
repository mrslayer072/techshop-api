import { z } from "zod";

/**
 * Persian-facing error messages — these surface directly on the frontend's
 * per-field error UI, so they need to be clear to end users, not developers.
 */

const emailSchema = z
  .string({ required_error: "ایمیل الزامی است" })
  .trim()
  .toLowerCase()
  .email("ایمیل نامعتبر است");

const passwordSchema = z
  .string({ required_error: "رمز عبور الزامی است" })
  .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
  .max(128, "رمز عبور طولانی‌تر از حد مجاز است");

const nameSchema = z
  .string({ required_error: "نام الزامی است" })
  .trim()
  .min(2, "نام باید حداقل ۲ کاراکتر باشد")
  .max(80, "نام طولانی‌تر از حد مجاز است");

// Iranian mobile format: 09xxxxxxxxx (11 digits). Matches the frontend validator.
const phoneSchema = z
  .string({ required_error: "شماره تماس الزامی است" })
  .trim()
  .regex(/^09\d{9}$/, "شماره موبایل نامعتبر است");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: phoneSchema.optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: "رمز عبور الزامی است" })
    .min(1, "رمز عبور الزامی است"),
});

export const refreshSchema = z.object({
  refreshToken: z
    .string({ required_error: "توکن الزامی است" })
    .min(1, "توکن الزامی است"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
