import { Router } from "express";
import { createTrip, deleteTrip, getMyTrips, getSingleTrip, getTripPackages } from "../controllers/trip.controller.js";
import { isAuth } from "../middleware/isAuth.js";
import { tripLimiter } from "../middleware/rateLimit.js";

const tripRouter = Router();

tripRouter.post(
  "/generate",
  isAuth,
  tripLimiter,
  createTrip
);

// Get all saved trips
tripRouter.get("/", isAuth, getMyTrips);

// Get single trip
tripRouter.get("/:id", isAuth, getSingleTrip);

// Delete trip
tripRouter.delete("/:id", isAuth, deleteTrip);

tripRouter.get(
  "/:id/packages",
  isAuth,
  getTripPackages
);


export default tripRouter;