import type {
  Request,
  Response,
  NextFunction,
} from "express";

export const csrfProtection = (
  req: Request,
  res: Response,
  next: NextFunction
) => {

  // Safe HTTP methods
  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Get request origin
  const origin = req.headers.origin;

  // Trusted frontend URL
  const allowedOrigin =
    process.env.CLIENT_URL || "http://localhost:5173";

  // Block untrusted or missing origins
  if (origin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Invalid request origin",
    });
  }

  next();
};