import { StateGraph, START, END } from "@langchain/langgraph";

import { TripState } from "./trip.state.js";
import type { TripGraphState } from "./trip.state.js";

import { researchAgent } from "../agents/research.agent.js";
import { itineraryAgent } from "../agents/itinerary.agent.js";
import { budgetAgent } from "../agents/budget.agent.js";
import { imageAgent } from "../agents/image.agent.js";
import { mapAgent } from "../agents/map.agent.js";

// 1. Research Node
const researchNode = async (state: TripGraphState) => {

  const research = await researchAgent(state.input);

  return { research };
};

// 2. Itinerary Node
const itineraryNode = async (state: TripGraphState) => {

  const itinerary = await itineraryAgent(
    state.input,
    state.research
  );

  return { itinerary };
};

// 3. Budget Node
const budgetNode = async (state: TripGraphState) => {

  const budget = await budgetAgent(
    state.input,
    state.research,
    state.itinerary
  );

  return { budget };
};

// 4. Image Node
const imageNode = async (state: TripGraphState) => {

  const images = await imageAgent(
    state.input,
    state.budget
  );

  return { images };
};

// 5. Map Node
const mapNode = async (state: TripGraphState) => {

  const map = await mapAgent(
    state.input,
    state.images
  );

  return { map };
};

// Retry an AI step once before failing the whole trip
const retry = { retryPolicy: { maxAttempts: 2 } };

// 6. Create LangGraph Workflow
export const tripGraph = new StateGraph(TripState)

  // Register nodes
  .addNode("research_node", researchNode, retry)
  .addNode("itinerary_node", itineraryNode, retry)
  .addNode("budget_node", budgetNode, retry)
  .addNode("image_node", imageNode)
  .addNode("map_node", mapNode)

  // Connect nodes
  .addEdge(START, "research_node")
  .addEdge("research_node", "itinerary_node")
  .addEdge("itinerary_node", "budget_node")
  .addEdge("budget_node", "image_node")
  .addEdge("image_node", "map_node")
  .addEdge("map_node", END)

  .compile();
// export const testTripGraph = async () => {

//   console.time("Trip Generation Time");

//   try {

//     const input = {
//       origin: "Delhi",
//       destination: "Manali, Himachal Pradesh",
//       startDate: "2026-12-25",
//       endDate: "2026-12-29",
//       travellers: 2,
//       budget: 25000,
//       style: "Comfortable" as const,
//       interests: ["Mountains", "Adventure", "Nature"],
//       notes: "Prefer overnight Volvo bus",
//     };

//     // Print user input
//     console.log("\n========== TRIP INPUT ==========");
//     console.log(JSON.stringify(input, null, 2));

//     // Execute LangGraph
//     const result = await tripGraph.invoke({
//       input,
//     });

//     // Research Agent response
//     console.log("\n========== RESEARCH DATA ==========");
//     console.log(JSON.stringify(result.research, null, 2));

//     // Itinerary Agent response
//     console.log("\n========== ITINERARY DATA ==========");
//     console.log(JSON.stringify(result.itinerary, null, 2));

//     // Budget Agent response
//     console.log("\n========== BUDGET DATA ==========");
//     console.log(JSON.stringify(result.budget, null, 2));

//     // Image Agent response
//     console.log("\n========== IMAGE DATA ==========");
//     console.log(JSON.stringify(result.images, null, 2));

//     // Map Agent response
//     console.log("\n========== MAP DATA ==========");
//     console.log(JSON.stringify(result.map, null, 2));

//     // Combine all agent responses
//     const trip = {
//       ...result.input,
//       ...result.research,
//       ...result.itinerary,
//       ...result.map,
//     };

//     // Final response
//     console.log("\n========== FINAL TRIP DATA ==========");
//     console.log(JSON.stringify(trip, null, 2));

//     // Budget summary
//     console.log("\n========== TRIP SUMMARY ==========");

//     console.table({
//       Destination: trip.destination,
//       Days: trip.days,
//       Nights: trip.nights,
//       Travellers: trip.travellers,
//       UserBudget: trip.budget,
//       EstimatedCost: trip.estimated,
//       RemainingBudget: trip.budget - trip.estimated,
//       WithinBudget: trip.estimated <= trip.budget,
//     });

//     console.log("\nAll 5 Agents Executed Successfully");

//   } catch (error) {

//     console.error("Trip generation failed:", error);

//   } finally {

//     console.timeEnd("Trip Generation Time");
//   }
// };
/*
  COMPLETE LANGGRAPH FLOW

              START
                |
          Research Agent
                |
         Itinerary Agent
                |
          Budget Agent <---------+
                |                |
          Check Budget           |
           /         \           |
        Within      Exceeds      |
        Budget       Budget      |
           |            |        |
           |       Optimize -----+
           |       (Max 1 Time)
           |
       Image Agent
           |
        Map Agent
           |
          END

  If budget still exceeds after optimization,
  continue with the estimated cost and warning.
*/
