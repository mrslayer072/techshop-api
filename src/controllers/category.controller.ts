import type { Request, Response, NextFunction } from "express";
import * as categoryService from "../services/category.service";

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await categoryService.listCategories();
    res.status(200).json({ data: items });
  } catch (err) {
    next(err);
  }
}

export async function getBySlug(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const category = await categoryService.getCategoryBySlug(req.params.slug);
    res.status(200).json({ data: category });
  } catch (err) {
    next(err);
  }
}
