import { Router } from "express";

import { isAuth } from "../middleware/isAuth.js";
import { isAdmin } from "../middleware/isAdmin.js";
import { upload } from "../middleware/upload.js";

import {
  createPackage,
  deletePackage,
  getAdminStats,
  getAdminCharts,
  getAllPackages,
  getAllUsers,
  getAllTrips,
  getAllPayments,
  togglePackageStatus,
  updatePackage,
} from "../controllers/admin.controller.js";

const adminRouter = Router();

// Protect all admin routes
adminRouter.use(isAuth, isAdmin);


// Dashboard Routes
adminRouter.get("/stats", getAdminStats);
adminRouter.get("/charts", getAdminCharts);


// Users, Trips and Payments Routes
adminRouter.get("/users", getAllUsers);
adminRouter.get("/trips", getAllTrips);
adminRouter.get("/payments", getAllPayments);


// Create Package
adminRouter.post(
  "/packages",
  upload.single("coverImage"),
  createPackage
);

// Get All Packages
adminRouter.get("/packages", getAllPackages);

// Update Package
adminRouter.put(
  "/packages/:id",
  upload.single("coverImage"),
  updatePackage
);

// Delete Package
adminRouter.delete("/packages/:id", deletePackage);

// Active / Inactive Package
adminRouter.patch(
  "/packages/:id/status",
  togglePackageStatus
);

export default adminRouter;