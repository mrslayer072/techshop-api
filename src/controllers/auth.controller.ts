import type { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth.service";
import { UnauthorizedError } from "../utils/errors";

/**
 * Controllers are thin on purpose — they translate HTTP ↔ service calls.
 * No business logic, no DB access. If a controller gets long, it means a
 * helper belongs in the service layer.
 */

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.refresh(req.body);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    // Logout accepts the refresh token in the body so we can revoke it
    // server-side. Clearing client-side storage is the frontend's job.
    const { refreshToken } = req.body ?? {};
    if (typeof refreshToken === "string" && refreshToken.length > 0) {
      await authService.logout(refreshToken);
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new UnauthorizedError();
    const user = await authService.me(req.user.id);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}
