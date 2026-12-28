import type { Request, Response, CookieOptions } from "express";
import { auth } from "../config/firebase.js";
import { prisma } from "../config/prisma.js";


const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.SECURE === "true",
  sameSite: process.env.SAME_SITE === "none"
    ? "none"
    : process.env.SAME_SITE === "lax"
      ? "lax"
      : "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};

interface GoogleAuthBody {
  firebaseToken: string;
}

// Google Authentication

export const googleAuth = async (
  req: Request<{}, {}, GoogleAuthBody>,
  res: Response
): Promise<void> => {
  try {
    const { firebaseToken } = req.body;

    if (!firebaseToken || typeof firebaseToken !== "string") {
      res.status(400).json({
        success: false,
        message: "Firebase token is required",
      });
      return;
    }

    // Step 1: Verify Firebase ID token

    const decodedToken = await auth.verifyIdToken(
      firebaseToken,
      true
    );

    const {
      uid: firebaseUid,
      email,
      name,
      picture,
      email_verified,
    } = decodedToken;

    if (!email || !email_verified) {
      res.status(400).json({
        success: false,
        message: "Verified email is required",
      });
      return;
    }

    // Allow only Google authentication

    if (decodedToken.firebase.sign_in_provider !== "google.com") {
      res.status(403).json({
        success: false,
        message: "Only Google authentication is allowed",
      });
      return;
    }

    // Require recent authentication

    const currentTime = Math.floor(Date.now() / 1000);

    if (currentTime - decodedToken.auth_time > 5 * 60) {
      res.status(401).json({
        success: false,
        message: "Please sign in again",
      });
      return;
    }

    // Step 2: Find or create user

    const user = await prisma.user.upsert({
      where: {
        firebaseUid,
      },
      update: {
        email,
        name: name || null,
        photoUrl: picture || null,
      },
      create: {
        firebaseUid,
        email,
        name: name || null,
        photoUrl: picture || null,
      },
    });

    // Step 3: Create Firebase session cookie

    const sessionCookie = await auth.createSessionCookie(
      firebaseToken,
      {
        expiresIn: cookieOptions.maxAge!,
      }
    );

    // Step 4: Set HttpOnly cookie

    res.cookie("token", sessionCookie, cookieOptions);

    // Step 5: Send user information

    res.status(200).json({
      success: true,
      message: "Google login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        photoUrl: user.photoUrl,
        role: user.role,
        tripCoins: user.tripCoins,
      },
    });
  } catch (error: unknown) {
    console.error("Google authentication error:", error);

    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error
        ? String(error.code)
        : "";

    const invalidTokenCodes = [
      "auth/id-token-expired",
      "auth/id-token-revoked",
      "auth/invalid-id-token",
      "auth/argument-error",
      "auth/user-disabled",
    ];

    if (invalidTokenCodes.includes(code)) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired Firebase token",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};

// Get Current User

export const getCurrentUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        photoUrl: true,
        role: true,
        tripCoins: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error: unknown) {
    console.error("Get current user error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to get current user",
    });
  }
};

// Logout

export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { maxAge, ...clearCookieOptions } = cookieOptions;

  res.clearCookie("token", clearCookieOptions);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};