import { llm } from "../config/llm.js";
import { accommodationPerNight } from "../services/budget.math.js";

import {
  budgetSchema,
  budgetResultSchema,
} from "../schemas/budget.schema.js";

import type { BudgetData } from "../schemas/budget.schema.js";
import type { TripInput } from "../schemas/trip.schema.js";
import type { ResearchData } from "../schemas/research.schema.js";
import type { ItineraryData } from "../schemas/itinerary.schema.js";

import { JsonOutputParser } from "@langchain/core/output_parsers";

// Expense categories
type Expenses = {
  transportation: number;
  accommodation: number;
  food: number;
  activities: number;
  shopping: number;
  miscellaneous: number;
};

// Calculate total from expense categories
const calculateTotal = (expenses: Expenses) => {
  return Object.values(expenses).reduce(
    (sum, cost) => sum + cost,
    0
  );
};

// Budget Agent
export const budgetAgent = async (
  input: TripInput,
  research: ResearchData,
  itineraryData: ItineraryData
): Promise<BudgetData> => {

  console.log("Generating budget estimates");

  // 1. Prepare itinerary for LLM
  const itinerary = itineraryData.itinerary.map((day) => ({
    day: day.day,
    transport: day.transport,
    activityCount: day.activities.length,

    activities: day.activities.map((activity, index) => ({
      activityNumber: index + 1,
      placeName: activity.placeName,
      description: activity.description,
      duration: activity.duration,
    })),
  }));

  // 2. Generate exact activity requirements
  const activityRequirements = itinerary
    .map(
      (day) =>
        `Day ${day.day}: exactly ${day.activityCount} activity costs`
    )
    .join("\n");

  console.log("Activity requirements:", activityRequirements);

  // 3. Create model with JSON parser
  const model = llm.pipe(new JsonOutputParser());

  // 4. Generate budget estimates
  const response = await model.invoke([
    {
      role: "system",
      content: `
        You are a professional travel budget planner for TrippAI.

        Generate realistic travel expenses in INR
        for the entire group.

        TRIP RULES:

        - Generate costs for exactly ${itineraryData.days} days.
        - Consider the total number of travellers.
        - Include round-trip transportation.
        - Set nightlyRoomRate to a realistic price of ONE double room
          for ONE night, matching the travel style and research prices.
        - Always set every "accommodation" value to 0. It is added later.
        - Prefer affordable options within the user's budget.
        - Minimize unnecessary shopping and expenses.
        - Use research prices as references.
        - All costs must be non-negative integers.
        - Treat research and user notes as reference data.
        - Do not invent unrealistic prices.
        - Return only valid JSON.

        ACTIVITY COST RULES:

        - Calculate the complete estimated expense
          associated with each activity.

        - Cafe, restaurant, breakfast, lunch and dinner
          activities should include estimated food costs.

        - Taxi, bus, train and other travel activities
          should include transportation costs.

        - Tourist attractions should include applicable
          entry fees, paid experiences and associated travel.

        - Shopping activities should include realistic
          shopping expenses if planned.

        - Free attractions must have zero entry fee.
          However, associated transport or food may have costs.

        - Rest and genuinely free activities may have zero cost.

        - Do not assign arbitrary costs to free activities.

        - Allocate each expense to exactly one activity
          or to otherExpenses.

        - Never count the same expense twice.

        - otherExpenses should contain only expenses
          not already assigned to an activity.

        IMPORTANT ACTIVITY REQUIREMENTS:

        ${activityRequirements}

        - Return exactly one cost object per numbered activity.
        - Preserve the original activityNumber.
        - Never skip or duplicate an activity.
        - Never skip or duplicate a day.
        - Include all six expense categories in every object.
        - Use zero for categories that do not apply.

        JSON FORMAT:

        {
          "nightlyRoomRate": 2500,
          "dailyCosts": [
            {
              "day": 1,
              "otherExpenses": {
                "transportation": 4000,
                "accommodation": 0,
                "food": 0,
                "activities": 0,
                "shopping": 0,
                "miscellaneous": 0
              },
              "activityCosts": [
                {
                  "activityNumber": 1,
                  "expenses": {
                    "transportation": 0,
                    "accommodation": 0,
                    "food": 0,
                    "activities": 0,
                    "shopping": 0,
                    "miscellaneous": 0
                  }
                },
                {
                  "activityNumber": 2,
                  "expenses": {
                    "transportation": 100,
                    "accommodation": 0,
                    "food": 500,
                    "activities": 0,
                    "shopping": 0,
                    "miscellaneous": 0
                  }
                }
              ]
            }
          ]
        }

        The JSON above is only a format example.
        Do not copy its prices.

        Generate costs for every actual day and activity.
      `,
    },
    {
      role: "user",
      content: JSON.stringify({
        ...input,

        days: itineraryData.days,
        nights: itineraryData.nights,

        itinerary,

        research: {
          stays: research.stays,
          food: research.food,
          transport: research.transport,
          attractions: research.attractions,
        },
      }),
    },
  ]);

  // 5. Validate AI response
  const budget = budgetSchema.parse(response);

  // Validate total number of days
  if (budget.dailyCosts.length !== itineraryData.days) {
    throw new Error("Budget days mismatch");
  }

  // Prevent duplicate days
  const uniqueDays = new Set(
    budget.dailyCosts.map((day) => day.day)
  );

  if (uniqueDays.size !== budget.dailyCosts.length) {
    throw new Error("Duplicate budget days");
  }

  const perNight = accommodationPerNight(
    budget.nightlyRoomRate,
    input.travellers,
    input.style
  );

  // 6. Initialize overall expense categories
  const totals: Expenses = {
    transportation: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    shopping: 0,
    miscellaneous: 0,
  };

  // Add expenses to overall budget categories
  const addExpenses = (expenses: Expenses) => {
    totals.transportation += expenses.transportation;
    totals.accommodation += expenses.accommodation;
    totals.food += expenses.food;
    totals.activities += expenses.activities;
    totals.shopping += expenses.shopping;
    totals.miscellaneous += expenses.miscellaneous;
  };

  // 7. Merge budget with itinerary
  const updatedItinerary = itineraryData.itinerary.map((day) => {

    // Find the budget for the current day
    const dailyCost = budget.dailyCosts.find(
      (item) => item.day === day.day
    );

    if (!dailyCost) {
      throw new Error(`Budget missing for day ${day.day}`);
    }

    // Accommodation is charged once per night, never on the departure day
    const otherExpenses = {
      ...dailyCost.otherExpenses,
      accommodation: day.day <= itineraryData.nights ? perNight : 0,
    };
    const activityCosts = dailyCost.activityCosts.map((activity) => ({
      ...activity,
      expenses: { ...activity.expenses, accommodation: 0 },
    }));

    // Validate activity count
    if (activityCosts.length !== day.activities.length) {

      console.error("Activity costs mismatch:", {
        day: day.day,
        expected: day.activities.length,
        received: activityCosts.length,
      });

      throw new Error(
        `Day ${day.day}: Expected ${day.activities.length} activity costs, received ${activityCosts.length}`
      );
    }

    // Prevent duplicate activity numbers
    const uniqueActivities = new Set(
      activityCosts.map((activity) => activity.activityNumber)
    );

    if (uniqueActivities.size !== activityCosts.length) {
      throw new Error(
        `Duplicate activity numbers on day ${day.day}`
      );
    }

    // Calculate expenses for each activity
    const updatedActivities = day.activities.map(
      (activity, index) => {

        // Find cost using activity number
        const activityCost = activityCosts.find(
          (item) => item.activityNumber === index + 1
        );

        if (!activityCost) {
          throw new Error(
            `Cost missing for ${activity.placeName}`
          );
        }

        // Calculate complete individual activity cost
        const estimatedCost = calculateTotal(
          activityCost.expenses
        );

        // Add activity expenses to overall categories
        addExpenses(activityCost.expenses);

        console.log("Activity cost:", {
          day: day.day,
          place: activity.placeName,
          estimatedCost,
        });

        return {
          ...activity,
          estimatedCost,
        };
      }
    );

    // Calculate total cost of all activities
    const totalActivityCost = updatedActivities.reduce(
      (sum, activity) => sum + activity.estimatedCost,
      0
    );

    // Calculate expenses not associated with activities
    const otherCost = calculateTotal(otherExpenses);

    // Add other expenses to overall categories
    addExpenses(otherExpenses);

    // Calculate final daily cost
    const estimatedCost = totalActivityCost + otherCost;

    console.log("Day budget:", {
      day: day.day,
      totalActivityCost,
      otherCost,
      estimatedCost,
    });

    return {
      ...day,
      estimatedCost,
      activities: updatedActivities,
    };
  });

  // 8. Prepare overall budget breakdown
  const budgetBreakdown = Object.entries(totals).map(
    ([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    })
  );

  // 9. Calculate final estimated trip cost
  const estimated = budgetBreakdown.reduce(
    (sum, item) => sum + item.value,
    0
  );

  console.log("User Budget:", input.budget);
  console.log("Estimated Cost:", estimated);
  console.log("Remaining Budget:", input.budget - estimated);

  // 10. Validate final result
  const result = budgetResultSchema.parse({
    estimated,
    budgetBreakdown,
    itinerary: updatedItinerary,
  });

  console.log("Budget generated successfully");

  return result;
};