import { Annotation } from "@langchain/langgraph";

import type { TripInput } from "../schemas/trip.schema.js";
import type { ResearchData } from "../schemas/research.schema.js";
import type { ItineraryData } from "../schemas/itinerary.schema.js";
import type { BudgetData } from "../schemas/budget.schema.js";
import type { ImageData } from "../schemas/image.schema.js";
import type { MapData } from "../schemas/map.schema.js";

export const TripState = Annotation.Root({
  input: Annotation<TripInput>(),
  research: Annotation<ResearchData>(),
  itinerary: Annotation<ItineraryData>(),
  budget: Annotation<BudgetData>(),
  images: Annotation<ImageData>(),
  map: Annotation<MapData>(),
});

export type TripGraphState = typeof TripState.State;

/*
  SHARED STATE FLOW

       User Input
           |
      Research Data
           |
     Itinerary Data
           |
       Budget Data
           |
       Image Data
           |
        Map Data
           |
    Complete Trip State
*/
