import type { Request, Response } from "express";
import type { UploadApiResponse } from "cloudinary";

import { prisma } from "../config/prisma.js";
import { redis } from "../config/redis.js";
import cloudinary from "../config/cloudinary.js";
import { packageSchema } from "../schemas/package.schema.js";

const CACHE_KEY = "admin:packages";


// Upload image to Cloudinary
const uploadImage = (buffer: Buffer): Promise<UploadApiResponse> => {

  return new Promise((resolve, reject) => {

    cloudinary.uploader.upload_stream(
      {
        folder: "tripp-ai/packages",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      },
      (error, result) => {

        if (error || !result) {
          return reject(error || new Error("Upload failed"));
        }

        resolve(result);

      }
    ).end(buffer);

  });

};


// Create Travel Package
export const createPackage = async (
  req: Request,
  res: Response
) => {

  let uploadedImage: UploadApiResponse | undefined;

  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Check image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Cover image is required",
      });
    }

    // Convert JSON strings into arrays
    let inclusions;
    let exclusions;

    try {
      inclusions = JSON.parse(req.body.inclusions);
      exclusions = JSON.parse(req.body.exclusions);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid inclusions or exclusions",
      });
    }

    // Validate form data
    const validation = packageSchema.safeParse({
      ...req.body,
      inclusions,
      exclusions,
    });

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid package data",
        errors: validation.error.issues,
      });
    }

    // Upload cover image
    uploadedImage = await uploadImage(req.file.buffer);

    // Save package in PostgreSQL
    const travelPackage = await prisma.travelPackage.create({
      data: {
        ...validation.data,
        coverImage: uploadedImage.secure_url,
        adminId: req.user.id,
      },
    });

    // Database save successful
    uploadedImage = undefined;

    // Delete old packages cache
    await redis.del(CACHE_KEY).catch(console.error);

    return res.status(201).json({
      success: true,
      message: "Package created successfully",
      package: {
        ...travelPackage,
        price: Number(travelPackage.price),
      },
    });

  } catch (error) {

    // Remove uploaded image if database save fails
    if (uploadedImage) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch(console.error);
    }

    console.error("Create package error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create package",
    });

  }
};


// Get All Travel Packages
export const getAllPackages = async (
  req: Request,
  res: Response
) => {

  try {

    // Check Redis cache
    const cachedPackages = await redis
      .get(CACHE_KEY)
      .catch(() => null);

    if (cachedPackages) {

      try {

        const packages = JSON.parse(cachedPackages);

        console.log("Packages Cache Hit");

        return res.status(200).json({
          success: true,
          packages,
        });

      } catch {
        console.log("Invalid cached data");
      }

    }

    console.log("Packages Cache Miss");

    // Fetch packages from PostgreSQL
    const packages = await prisma.travelPackage.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    // Convert Decimal price into number
    const formattedPackages = packages.map((pack) => ({
      ...pack,
      price: Number(pack.price),
    }));

    // Save in Redis for 10 minutes
    await redis.set(
      CACHE_KEY,
      JSON.stringify(formattedPackages),
      "EX",
      600
    ).catch(console.error);

    return res.status(200).json({
      success: true,
      packages: formattedPackages,
    });

  } catch (error) {

    console.error("Get packages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch packages",
    });

  }
};


const deleteImage = async (imageUrl: string) => {

  try {

    const url = new URL(imageUrl);

    // Only delete images from our Cloudinary account
    if (
      url.hostname !== "res.cloudinary.com" ||
      !url.pathname.startsWith(
        `/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`
      )
    ) {
      return;
    }

    const publicId = url.pathname
      .split("/upload/")[1]
      ?.replace(/^v\d+\//, "")
      .replace(/\.[^/.]+$/, "");

    if (!publicId?.startsWith("tripp-ai/packages/")) {
      return;
    }

    await cloudinary.uploader.destroy(publicId);

  } catch (error) {

    console.error("Image delete error:", error);

  }
};



export const updatePackage = async (
  req: Request,
  res: Response
) => {

  let uploadedImage: UploadApiResponse | undefined;

  try {

    const { id } = req.params;

    if (typeof id !== "string" || !id) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    // Find existing package
    const existingPackage = await prisma.travelPackage.findUnique({
      where: { id },
    });

    if (!existingPackage) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // Parse array fields
    let inclusions;
    let exclusions;

    try {

      inclusions = JSON.parse(req.body.inclusions);
      exclusions = JSON.parse(req.body.exclusions);

    } catch {

      return res.status(400).json({
        success: false,
        message: "Invalid inclusions or exclusions",
      });

    }

    // Validate package data
    const validation = packageSchema.safeParse({
      ...req.body,
      inclusions,
      exclusions,
    });

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid package data",
        errors: validation.error.issues,
      });
    }

    // Keep existing image by default
    let coverImage = existingPackage.coverImage;

    // Upload new image if provided
    if (req.file) {

      uploadedImage = await uploadImage(req.file.buffer);

      coverImage = uploadedImage.secure_url;

    }

    // Update package
    const updatedPackage = await prisma.travelPackage.update({
      where: { id },
      data: {
        ...validation.data,
        coverImage,
      },
    });

    // Database update successful
    uploadedImage = undefined;

    // Invalidate Redis cache
    await redis.del(CACHE_KEY).catch(console.error);

    // Delete old image if replaced
    if (req.file && coverImage !== existingPackage.coverImage) {

      await deleteImage(existingPackage.coverImage);

    }

    return res.status(200).json({
      success: true,
      message: "Package updated successfully",
      package: {
        ...updatedPackage,
        price: Number(updatedPackage.price),
      },
    });

  } catch (error) {

    // Remove new image if update fails
    if (uploadedImage) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch(console.error);
    }

    console.error("Update package error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update package",
    });

  }
};


export const deletePackage = async (
  req: Request,
  res: Response
) => {

  try {

    const { id } = req.params;

    if (typeof id !== "string" || !id) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    // Find package
    const travelPackage = await prisma.travelPackage.findUnique({
      where: { id },
    });

    if (!travelPackage) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // Delete package from PostgreSQL
    await prisma.travelPackage.delete({
      where: { id },
    });

    // Delete Redis cache
    await redis.del(CACHE_KEY).catch(console.error);

    // Delete Cloudinary image
    await deleteImage(travelPackage.coverImage);

    return res.status(200).json({
      success: true,
      message: "Package deleted successfully",
    });

  } catch (error) {

    console.error("Delete package error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete package",
    });

  }
};


export const togglePackageStatus = async (
  req: Request,
  res: Response
) => {

  try {

    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof id !== "string" || !id) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid package status",
      });
    }

    // Check package
    const existingPackage = await prisma.travelPackage.findUnique({
      where: { id },
    });

    if (!existingPackage) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    // Update status
    const travelPackage = await prisma.travelPackage.update({
      where: { id },
      data: {
        isActive,
      },
    });

    // Invalidate cache
    await redis.del(CACHE_KEY).catch(console.error);

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Package activated"
        : "Package deactivated",
      package: {
        ...travelPackage,
        price: Number(travelPackage.price),
      },
    });

  } catch (error) {

    console.error("Package status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update package status",
    });

  }
};


export const getAdminStats = async (
  req: Request,
  res: Response
) => {

  try {

    const [
      totalUsers,
      totalTrips,
      totalPackages,
      activePackages,
      paymentStats,
      consumedCoins,
    ] = await Promise.all([

      // Total registered users
      prisma.user.count(),

      // Total saved trips
      prisma.trip.count(),

      // Total travel packages
      prisma.travelPackage.count(),

      // Active travel packages
      prisma.travelPackage.count({
        where: {
          isActive: true,
        },
      }),

      // Successful payments and purchased coins
      prisma.tripCoinTransaction.aggregate({
        where: {
          type: "CREDIT",
          paymentStatus: "SUCCESS",
        },
        _sum: {
          paymentAmount: true,
          amount: true,
        },
      }),

      // Total consumed coins
      prisma.tripCoinTransaction.aggregate({
        where: {
          type: "DEBIT",
        },
        _sum: {
          amount: true,
        },
      }),

    ]);

    const stats = {

      totalUsers,

      totalTrips,

      totalPackages,

      activePackages,

      inactivePackages: totalPackages - activePackages,

      totalRevenue:
        (paymentStats._sum.paymentAmount ?? 0) / 100,

      totalPurchasedCoins:
        paymentStats._sum.amount ?? 0,

      totalConsumedCoins:
        consumedCoins._sum.amount ?? 0,

    };

    return res.status(200).json({
      success: true,
      stats,
    });

  } catch (error) {

    console.error("Admin stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
    });

  }
};


const getPagination = (req: Request) => {

  const page = Math.max(
    1,
    parseInt(String(req.query.page)) || 1
  );

  const limit = 15;

  const skip = (page - 1) * limit;

  return { page, limit, skip };

};


const paginationInfo = (
  page: number,
  limit: number,
  total: number
) => {

  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };

};


export const getAllUsers = async (
  req: Request,
  res: Response
) => {

  try {

    const { page, limit, skip } = getPagination(req);

    const [users, total] = await Promise.all([

      prisma.user.findMany({
        skip,
        take: limit,

        select: {
          id: true,
          name: true,
          email: true,
          photoUrl: true,
          role: true,
          tripCoins: true,
          createdAt: true,

          _count: {
            select: {
              trips: true,
            },
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      }),

      prisma.user.count(),

    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: paginationInfo(page, limit, total),
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });

  }
};


export const getAllTrips = async (
  req: Request,
  res: Response
) => {

  try {

    const { page, limit, skip } = getPagination(req);

    const [trips, total] = await Promise.all([

      prisma.trip.findMany({
        skip,
        take: limit,

        select: {
          id: true,
          title: true,
          origin: true,
          destination: true,
          startDate: true,
          endDate: true,
          travellers: true,
          budget: true,
          currency: true,
          createdAt: true,

          user: {
            select: {
              id: true,
              name: true,
              email: true,
              photoUrl: true,
            },
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      }),

      prisma.trip.count(),

    ]);

    return res.status(200).json({
      success: true,

      trips: trips.map((trip) => ({
        ...trip,
        budget: Number(trip.budget),
      })),

      pagination: paginationInfo(page, limit, total),
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch trips",
    });

  }
};


export const getAllPayments = async (
  req: Request,
  res: Response
) => {

  try {

    const { page, limit, skip } = getPagination(req);

    const where = {
      type: "CREDIT" as const,
      razorpayOrderId: {
        not: null,
      },
    };

    const [payments, total] = await Promise.all([

      prisma.tripCoinTransaction.findMany({
        where,

        skip,
        take: limit,

        select: {
          id: true,
          amount: true,
          description: true,
          paymentAmount: true,
          paymentStatus: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          createdAt: true,

          user: {
            select: {
              id: true,
              name: true,
              email: true,
              photoUrl: true,
            },
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      }),

      prisma.tripCoinTransaction.count({
        where,
      }),

    ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: paginationInfo(page, limit, total),
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payments",
    });

  }
};


export const getAdminCharts = async (
  req: Request,
  res: Response
) => {

  try {

    const now = new Date();

    // Start date: 6 months including current month
    const startDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - 5,
        1
      )
    );

    // Fetch required data
    const [users, trips, payments] = await Promise.all([

      prisma.user.findMany({
        where: {
          createdAt: { gte: startDate },
        },
        select: {
          createdAt: true,
        },
      }),

      prisma.trip.findMany({
        where: {
          createdAt: { gte: startDate },
        },
        select: {
          createdAt: true,
        },
      }),

      prisma.tripCoinTransaction.findMany({
        where: {
          createdAt: { gte: startDate },
          type: "CREDIT",
          paymentStatus: "SUCCESS",
        },
        select: {
          createdAt: true,
          paymentAmount: true,
        },
      }),

    ]);

    // Create empty monthly chart data
    const chartData = Array.from(
      { length: 6 },
      (_, index) => {

        const date = new Date(
          Date.UTC(
            startDate.getUTCFullYear(),
            startDate.getUTCMonth() + index,
            1
          )
        );

        return {
          key: date.toISOString().slice(0, 7),

          month: date.toLocaleString("en-IN", {
            month: "short",
            timeZone: "UTC",
          }),

          users: 0,
          trips: 0,
          revenue: 0,
        };

      }
    );

    // Count monthly users
    for (const user of users) {

      const key = user.createdAt
        .toISOString()
        .slice(0, 7);

      const month = chartData.find(
        (item) => item.key === key
      );

      if (month) {
        month.users += 1;
      }

    }

    // Count monthly trips
    for (const trip of trips) {

      const key = trip.createdAt
        .toISOString()
        .slice(0, 7);

      const month = chartData.find(
        (item) => item.key === key
      );

      if (month) {
        month.trips += 1;
      }

    }

    // Calculate monthly revenue in paise
    for (const payment of payments) {

      const key = payment.createdAt
        .toISOString()
        .slice(0, 7);

      const month = chartData.find(
        (item) => item.key === key
      );

      if (month) {
        month.revenue += payment.paymentAmount ?? 0;
      }

    }

    return res.status(200).json({
      success: true,

      charts: chartData.map((item) => ({
        ...item,
        revenue: item.revenue / 100,
      })),
    });

  } catch (error) {

    console.error("Admin charts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch chart data",
    });

  }
};