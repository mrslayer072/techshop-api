import { z } from "zod";

/**
 * Products have two shapes: the write shape (admin creating/updating) and
 * the list-query shape (public catalog browse with filters + pagination).
 * Keep them separate — overloading one schema with `.optional()` everywhere
 * makes error messages fuzzy.
 */

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "slug must be kebab-case"),
  description: z.string().trim().min(1).max(5000),
  price: z.number().int().nonnegative(),
  // Optional original price for showing a crossed-out "was" price.
  originalPrice: z.number().int().nonnegative().optional().nullable(),
  image: z.string().trim().url(),
  stock: z.number().int().nonnegative().default(0),
  featured: z.boolean().default(false),
  categoryId: z.string().cuid(),
  // Specs are free-form key/value pairs — frontend renders them as a table.
  specs: z.record(z.string()).default({}),
});

export const updateProductSchema = createProductSchema.partial();

/**
 * Query string comes in as strings — coerce to the right types.
 * Pagination defaults (page=1, limit=12) match the frontend's default page size.
 */
export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
  featured: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "name"]).default("newest"),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
