import type { Request, Response, NextFunction } from "express";
import { auth } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";


export const isAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const sessionCookie = req.cookies?.token;

  if (!sessionCookie) {
    res.status(401).json({
      success: false,
      message: "Please login first",
    });
    return;
  }

  let firebaseUid: string;

  try {
    // Verify Firebase session cookie

    const decodedToken = await auth.verifySessionCookie(
      sessionCookie,
      true
    );

    firebaseUid = decodedToken.uid;
  } catch (error: unknown) {
    console.error("Authentication error:", error);

    res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please login again.",
    });
    return;
  }

  try {
    // Get latest user information from PostgreSQL

    const user = await prisma.user.findUnique({
      where: {
        firebaseUid,
      },
      select: {
        id: true,
        firebaseUid: true,
        email: true,
        name: true,
        photoUrl: true,
        role: true,
      },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    // Attach user to request

    req.user = user;

    next();
  } catch (error: unknown) {
    console.error("Database error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to authenticate user",
    });
  }
};