import type { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        firebaseUid: string;
        email: string;
        name: string | null;
        photoUrl: string | null;
        role: Role;
      };
    }
  }
}

export {};