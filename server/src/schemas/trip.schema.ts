import { z } from "zod";

// Limits keep the AI cost of one trip bounded
const MAX_DAYS = 10;

export const tripInputSchema = z.object({
  origin: z.string().trim().min(1).max(80),
  destination: z.string().trim().min(1).max(80),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  travellers: z.number().int().min(1).max(20),
  budget: z.number().positive(),
  style: z.enum(["Budget", "Comfortable", "Luxury"]),
  interests: z.array(z.string().max(30)).max(10),
  notes: z.string().max(500).optional(),
}).refine(
  // One day of slack so users in any timezone can pick "today"
  (data) => Date.parse(data.startDate) >= Date.now() - 2 * 86400000,
  {
    message: "Start date cannot be in the past",
    path: ["startDate"],
  }
).refine(
  (data) => data.endDate >= data.startDate,
  {
    message: "End date must be on or after start date",
    path: ["endDate"],
  }
).refine(
  (data) =>
    (Date.parse(data.endDate) - Date.parse(data.startDate)) / 86400000 < MAX_DAYS,
  {
    message: `Trips can be at most ${MAX_DAYS} days`,
    path: ["endDate"],
  }
);

export type TripInput = z.infer<typeof tripInputSchema>;