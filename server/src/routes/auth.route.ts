import { Router } from "express";

import { isAuth } from "../middleware/isAuth.js";

import {
  googleAuth,
  getCurrentUser,
  logout,
} from "../controllers/auth.controller.js";
import { authLimiter } from "../middleware/rateLimit.js";

const authRouter = Router();

authRouter.post(
  "/google",
  authLimiter,
  googleAuth
);

authRouter.get("/me", isAuth, getCurrentUser);

authRouter.post("/logout", logout);

export default authRouter;