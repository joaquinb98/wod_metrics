import { z } from "zod";
import type { ExerciseCategory } from "@/types/database";
import { idSchema, nonEmptyStringSchema } from "@/lib/validation/common";

const categoryValues: [ExerciseCategory, ...ExerciseCategory[]] = ["weightlifting", "gym", "gymnastics"];

export const exerciseCategorySchema = z.enum(categoryValues);

export const createExerciseSchema = z.object({
  name: nonEmptyStringSchema,
  category: exerciseCategorySchema
});

export const updateExerciseSchema = z
  .object({
    id: idSchema,
    name: nonEmptyStringSchema.optional(),
    category: exerciseCategorySchema.optional()
  })
  .refine((value) => value.name !== undefined || value.category !== undefined, {
    message: "At least one field is required to update an exercise."
  });

export const deleteExerciseSchema = z.object({
  id: idSchema
});

export type CreateExerciseInput = z.infer<typeof createExerciseSchema>;
export type UpdateExerciseInput = z.infer<typeof updateExerciseSchema>;
export type DeleteExerciseInput = z.infer<typeof deleteExerciseSchema>;
