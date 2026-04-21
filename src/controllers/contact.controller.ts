import type { Request, Response, NextFunction } from "express";
import * as contactService from "../services/contact.service";
import type { ListContactQuery } from "../schemas/contact.schema";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await contactService.createContactMessage(req.body);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await contactService.listContactMessages(
      req.query as unknown as ListContactQuery,
    );
    res.status(200).json({ data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function markRead(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const updated = await contactService.markContactRead(req.params.id);
    res.status(200).json({ data: updated });
  } catch (err) {
    next(err);
  }
}
