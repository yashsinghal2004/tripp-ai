import { z } from "zod";

export const packageSchema = z.object({

  title: z.string().trim().min(3),

  description: z.string().trim().min(10),

  origin: z.string().trim().min(1),

  destination: z.string().trim().min(1),

  days: z.coerce.number().int().min(1),

  nights: z.coerce.number().int().min(0),

  minTravellers: z.coerce.number().int().min(1),

  maxTravellers: z.coerce.number().int().min(1),

  price: z.coerce.number().positive().max(9999999999.99),

  pricingType: z.enum(["PER_PERSON", "FIXED_GROUP"]),

  inclusions: z.array(z.string().trim().min(1)),

  exclusions: z.array(z.string().trim().min(1)),

  contactName: z.string().trim().min(2),

  contactPhone: z.string().regex(/^\+?[0-9]{10,15}$/),

}).refine(
  (data) => data.maxTravellers >= data.minTravellers,
  {
    message: "Invalid traveller range",
    path: ["maxTravellers"],
  }
).refine(
  (data) => data.nights === data.days - 1,
  {
    message: "Nights must be equal to days minus one",
    path: ["nights"],
  }
);

export type PackageInput = z.infer<typeof packageSchema>;