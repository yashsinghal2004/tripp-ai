import { z } from "zod";
import { budgetResultSchema } from "./budget.schema.js";

export const imageResultSchema = budgetResultSchema.extend({
  coverImage: z.string(),

  itinerary: z.array(
    budgetResultSchema.shape.itinerary.element.extend({
      activities: z.array(
        budgetResultSchema.shape.itinerary.element
          .shape.activities.element.extend({
            imageUrl: z.string(),
          })
      ),
    })
  ),
});

export type ImageData = z.infer<typeof imageResultSchema>;