import { z } from "zod";

/** OpenAI often emits `null` for absent optional numbers; we normalize to `undefined`. */
function optionalNumber(min: number, max: number) {
  return z
    .union([z.number().min(min).max(max), z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v));
}

/** Raw rows from the LLM (JSON). */
export const wodLlmItemSchema = z.object({
  /** Verbatim exercise name or phrase from the WOD, e.g. "Back Squat" */
  exerciseMention: z.string(),
  /** Best matching `id` from the provided catalog, or null if no good match. */
  matchedExerciseId: z.string().uuid().nullable(),
  matchConfidence: z.enum(["high", "medium", "low", "none"]),
  /**
   * percent_1rm: single % of 1RM
   * percent_1rm_range: e.g. 65-70%
   * rpe: RPE or @10 style where % cannot be derived without tables
   * bodyweight: air squat, etc.
   * fixed_load: e.g. "50/35 lb DB" — no 1RM from our log
   * conditioning: AMRAP / time, no % 1RM
   * none: no load planning needed
   */
  loadIntent: z.enum([
    "percent_1rm",
    "percent_1rm_range",
    "rpe",
    "bodyweight",
    "fixed_load",
    "conditioning",
    "unclear",
    "none"
  ]),
  percentMin: optionalNumber(0, 200),
  percentMax: optionalNumber(0, 200),
  /** When a single % is given, e.g. 80% */
  singlePercent: optionalNumber(0, 200),
  rpe: optionalNumber(0, 10),
  /** Relevant WOD line(s) */
  rawSnippet: z.string(),
  /** True if estimated kg could be derived from % × user 1RM (when 1RM exists) */
  needsUser1Rm: z.boolean()
});

export const wodLlmResponseSchema = z.object({
  items: z.array(wodLlmItemSchema)
});

export type WodLlmItem = z.infer<typeof wodLlmItemSchema>;
