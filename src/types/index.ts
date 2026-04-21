import type { Role } from "@prisma/client";

/**
 * Shape of the principal attached to `req.user` by auth middleware.
 * Keep this minimal — full user records are fetched by services when needed.
 */
export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Populated by auth.middleware. `null` on optional-auth routes when
       *  no token is present; `undefined` on fully public routes. */
      user?: AuthUser | null;
    }
  }
}

export {};
