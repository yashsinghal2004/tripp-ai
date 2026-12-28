import "dotenv/config";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const geocodingTool = tool(
  async ({ place, destination }) => {

    // Search tourist places within India only
    const params = new URLSearchParams({
      text: `${place}, ${destination}, India`,
      apiKey: process.env.GEOAPIFY_API_KEY!,
      format: "json",
      limit: "5",
      filter: "countrycode:in",
    });

    const response = await fetch(
      `https://api.geoapify.com/v1/geocode/search?${params}`
    );

    if (!response.ok) {
      throw new Error("Geocoding failed");
    }

    const data = await response.json();

    // Find a reliable matching location
    const words = (value: string): string[] =>
      value.toLowerCase().match(/[a-z0-9]+/g) ?? [];

    const wanted = words(place);
    const area = words(destination)[0];

    const reliable = data.results.filter(
      (item: any) =>
        item.country_code === "in" &&
        item.rank?.confidence >= 0.5 &&
        item.result_type !== "city"
    );

    // Exact name first. Otherwise the name must contain every word
    // of the place, and the address must be in the destination.
    const location =
      reliable.find(
        (item: any) =>
          item.name?.toLowerCase().trim() === place.toLowerCase().trim()
      ) ??
      reliable.find((item: any) => {
        const name = words(item.name ?? "");

        return (
          wanted.length > 1 &&
          // A hotel named after a landmark is not the landmark
          !name.some((word) =>
            ["hotel", "resort", "restaurant", "cafe", "station"].includes(word) &&
            !wanted.includes(word)
          ) &&
          wanted.every((word) => name.includes(word)) &&
          words(item.formatted ?? "").includes(area ?? "")
        );
      });

    // Never return incorrect fallback coordinates
    if (!location) {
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