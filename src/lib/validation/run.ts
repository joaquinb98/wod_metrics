import { z } from "zod";
import {
  idSchema,
  isoDateSchema,
  nonEmptyStringSchema,
  nonNegativeNumberSchema,
  positiveIntSchema
} from "@/lib/validation/common";

export const runTypeSchema = z.enum(["outdoor", "indoor", "intervals"]);

export const runSplitInputSchema = z.object({
  distanceM: z.number().positive(),
  durationSec: positiveIntSchema,
  avgHr: positiveIntSchema.max(250).nullable().optional()
});

export const createRunSchema = z.object({
  date: isoDateSchema,
  runType: runTypeSchema.default("outdoor"),
  distanceM: z.number().positive(),
  durationSec: positiveIntSchema,
  elevGainM: nonNegativeNumberSchema.nullable().optional(),
  avgHr: positiveIntSchema.max(250).nullable().optional(),
  maxHr: positiveIntSchema.max(250).nullable().optional(),
  calories: z.number().int().nonnegative().nullable().optional(),
  notes: nonEmptyStringSchema.max(2000).nullable().optional(),
  splits: z.array(runSplitInputSchema).optional().default([])
});

export const updateRunSchema = z.object({
  runId: idSchema,
  date: isoDateSchema.optional(),
  runType: runTypeSchema.optional(),
  distanceM: z.number().positive().optional(),
  durationSec: positiveIntSchema.optional(),
  elevGainM: nonNegativeNumberSchema.nullable().optional(),
  avgHr: positiveIntSchema.max(250).nullable().optional(),
  maxHr: positiveIntSchema.max(250).nullable().optional(),
  calories: z.number().int().nonnegative().nullable().optional(),
  notes: nonEmptyStringSchema.max(2000).nullable().optional(),
  splits: z.array(runSplitInputSchema).optional()
});

export const deleteRunSchema = z.object({
  runId: idSchema
});

export type RunSplitInput = z.infer<typeof runSplitInputSchema>;
export type CreateRunInput = z.infer<typeof createRunSchema>;
export type UpdateRunInput = z.infer<typeof updateRunSchema>;
export type DeleteRunInput = z.infer<typeof deleteRunSchema>;
