import { z } from "zod";

export const planningToolNameSchema = z.enum([
  "getExerciseByNameOrAlias",
  "getLastSessionForExercise",
  "getRecentSessionsForExercise",
  "searchSessionsByTextOrDate",
  "getExerciseTrendSummary",
  "getRecentTrainingSummary"
]);

export const planningToolCallSchema = z.object({
  tool: planningToolNameSchema,
  args: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({})
});

export const planningToolDecisionSchema = z.object({
  needsTools: z.boolean(),
  answerDirectly: z.boolean(),
  toolCalls: z.array(planningToolCallSchema).max(4),
  rationale: z.string().default("")
});

export type PlanningToolName = z.infer<typeof planningToolNameSchema>;
export type PlanningToolCall = z.infer<typeof planningToolCallSchema>;
export type PlanningToolDecision = z.infer<typeof planningToolDecisionSchema>;
