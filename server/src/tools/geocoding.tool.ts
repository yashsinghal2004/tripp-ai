import "dotenv/config";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

const words = (value: string): string[] =>
  value.toLowerCase().match(/[a-z0-9]+/g) ?? [];

// Geoapify leaves "name" empty for some landmarks; the address then starts with it
const nameOf = (item: any): string =>
  item.name ?? item.formatted?.split(",")[0] ?? "";

// Words that describe a spot inside a town, as in "Kasol Market"
const SPOT_WORDS = new Set([
  "riverside", "market", "local", "main", "bus", "stand", "station", "stop",
  "village", "trail", "walk", "cafe",
]);

// The town named by such a place, or null when there is nothing to strip
export const townOf = (place: string): string | null => {
  const all = words(place);
  const rest = all.filter((word) => !SPOT_WORDS.has(word));

  return rest.length && rest.length < all.length ? rest.join(" ") : null;
};

const searchGeoapify = async (text: string): Promise<any[]> => {
  // Search tourist places within India only
  const params = new URLSearchParams({
    text,
    apiKey: process.env.GEOAPIFY_API_KEY!,
    format: "json",
    limit: "5",
    filter: "countrycode:in",
  });

  const response = await fetch(
    `https://api.geoapify.com/v1/geocode/search?${params}`,
    { signal: AbortSignal.timeout(8000) }
  );

  if (!response.ok) {
    throw new Error("Geocoding failed");
  }

  const data = await response.json();

  return data.results.filter((item: any) => item.country_code === "in");
};

// Fallback for landmarks the geocoder misses: a Wikipedia article whose title
// contains every word of the place and which lies near the destination
const searchWikipedia = async (place: string, destination: string) => {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${place} ${destination}`,
    gsrlimit: "5",
    prop: "coordinates|extracts",
    exintro: "1",
    explaintext: "1",
    exlimit: "5",
  });

  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
    headers: {
      "User-Agent": process.env.WIKIMEDIA_USER_AGENT || "TrippAI-bot/1.0",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) return null;

  const data = await response.json();
  const wanted = words(place);
  const area = words(destination)[0] ?? "";

  const page: any = Object.values(data.query?.pages ?? {}).find((item: any) => {
    const title = words(item.title);

    return (
      wanted.length > 1 &&
      item.coordinates?.length &&
      wanted.every((word) => title.includes(word)) &&
      words(item.extract ?? "").includes(area)
    );
  });

  return page
    ? { lat: page.coordinates[0].lat, lng: page.coordinates[0].lon }
    : null;
};

export const geocodingTool = tool(
  async ({ place, destination }) => {

    // Find a reliable matching location
    const wanted = words(place);
    const area = words(destination)[0];

    const inIndia = await searchGeoapify(`${place}, ${destination}, India`);

    const inArea = (item: any) =>
      words(`${item.formatted ?? ""} ${item.state ?? ""}`).includes(area ?? "");

    const reliable = inIndia.filter(
      (item: any) =>
        item.rank?.confidence >= 0.5 && item.result_type !== "city"
    );

    // Exact name first: trusted when confidence is high or it lies in the
    // destination. A town counts only if it is not the destination itself.
    // Otherwise the name must contain every word of the place.
    const location =
      inIndia.find(
        (item: any) =>
          nameOf(item).toLowerCase().trim() === place.toLowerCase().trim() &&
          (item.result_type === "city"
            ? inArea(item) && words(place).join() !== words(destination).join()
            : item.rank?.confidence >= 0.5 || inArea(item))
      ) ??
      reliable.find((item: any) => {
        const name = words(nameOf(item));

        return (
          wanted.length > 1 &&
          // A hotel named after a landmark is not the landmark
          !name.some((word) =>
            ["hotel", "resort", "restaurant", "cafe", "station"].includes(word) &&
            !wanted.includes(word)
          ) &&
          wanted.every((word) => name.includes(word)) &&
          inArea(item)
        );
      }) ??
      // A landmark listed with its words in another order often scores low
      inIndia.find((item: any) => {
        const name = words(nameOf(item));

        return (
          item.result_type === "amenity" &&
          wanted.length > 2 &&
          wanted.length === name.length &&
          wanted.every((word) => name.includes(word)) &&
          inArea(item)
        );
      });

    // Never return incorrect fallback coordinates
    if (!location) {
      const fallback = await searchWikipedia(place, destination);

      if (fallback) return fallback;

      // Last resort for "Kasol Market" and the like: pin the town itself
      const town = townOf(place);

      if (town && town !== words(destination).join(" ")) {
        const match = (await searchGeoapify(`${town}, ${destination}, India`)).find(
          (item: any) =>
            item.result_type === "city" &&
            words(nameOf(item)).join(" ") === town &&
            inArea(item)
        );

        if (match) return { lat: match.lat, lng: match.lon };
      }

      return {
        lat: null,
        lng: null,
      };
    }

    console.log("Location found:", {
      place,
      address: location.formatted,
      lat: location.lat,
      lng: location.lon,
    });

    return {
      lat: location.lat,
      lng: location.lon,
    };
  },
  {
    name: "geocoding_tool",
    description: "Get coordinates of tourist places in India",
    schema: z.object({
      place: z.string(),
      destination: z.string(),
    }),
  }
);