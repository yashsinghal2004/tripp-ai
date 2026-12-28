import { redis } from "../config/redis.js";

import { imageResultSchema } from "../schemas/image.schema.js";

import type { ImageData } from "../schemas/image.schema.js";
import type { TripInput } from "../schemas/trip.schema.js";
import type { BudgetData } from "../schemas/budget.schema.js";


// Maximum individual tourist place searches
const MAX_IMAGES = 5;

// Normalize place names
const normalize = (value: string) =>
  value.normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[‐‑–—]/g, "-")
    .replace(/\s+/g, "-");

// Only accept images hosted by Wikimedia
// (maps, flags and diagrams are not photos)
const isValidImage = (value: unknown): value is string =>
  typeof value === "string" &&
  /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(value) &&
  !/\.svg|map|flag|locator/i.test(value.split("?")[0]!);

// Wikimedia asks API clients to identify themselves
const USER_AGENT = process.env.WIKIMEDIA_USER_AGENT || "TrippAI-bot/1.0";

// Words used to check that a result is really about the place
// Generic words like "beach" or "fort" are not enough to match
const genericWords = new Set([
  "the", "and", "beach", "fort", "falls", "waterfall", "temple", "church",
  "museum", "palace", "lake", "market", "garden", "cave", "island",
  "national", "park", "visit",
]);

const keywords = (value: string): string[] =>
  (value.toLowerCase().match(/[a-z]{3,}/g) ?? [])
    .filter((word) => !genericWords.has(word));

// Find a freely licensed photo on Wikipedia
const searchWikimedia = async (
  place: string,
  destination: string
): Promise<string> => {

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: place === destination ? place : `${place} ${destination}`,
    gsrlimit: "5",
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "960",
    pilicense: "free",
  });

  const response = await fetch(
    `https://en.wikipedia.org/w/api.php?${params}`,
    {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    throw new Error(`Wikimedia search failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    query?: {
      pages?: Record<string, {
        index: number;
        title: string;
        thumbnail?: { source: string };
      }>;
    };
  };

  const wanted = keywords(place);

  const match = Object.values(data.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .find((page) =>
      isValidImage(page.thumbnail?.source) &&
      !/\b(hotel|resort|station|film)\b/i.test(page.title) &&
      keywords(page.title).some((word) => wanted.includes(word))
    );

  return match?.thumbnail?.source ?? "";
};

// Skip generic places and transport activities
const isTouristPlace = (place: string) => {

  const name = normalize(place).replace(/-/g, " ");

  return !!name &&
    !/\b(hotel|guesthouse|hostel|homestay|restaurant|cafe|shacks?|eatery|airport|flight|taxi|breakfast|lunch|dinner|check in|check out|railway station|bus stand|lobby|reception)\b/i.test(name) &&
    !/^local\b/i.test(name);
};

// Give recognizable attractions higher priority
const priority = (place: string) =>
  /\b(beach|fort|waterfalls?|temple|church|cathedral|basilica|museum|sanctuary|palace|lake|mountain|monument|national park|market|garden|viewpoint|cave|island|zoo|wildlife)\b/i
    .test(normalize(place).replace(/-/g, " ")) ? 2 : 1;

// Fetch and cache an image
const getImage = async (
  place: string,
  destination: string
): Promise<string> => {

  const key = `image:${normalize(destination)}:${normalize(place)}`;

  // 1. Check Redis cache
  const cached = await redis.get(key).catch(() => null);

  if (isValidImage(cached)) {
    console.log("Image Cache Hit:", place);
    return cached;
  }

  try {

    // 2. Search image on Wikimedia
    console.log("Searching image:", place);

    const imageUrl = await searchWikimedia(place, destination);

    // 3. Cache image for 30 days
    if (imageUrl) {
      await redis.set(key, imageUrl, "EX", 30 * 86400)
        .catch(() => console.warn("Image cache unavailable"));
    }

    return imageUrl;

  } catch (error) {

    console.error("Image search failed:", place, error);

    return "";
  }
};

// Main Image Agent
export const imageAgent = async (
  input: TripInput,
  budgetData: BudgetData
): Promise<ImageData> => {

  console.log("Generating trip images");

  // 1. Fetch destination cover image
  let coverImage = await getImage(
    input.destination,
    input.destination
  );

  // 2. Extract tourist places from each day
  const dailyPlaces = budgetData.itinerary.map((day) =>
    day.activities
      .map((activity) => activity.placeName)
      .filter((place) =>
        isTouristPlace(place) &&
        normalize(place) !== normalize(input.destination)
      )
      .sort((a, b) => priority(b) - priority(a))
  );

  // 3. Select one unique attraction from each day
  const selected = new Map<string, string>();

  for (const places of dailyPlaces) {

    if (selected.size >= MAX_IMAGES) break;

    const place = places.find(
      (item) => !selected.has(normalize(item))
    );

    if (place) selected.set(normalize(place), place);
  }

  // Fill remaining image slots
  for (const place of dailyPlaces.flat()) {

    if (selected.size >= MAX_IMAGES) break;

    selected.set(normalize(place), place);
  }

  // 4. Fetch selected tourist place images
  const images = new Map<string, string>();

  await Promise.all(
    [...selected].map(async ([key, place]) => {

      const image = await getImage(place, input.destination);

      if (image) images.set(key, image);
    })
  );

  // 5. Fallback if cover image is unavailable
  coverImage ||= images.values().next().value ?? "";

  // 6. Add images to activities
  const itinerary = budgetData.itinerary.map((day) => ({
    ...day,
    activities: day.activities.map((activity) => ({
      ...activity,
      imageUrl:
        images.get(normalize(activity.placeName)) || coverImage,
    })),
  }));

  console.log("Trip images generated successfully");

  // 7. Validate final response
  return imageResultSchema.parse({
    ...budgetData,
    coverImage,
    itinerary,
  });
};

/*
  IMAGE AGENT FLOW

         Trip Input + Budget Data
                    |
           Extract Tourist Places
                    |
           Select 5 Unique Places
                    |
               Redis Cache
               /         \
             HIT         MISS
              |            |
         Cached URL    Wikimedia Search
              |            |
              |       Filter Image URLs
              |            |
              |        Cache Image
               \          /
                Image URLs
                    |
          Add Images to Itinerary
                    |
               Image Data
*/

