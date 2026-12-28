import "dotenv/config";
import express, { type Request, type Response } from "express";
import cors from "cors";
import { connectDB } from "./config/prisma.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.route.js";
import { redis } from "./config/redis.js";
import tripRouter from "./routes/trip.route.js";
import coinRouter from "./routes/coin.route.js";
import paymentRouter from "./routes/payment.route.js";
import adminRouter from "./routes/admin.route.js";
import helmet from "helmet";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { csrfProtection } from "./middleware/csrfProtection.js";
import { razorpayWebhook } from "./controllers/webhook.controller.js";

const app = express();

// Behind a reverse proxy, set TRUST_PROXY=1 so rate limits see the real client IP
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

// Security Middleware
app.use(helmet());

// CORS Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Server-to-server call from Razorpay: no browser origin, raw body for the signature
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

// Global API Rate Limiter
app.use("/api", apiLimiter);
// CSRF protection
app.use("/api", csrfProtection);

// Global Middlewares
app.use(express.json());
app.use(cookieParser());

const PORT = Number(process.env.PORT || 5000);

// Health Check
app.get("/health", (req: Request, res: Response) => {
  res.json({ message: "Server is running!" });
});

// API Routes
app.use("/api/auth", authRouter);
app.use("/api/trips", tripRouter);
app.use("/api/coins", coinRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);

// Handle unknown routes
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global Error Handler
app.use(errorHandler);


// Verify Redis Connection
await redis.ping();
console.log("Redis connection verified");

// Start Server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  connectDB();
});