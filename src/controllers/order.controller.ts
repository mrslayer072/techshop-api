import type { Request, Response, NextFunction } from "express";
import * as orderService from "../services/order.service";
import { UnauthorizedError } from "../utils/errors";
import type { ListOrdersQuery } from "../schemas/order.schema";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const order = await orderService.createOrder(req.user.id, req.body);
    res.status(201).json({ data: order });
  } catch (err) {
    next(err);
  }
}

export async function listMine(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const result = await orderService.listUserOrders(
      req.user.id,
      req.query as unknown as ListOrdersQuery,
    );
    res.status(200).json({ data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getMine(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const order = await orderService.getUserOrder(req.user.id, req.params.id);
    res.status(200).json({ data: order });
  } catch (err) {
    next(err);
  }
}
