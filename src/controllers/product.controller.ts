import type { Request, Response, NextFunction } from "express";
import * as productService from "../services/product.service";
import type { ListProductsQuery } from "../schemas/product.schema";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    // req.query has been parsed+coerced by validate middleware.
    const result = await productService.listProducts(
      req.query as unknown as ListProductsQuery,
    );
    res.status(200).json({ data: result.items, pagination: result.pagination });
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
    const product = await productService.getProductBySlug(req.params.slug);
    res.status(200).json({ data: product });
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.getProductById(req.params.id);
    res.status(200).json({ data: product });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ data: product });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    res.status(200).json({ data: product });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await productService.deleteProduct(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
