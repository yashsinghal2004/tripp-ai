import { redis } from "../config/redis.js";
import { geocodingTool } from "../tools/geocoding.tool.js";
import { mapResultSchema } from "../schemas/map.schema.js";

import type { TripInput } from "../schemas/trip.schema.js";
import type { ImageData } from "../schemas/image.schema.js";
import type { MapData } from "../schemas/map.schema.js";

// Default response when coordinates are unavailable
const emptyCoordinates = {
  lat: null,
  lng: null,
};

// Check whether coordinates are within India's approximate bounds
const isValidCoordinates = (
  lat: unknown,
  lng: unknown
) => {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 6.5 &&
    lat <= 37.6 &&
    lng >= 68 &&
    lng <= 97.5
  );
};

// Get coordinates with Redis caching
const getCoordinates = async (
  place: string,
  destination: string
) => {

  // Skip generic activities without specific locations
  const genericActivities =
    /^(check[- ]?in|check[- ]?out|departure|arrival|breakfast|lunch|dinner|rest|free time|local restaurant|local goan restaurant)\b/i;

  if (genericActivities.test(place.trim())) {
    console.log("Skipping generic activity:", place);

    return emptyCoordinates;
  }

  // Create a unique Redis cache key
  const key = `geo:india:${destination}:${place}`
    .toLowerCase()
    .trim();

  try {

    // Step 1: Check Redis cache
    const cached = await redis.get(key);

    if (cached) {
      const coordinates = JSON.parse(cached);

      // Validate cached coordinates
      if (
        isValidCoordinates(
          coordinates.lat,
          coordinates.lng
        )
      ) {
        console.log("Map Cache Hit:", place);

        return coordinates;
      }

      // Delete incorrect cached coordinates
      await redis.del(key);
    }

    // Step 2: Fetch fresh coordinates from Geoapify
    console.log("Searching coordinates:", place);

    const result = await geocodingTool.invoke({
      place,
      destination,
    });

    // Step 3: Reject invalid coordinates
    if (!isValidCoordinates(result.lat, result.lng)) {

      console.log("Invalid or unavailable location:", place);

      return emptyCoordinates;
    }

    // Step 4: Cache valid coordinates for 7 days
    await redis.set(
      key,
      JSON.stringify(result),
      "EX",
      604800
    );

    console.log("Coordinates found:", {
      place,
      lat: result.lat,
      lng: result.lng,
    });

    return result;

  } catch (error) {

    console.error(
      "Location search failed:",
      place,
      error
    );

    return emptyCoordinates;
  }
};

// Map Agent
export const mapAgent = async (
  input: TripInput,
  imageData: ImageData
): Promise<MapData> => {

  console.log("Generating map coordinates");

  // Look up each unique place once, 4 per second at most
  // (Geoapify's free plan limits requests per second)
  const places = [
    ...new Set(
      imageData.itinerary.flatMap((day) =>
        day.activities.map((activity) => activity.placeName)
      )
    ),
  ];

  const found = new Map<string, { lat: number | null; lng: number | null }>();

  for (let i = 0; i < places.length; i += 4) {

    const pause = i + 4 < places.length
      ? new Promise((resolve) => setTimeout(resolve, 1000))
      : null;

    await Promise.all(
      places.slice(i, i + 4).map(async (place) => {
        found.set(place, await getCoordinates(place, input.destination));
      })
    );

    await pause;
  }

  // Merge coordinates with existing activity data
  const itinerary = imageData.itinerary.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => ({
      ...activity,
      ...(found.get(activity.placeName) ?? emptyCoordinates),
    })),
  }));

  console.log("Map coordinates generated successfully");

  // Validate final response before returning
  return mapResultSchema.parse({
    ...imageData,
    itinerary,
  });
};