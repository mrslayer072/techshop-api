import type { Request, Response, NextFunction } from "express";
import * as userService from "../services/user.service";
import { UnauthorizedError } from "../utils/errors";

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const user = await userService.updateProfile(req.user.id, req.body);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    await userService.changePassword(req.user.id, req.body);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function listAddresses(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const items = await userService.listAddresses(req.user.id);
    res.status(200).json({ data: items });
  } catch (err) {
    next(err);
  }
}

export async function createAddress(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const address = await userService.createAddress(req.user.id, req.body);
    res.status(201).json({ data: address });
  } catch (err) {
    next(err);
  }
}

export async function updateAddress(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const address = await userService.updateAddress(
      req.user.id,
      req.params.id,
      req.body,
    );
    res.status(200).json({ data: address });
  } catch (err) {
    next(err);
  }
}

export async function deleteAddress(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new UnauthorizedError();
    await userService.deleteAddress(req.user.id, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
