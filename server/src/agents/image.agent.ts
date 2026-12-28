import { redis } from "../config/redis.js";

import { imageResultSchema } from "../schemas/image.schema.js";

import type { ImageData } from "../schemas/image.schema.js";
import type { TripInput } from "../schemas/trip.schema.js";
import type { BudgetData } from "../schemas/budget.schema.js";


// Wikimedia lookups run in small batches to stay polite
const BATCH_SIZE = 4;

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

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Wikimedia asks API clients to identify themselves
const USER_AGENT = process.env.WIKIMEDIA_USER_AGENT || "TrippAI-bot/1.0";

// Words used to check that a result is really about the place
// Generic words like "beach" or "fort" are not enough to match
const genericWords = new Set([
  "the", "and", "beach", "fort", "falls", "waterfall", "temple", "church",
  "museum", "palace", "lake", "market", "garden", "cave", "island",
  "national", "park", "visit", "monastery", "gurudwara", "sahib",
  "valley", "village", "road", "mall", "town", "center", "view",
]);

const allWords = (value: string): string[] =>
  value.toLowerCase().match(/[a-z]{3,}/g) ?? [];

const keywords = (value: string): string[] =>
  allWords(value).filter((word) => !genericWords.has(word));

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

  const request = () =>
    fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });

  let response = await request();

  // Rate limited: wait as asked (within reason) and try once more
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after")) || 2;
    await pause(Math.min(seconds, 5) * 1000);
    response = await request();
  }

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
  const placeWords = allWords(place);

  // Page title plus file name, which helps when spellings differ (Jakhoo / Jakhu)
  const label = (page: { title: string; thumbnail?: { source: string } }) =>
    `${page.title} ${page.thumbnail?.source.split("?")[0]!.split("/").pop() ?? ""}`;

  // How many words of the place name a result shares
  const score = (page: Parameters<typeof label>[0]) => {
    const found = new Set(allWords(label(page)));
    return placeWords.filter((word) => found.has(word)).length;
  };

  const match = Object.values(data.query?.pages ?? {})
    .filter((page) =>
      isValidImage(page.thumbnail?.source) &&
      !/\b(hotel|resort|station|film)\b/i.test(page.title) &&
      // A shared generic word like "monastery" is not enough on its own
      keywords(label(page)).some((word) => wanted.includes(word))
    )
    .sort((a, b) => score(b) - score(a) || a.index - b.index)[0];

  return match?.thumbnail?.source ?? "";
};

// Skip generic places and transport activities
const isTouristPlace = (place: string) => {

  const name = normalize(place).replace(/-/g, " ");

  return !!name &&
    !/\b(hotel|guesthouse|hostel|homestay|restaurant|cafe|cafeteria|dhaba|shacks?|eatery|airport|flight|taxi|departure|board|breakfast|lunch|dinner|check in|check out|railway station|bus stand|lobby|reception)\b/i.test(name) &&
    !/^local\b/i.test(name);
};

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
  );

  // 3. Look up every unique attraction
  const selected = new Map(
    dailyPlaces.flat().map((place) => [normalize(place), place])
  );

  // 4. Fetch tourist place images
  const images = new Map<string, string>();
  const entries = [...selected];

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {

    if (i > 0) await pause(500);

    await Promise.all(
      entries.slice(i, i + BATCH_SIZE).map(async ([key, place]) => {

        const image = await getImage(place, input.destination);

        if (image) images.set(key, image);
      })
    );
  }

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
           Unique Attractions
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

