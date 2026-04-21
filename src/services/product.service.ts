import { Prisma } from "@prisma/client";
import { prisma } from "../config/db";
import { NotFoundError } from "../utils/errors";
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from "../schemas/product.schema";

/**
 * Shared `select` so every product response returns the exact same shape,
 * whether it comes from list / detail / create / update.
 */
const productSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  originalPrice: true,
  image: true,
  stock: true,
  featured: true,
  specs: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: { id: true, name: true, slug: true },
  },
} satisfies Prisma.ProductSelect;

export async function listProducts(q: ListProductsQuery) {
  const where: Prisma.ProductWhereInput = {};

  if (q.category) where.category = { slug: q.category };
  if (q.featured !== undefined) where.featured = q.featured;
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = {};
    if (q.minPrice !== undefined) where.price.gte = q.minPrice;
    if (q.maxPrice !== undefined) where.price.lte = q.maxPrice;
  }
  if (q.search) {
    // Postgres isn't case-insensitive by default; use `mode: insensitive`.
    where.OR = [
      { name: { contains: q.search, mode: "insensitive" } },
      { description: { contains: q.search, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    q.sort === "price-asc"
      ? { price: "asc" }
      : q.sort === "price-desc"
        ? { price: "desc" }
        : q.sort === "name"
          ? { name: "asc" }
          : { createdAt: "desc" };

  // Count + data in a single round-trip to keep pagination snappy.
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: productSelect,
    }),
    prisma.product.count({ where }),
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

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: productSelect,
  });
  if (!product) throw new NotFoundError("محصول یافت نشد");
  return product;
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: productSelect,
  });
  if (!product) throw new NotFoundError("محصول یافت نشد");
  return product;
}

export async function createProduct(input: CreateProductInput) {
  return prisma.product.create({
    data: {
      name: input.name,
      slug: input.slug,
      description: input.description,
      price: input.price,
      originalPrice: input.originalPrice ?? null,
      image: input.image,
      stock: input.stock,
      featured: input.featured,
      categoryId: input.categoryId,
      specs: input.specs,
    },
    select: productSelect,
  });
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  // Prisma throws P2025 if the row doesn't exist — error middleware maps it
  // to a 404, so no explicit exists-check needed here.
  return prisma.product.update({
    where: { id },
    data: input,
    select: productSelect,
  });
}

export async function deleteProduct(id: string) {
  await prisma.product.delete({ where: { id } });
}
