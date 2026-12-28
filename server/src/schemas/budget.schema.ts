import { z } from "zod";
import { activitySchema } from "./itinerary.schema.js";

// Common expense categories
const expenseSchema = z.object({
  transportation: z.number().int().nonnegative(),
  accommodation: z.number().int().nonnegative(),
  food: z.number().int().nonnegative(),
  activities: z.number().int().nonnegative(),
  shopping: z.number().int().nonnegative(),
  miscellaneous: z.number().int().nonnegative(),
});

// Expenses for an individual activity
const activityCostSchema = z.object({
  activityNumber: z.number().int().positive(),
  expenses: expenseSchema,
});

// Validate LLM-generated budget
export const budgetSchema = z.object({
  // Typical price of one double room for one night
  nightlyRoomRate: z.number().nonnegative(),

  dailyCosts: z.array(
    z.object({
      day: z.number().int().positive(),

      // Expenses not associated with any activity
      otherExpenses: expenseSchema,

      // Individual activity expenses
      activityCosts: z.array(activityCostSchema),
    })
  ),
});

// Final budget result
export const budgetResultSchema = z.object({
  estimated: z.number().nonnegative(),

  budgetBreakdown: z.array(
    z.object({
      name: z.string(),
      value: z.number().nonnegative(),
    })
  ),

  itinerary: z.array(
    z.object({
      day: z.number().int().positive(),
      date: z.iso.date(),
      title: z.string(),
      transport: z.string(),
      estimatedCost: z.number().nonnegative(),

      activities: z.array(
        activitySchema.extend({
          estimatedCost: z.number().nonnegative(),
        })
      ),
    })
  ),
});

export type BudgetData = z.infer<typeof budgetResultSchema>;