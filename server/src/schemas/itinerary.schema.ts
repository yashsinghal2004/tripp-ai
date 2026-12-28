import { z } from "zod";

export const activitySchema = z.object({
  time: z.string(),
  placeName: z.string(),
  description: z.string(),
  duration: z.string(),
});

export const dayPlanSchema = z.object({
  title: z.string(),
  transport: z.string(),
  activities: z.array(activitySchema).min(1),
});

export const itinerarySchema = z.object({
  title: z.string(),
  itinerary: z.array(dayPlanSchema).min(1),
});

export const itineraryResultSchema = z.object({
  title: z.string(),
  days: z.number().int().positive(),
  nights: z.number().int().nonnegative(),

  itinerary: z.array(
    dayPlanSchema.extend({
      day: z.number().int().positive(),
      date: z.iso.date(),
    })
  ),
});

export type ItineraryData = z.infer<
  typeof itineraryResultSchema
>;