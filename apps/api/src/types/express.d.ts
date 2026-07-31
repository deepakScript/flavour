import "express";

declare global {
  namespace Express {
    /**
     * Augments every Express Request with the decoded JWT token payload.
     * Set by the `requireAuth` middleware after verifying the Bearer token.
     */
    interface User {
      userId: string;
      email: string;
      role: string;
    }

    interface Request {
      user?: User;
      requestId?: string;
    }
  }
}