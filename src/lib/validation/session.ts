import { z } from "zod";
import {
  idSchema,
  isoDateSchema,
  nonEmptyStringSchema,
  nonNegativeNumberSchema,
  positiveIntSchema
} from "@/lib/validation/common";

export const sessionSetInputSchema = z.object({
  reps: positiveIntSchema,
  weight: nonNegativeNumberSchema.nullable().optional(),
  weightUnit: z.enum(["kg", "lb"]).optional().default("kg")
});

export const createSessionSchema = z.object({
  exerciseId: idSchema,
  date: isoDateSchema,
  comment: nonEmptyStringSchema.max(1000).nullable().optional(),
  sets: z.array(sessionSetInputSchema).min(1)
});

export const updateSessionSchema = z.object({
  sessionId: idSchema,
  date: isoDateSchema.optional(),
  comment: nonEmptyStringSchema.max(1000).nullable().optional(),
  sets: z.array(sessionSetInputSchema).min(1).optional()
});

export const deleteSessionSchema = z.object({
  sessionId: idSchema
});

export type SessionSetInput = z.infer<typeof sessionSetInputSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
export type DeleteSessionInput = z.infer<typeof deleteSessionSchema>;
