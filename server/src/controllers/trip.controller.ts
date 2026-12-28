import type { Request, Response } from "express";
import { redis } from "../config/redis.js";
import { tripInputSchema } from "../schemas/trip.schema.js";

import {
  generateTrip,
  getUserTrips,
  getTripById,
  deleteUserTrip,
  getMatchingPackages,
} from "../services/trip.service.js";
import { InsufficientCoinsError } from "../services/coin.service.js";



// Generate Trip
export const createTrip = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validation = tripInputSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip details",
        errors: validation.error.issues,
      });
    }

    // Generate and save trip
    const trip = await generateTrip(
      validation.data,
      req.user.id
    );

    // Invalidate user's trips cache
    try {

      await redis.del(`trips:${req.user.id}`);

    } catch (error) {

      console.error("Cache delete error:", error);

    }

    return res.status(201).json({
      success: true,
      message: "Trip generated successfully",
      trip,
    });

  } catch (error) {

    if (error instanceof InsufficientCoinsError) {
      return res.status(402).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Trip generation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate trip",
    });

  }
};


// Get all saved trips
export const getMyTrips = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // User-specific cache key
    const cacheKey = `trips:${req.user.id}`;

    // Check Redis cache
    try {

      const cachedTrips = await redis.get(cacheKey);

      if (cachedTrips) {

        console.log("Trips Cache Hit");

        return res.status(200).json({
          success: true,
          trips: JSON.parse(cachedTrips),
        });

      }

    } catch (error) {

      console.error("Cache read error:", error);

    }

    console.log("Trips Cache Miss");

    // Fetch trips from PostgreSQL
    const trips = await getUserTrips(req.user.id);

    // Save trips in Redis for 10 minutes
    try {

      await redis.set(
        cacheKey,
        JSON.stringify(trips),
        "EX",
        600
      );

    } catch (error) {

      console.error("Cache write error:", error);

    }

    return res.status(200).json({
      success: true,
      trips,
    });

  } catch (error) {

    console.error("Get trips error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch trips",
    });

  }
};


// Get single trip details
export const getSingleTrip = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { id } = req.params;

    if (typeof id !== "string" || !id) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    const trip = await getTripById(
      id,
      req.user.id
    );

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    return res.status(200).json({
      success: true,
      trip,
    });

  } catch (error) {

    console.error("Get trip error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch trip",
    });

  }
};


// Delete saved trip
export const deleteTrip = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { id } = req.params;

    if (typeof id !== "string" || !id) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    const deleted = await deleteUserTrip(
      id,
      req.user.id
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Invalidate user's trips cache
    try {

      await redis.del(`trips:${req.user.id}`);

    } catch (error) {

      console.error("Cache delete error:", error);

    }

    return res.status(200).json({
      success: true,
      message: "Trip deleted successfully",
    });

  } catch (error) {

    console.error("Delete trip error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete trip",
    });

  }
};


export const getTripPackages = async (
  req: Request,
  res: Response
) => {

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const tripId = req.params.id;

    if (typeof tripId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    const packages = await getMatchingPackages(
      tripId,
      req.user.id
    );

    if (packages === null) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    return res.status(200).json({
      success: true,
      packages,
    });

  } catch (error) {

    console.error("Get matching packages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch matching packages",
    });

  }

};