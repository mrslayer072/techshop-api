import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import * as orderService from "../services/order.service";
import * as userService from "../services/user.service";
import { UnauthorizedError, ValidationError } from "../utils/errors";
import type { ListOrdersQuery } from "../schemas/order.schema";

/**
 * Admin-only endpoints. The auth + admin middlewares run ahead of these,
 * so `req.user` is guaranteed to be an ADMIN by the time we get here.
 */

export async function listOrders(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await orderService.listAllOrders(
      req.query as unknown as ListOrdersQuery,
    );
    res.status(200).json({ data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getOrder(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const order = await orderService.getOrderForAdmin(req.params.id);
    res.status(200).json({ data: order });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body);
    res.status(200).json({ data: order });
  } catch (err) {
    next(err);
  }
}

const listUsersQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    // Parse inline here — list query is trivial, no schema file needed.
    const parsed = listUsersQuery.safeParse(req.query);
    if (!parsed.success) {
      throw new ValidationError(
        "Invalid query",
        parsed.error.flatten().fieldErrors,
      );
    }
    const result = await userService.listUsersForAdmin(
      parsed.data.page,
      parsed.data.limit,
    );
    res.status(200).json({ data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.getUserForAdmin(req.params.id);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}

const setRoleSchema = z.object({ role: z.enum(["CUSTOMER", "ADMIN"]) });

export async function setUserRole(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const parsed = setRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError(
        "Invalid role",
        parsed.error.flatten().fieldErrors,
      );
    }
    const user = await userService.setUserRole(
      req.params.id,
      parsed.data.role,
      req.user.id,
    );
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}
