import type {
  Request,
  Response,
  NextFunction,
} from "express";

import multer from "multer";

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {

  if (res.headersSent) {
    return next(error);
  }

  console.error("Server Error:", error.message);

  // Multer errors
  if (error instanceof multer.MulterError) {

    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Image size must be less than 5 MB",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // Invalid image format
  if (
    error.message ===
    "Only JPG, PNG and WEBP images are allowed"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // Invalid JSON request body
  if (
    error instanceof SyntaxError &&
    "body" in error
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
  }

  // Unexpected server error
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};