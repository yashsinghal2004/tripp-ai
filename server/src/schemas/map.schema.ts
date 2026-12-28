import { z } from "zod";
import { imageResultSchema } from "./image.schema.js";

// Extend existing image schema with coordinates
export const mapResultSchema = imageResultSchema.extend({
  itinerary: z.array(
    imageResultSchema.shape.itinerary.element.extend({
      activities: z.array(
        imageResultSchema.shape.itinerary.element
          .shape.activities.element.extend({
            lat: z.number().min(-90).max(90).nullable(),
            lng: z.number().min(-180).max(180).nullable(),
          })
      ),
    })
  ),
});

export type MapData = z.infer<typeof mapResultSchema>;