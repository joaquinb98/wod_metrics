import { z } from "zod";

/** OpenAI often emits `null` for absent optional numbers; we normalize to `undefined`. */
function optionalNumber(min: number, max: number) {
  return z
    .union([z.number().min(min).max(max), z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v));
}

function optionalInteger(min: number, max: number) {
  return z
    .union([z.number().int().min(min).max(max), z.null()])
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
   * implicit_heavy: no explicit %, but language implies near-max intensity
   *   (e.g. "build to a heavy 5", "find your 5RM", "heavy triples", "work up to a max")
   * rpe: RPE or @10 style where % cannot be derived without tables
   * bodyweight: air squat, etc.
   * fixed_load: e.g. "50/35 lb DB" — no 1RM from our log
   * conditioning: AMRAP / time, no % 1RM
   * none: no load planning needed
   */
  loadIntent: z.enum([
    "percent_1rm",
    "percent_1rm_range",
    "implicit_heavy",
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
  /**
   * For implicit_heavy: LLM-estimated % range based on rep scheme.
   * E.g. "heavy 5" → impliedPercentMin=82, impliedPercentMax=88
   */
  impliedPercentMin: optionalNumber(0, 200),
  impliedPercentMax: optionalNumber(0, 200),
  /** Relevant WOD line(s) */
  rawSnippet: z.string(),
  /** Repetitions for one occurrence/set when explicitly stated and unambiguous. */
  prescribedReps: optionalInteger(1, 100_000),
  /** Fixed load per implement when explicitly stated and unambiguous. */
  prescribedWeight: optionalNumber(0, 10_000),
  prescribedWeightUnit: z
    .union([z.enum(["kg", "lb"]), z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v)),
  /** True if estimated kg could be derived from % × user 1RM (when 1RM exists) */
  needsUser1Rm: z.boolean()
});

export const wodLlmResponseSchema = z.object({
  items: z.array(wodLlmItemSchema)
});

export type WodLlmItem = z.infer<typeof wodLlmItemSchema>;
