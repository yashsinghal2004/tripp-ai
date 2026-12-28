import { z } from "zod";

export const researchSchema = z.object({
  summary: z.string(),
  highlights: z.array(z.string()),
  attractions: z.array(z.string()),
  stays: z.array(z.string()),
  food: z.array(z.string()),
  transport: z.array(z.string()),
  tips: z.array(z.string()),
});

export const researchResultSchema = researchSchema.extend({
  sources: z.array(
    z.object({
      title: z.string(),
      url: z.url(),
    })
  ),
});

export type ResearchData = z.infer<typeof researchResultSchema>;