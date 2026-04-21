import { prisma } from "../config/db";
import { NotFoundError } from "../utils/errors";

/**
 * Categories are fixed in this product's scope (5 of them), but the API
 * still supports full CRUD so admins can rename/reorder without a redeploy.
 */

export async function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { products: true } },
    },
  });
}

export async function getCategoryBySlug(slug: string) {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { products: true } },
    },
  });
  if (!category) throw new NotFoundError("دسته‌بندی یافت نشد");
  return category;
}
