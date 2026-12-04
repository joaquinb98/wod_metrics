import { z } from "zod";
import { parseDurationToSec } from "@/lib/metrics/run-format";
import { isoDateSchema, positiveIntSchema } from "@/lib/validation/common";
import { chooseBestExerciseMatch } from "@/server/planning/planning-tools";
import type { DbRow } from "@/types/database";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const LOG_PARSE_SYSTEM = `You extract a single workout log from the user's message for a fitness app.

Return JSON only:
{
  "kind": "none" | "strength" | "run",
  "date": "YYYY-MM-DD" or null (null = use today),
  "exerciseQuery": string or null (strength only),
  "sets": array or null (strength only),
  "comment": string|null,
  "runType": "outdoor"|"indoor"|"intervals" or null,
  "distanceKm": number or null,
  "distanceM": number or null,
  "durationSec": number or null,
  "durationText": "mm:ss" or "h:mm:ss" or null (total time),
  "paceText": "mm:ss" or null (uniform pace per km),
  "splitGroups": [{ "kmCount": number, "paceText": "mm:ss" }] or null,
  "avgHr": number|null,
  "maxHr": number|null,
  "notes": string|null,
  "rationale": string
}

Rules:
- kind=none if the user is asking for advice, a WOD, analysis, or is NOT clearly logging a completed workout.
- For unused fields, omit them or set null (never invent strength fields on a run, or run fields on strength).
- strength: one exercise only. Expand language like "2 rounds of 10 reps @ 10kg" or "3 series de 10 reps con 60 kg" into sets.
  Prefer one set entry with rounds/series count, e.g. { "reps": 10, "weight": 60, "weightUnit": "kg", "rounds": 3 }.
- CRITICAL: if the user mentions a load (kg, kilos, lb, pounds, "con 60 kg", "@ 60kg"), you MUST put that number in weight. Never set weight to null when a load was stated.
- Only set weight to null for true bodyweight work with no external load.
- Prefer kg unless the user clearly used lb/pounds.
- run: need distance plus duration, OR distance plus uniform pace, OR splitGroups with km segments at different paces.
  Convert miles to km (1 mi = 1.60934 km) into distanceKm.
  Examples:
  - "10 km in 42:18" → distanceKm + durationText
  - "10 km at 5:30 /km" → distanceKm + paceText
  - "first 3 km at 5:50 and last 2 at 6:50" → splitGroups: [{kmCount:3,paceText:"5:50"},{kmCount:2,paceText:"6:50"}]
    (distanceKm can be sum of kmCount; do not invent a single paceText when paces differ)
  - If the user describes interval/segment paces, fill splitGroups in order and set runType to "intervals" when they said intervals; otherwise "outdoor" is fine.
- Do not invent numbers that were not stated or clearly implied.
- If the message mixes advice with a log, still extract the log when clear.`;

/** OpenAI often emits `null` for unused optional fields. */
function nullishString() {
  return z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v == null || v === "" ? undefined : v));
}

function nullishNumber() {
  return z
    .union([z.number(), z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v));
}

/** Raw model output before server-side normalization. */
export const llmLogParseSchema = z.object({
  kind: z.enum(["none", "strength", "run"]),
  date: z.union([isoDateSchema, z.null()]).optional(),
  exerciseQuery: nullishString(),
  sets: z
    .union([
      z.array(
        z.object({
          reps: positiveIntSchema,
          // Models sometimes emit weight as a string ("60") or null.
          weight: z
            .union([z.number().min(0), z.string(), z.null()])
            .optional()
            .transform((v) => {
              if (v == null || v === "") return null;
              if (typeof v === "number") return v;
              const n = Number(String(v).replace(",", "."));
              return Number.isFinite(n) ? n : null;
            }),
          weightUnit: z.enum(["kg", "lb"]).optional().default("kg"),
          rounds: positiveIntSchema.optional()
        })
      ),
      z.null()
    ])
    .optional()
    .transform((v) => (v == null ? undefined : v)),
  comment: z.union([z.string(), z.null()]).optional(),
  runType: z
    .union([z.enum(["outdoor", "indoor", "intervals"]), z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v)),
  distanceKm: nullishNumber(),
  distanceM: nullishNumber(),
  durationSec: z
    .union([positiveIntSchema, z.null()])
    .optional()
    .transform((v) => (v == null ? undefined : v)),
  durationText: nullishString(),
  paceText: nullishString(),
  splitGroups: z
    .union([
      z.array(
        z.object({
          kmCount: z.number().positive(),
          paceText: z.string().min(1)
        })
      ),
      z.null()
    ])
    .optional()
    .transform((v) => (v == null ? undefined : v)),
  avgHr: z.union([z.number().int().positive().max(250), z.null()]).optional(),
  maxHr: z.union([z.number().int().positive().max(250), z.null()]).optional(),
  notes: z.union([z.string(), z.null()]).optional(),
  rationale: nullishString()
});

export type LlmLogParse = z.infer<typeof llmLogParseSchema>;

export type ProposedStrengthLog = {
  kind: "strength";
  date: string;
  exerciseId: string | null;
  exerciseName: string;
  matchConfidence: "high" | "none";
  sets: Array<{ reps: number; weight: number | null; weightUnit: "kg" | "lb" }>;
  comment: string | null;
};

export type ProposedRunSplit = {
  distanceM: number;
  durationSec: number;
  avgHr: number | null;
};

export type ProposedRunLog = {
  kind: "run";
  date: string;
  runType: "outdoor" | "indoor" | "intervals";
  distanceM: number;
  durationSec: number;
  avgHr: number | null;
  maxHr: number | null;
  notes: string | null;
  /** Per-km (or partial) splits expanded from pace segments */
  splits: ProposedRunSplit[];
};

export type ProposedLog = ProposedStrengthLog | ProposedRunLog;

export const proposedStrengthLogSchema = z.object({
  kind: z.literal("strength"),
  date: isoDateSchema,
  exerciseId: z.string().uuid().nullable(),
  exerciseName: z.string().min(1),
  matchConfidence: z.enum(["high", "none"]),
  sets: z
    .array(
      z.object({
        reps: positiveIntSchema,
        weight: z.number().min(0).nullable(),
        weightUnit: z.enum(["kg", "lb"])
      })
    )
    .min(1),
  comment: z.string().nullable()
});

export const proposedRunLogSchema = z.object({
  kind: z.literal("run"),
  date: isoDateSchema,
  runType: z.enum(["outdoor", "indoor", "intervals"]),
  distanceM: z.number().positive(),
  durationSec: positiveIntSchema,
  avgHr: z.number().int().positive().max(250).nullable(),
  maxHr: z.number().int().positive().max(250).nullable(),
  notes: z.string().nullable(),
  splits: z
    .array(
      z.object({
        distanceM: z.number().positive(),
        durationSec: positiveIntSchema,
        avgHr: z.number().int().positive().max(250).nullable()
      })
    )
    .default([])
});

export const proposedLogSchema = z.discriminatedUnion("kind", [proposedStrengthLogSchema, proposedRunLogSchema]);

export const confirmPlanningLogSchema = z.object({
  log: proposedLogSchema
});

export function looksLikeLogIntent(message: string): boolean {
  const m = message.toLowerCase();
  if (/\b(log|logged|record|guardar|registr(?:ar|a|é|e)?)\b/.test(m)) return true;
  if (/\b(he\s+corrido|ran|corrido|corrí|corri)\b/.test(m) && /\d/.test(m)) return true;
  if (
    /\b(he\s+hecho|hice|did|completed|finished)\b/.test(m) &&
    /\b(reps?|sets?|rondas?|kg|lb|pounds?)\b/.test(m)
  ) {
    return true;
  }
  if (/\d+(?:\.\d+)?\s*(km|kilometers?|miles?|mi)\b/.test(m) && /\d+:\d+/.test(m)) return true;
  if (/\b(primer(?:os)?|últim(?:os)?|ultim(?:os)?|first|last|interval)\b/.test(m) && /\d+:\d+/.test(m)) {
    return true;
  }
  if (/\b\d+\s*[x×]\s*\d+\b/.test(m) && /\b(kg|lb|reps?)\b/.test(m)) return true;
  return false;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function expandSets(
  sets: NonNullable<LlmLogParse["sets"]>
): Array<{ reps: number; weight: number | null; weightUnit: "kg" | "lb" }> {
  const out: Array<{ reps: number; weight: number | null; weightUnit: "kg" | "lb" }> = [];
  for (const setEntry of sets) {
    const rounds = setEntry.rounds ?? 1;
    const weight = setEntry.weight ?? null;
    const weightUnit = setEntry.weightUnit ?? "kg";
    for (let i = 0; i < rounds; i++) {
      out.push({ reps: setEntry.reps, weight, weightUnit });
    }
  }
  return out;
}

/** Recover load from the raw user message when the model drops weight. */
export function extractLoadFromMessage(message: string): { weight: number; weightUnit: "kg" | "lb" } | null {
  const m = message.toLowerCase();
  // "60 kg", "60kg", "con 60 kilos", "@ 60 kg"
  const kgMatch = m.match(
    /(?:@|at|con|with|a)?\s*(\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?|kilograms?)\b/
  );
  if (kgMatch) {
    const weight = Number(kgMatch[1].replace(",", "."));
    if (Number.isFinite(weight) && weight > 0) return { weight, weightUnit: "kg" };
  }
  const lbMatch = m.match(
    /(?:@|at|con|with|a)?\s*(\d+(?:[.,]\d+)?)\s*(?:lb|lbs|pounds?)\b/
  );
  if (lbMatch) {
    const weight = Number(lbMatch[1].replace(",", "."));
    if (Number.isFinite(weight) && weight > 0) return { weight, weightUnit: "lb" };
  }
  return null;
}

function applyLoadFallback(
  sets: Array<{ reps: number; weight: number | null; weightUnit: "kg" | "lb" }>,
  message?: string
) {
  if (!message) return sets;
  const missing = sets.some((s) => s.weight == null);
  if (!missing) return sets;
  const load = extractLoadFromMessage(message);
  if (!load) return sets;
  return sets.map((s) =>
    s.weight == null ? { ...s, weight: load.weight, weightUnit: load.weightUnit } : s
  );
}

/** Pure normalization used by tests and the OpenAI path. */
export function normalizeParsedLog(
  raw: LlmLogParse,
  exercises: DbRow<"exercise">[],
  today = todayIsoDate(),
  sourceMessage?: string
): ProposedLog | null {
  if (raw.kind === "none") return null;

  const date = raw.date && isoDateSchema.safeParse(raw.date).success ? raw.date : today;

  if (raw.kind === "strength") {
    const query = raw.exerciseQuery?.trim() ?? "";
    if (!query || !raw.sets?.length) return null;
    let sets = expandSets(raw.sets);
    sets = applyLoadFallback(sets, sourceMessage);
    if (sets.length === 0) return null;

    const matched = chooseBestExerciseMatch(query, exercises);
    return {
      kind: "strength",
      date,
      exerciseId: matched?.id ?? null,
      exerciseName: matched?.name ?? query,
      matchConfidence: matched ? "high" : "none",
      sets,
      comment: raw.comment?.trim() ? raw.comment.trim() : null
    };
  }

  // run — expand km pace segments into per-km splits when provided
  const splits: ProposedRunSplit[] = [];
  if (raw.splitGroups?.length) {
    for (const group of raw.splitGroups) {
      const paceSec = parseDurationToSec(group.paceText);
      if (paceSec == null || paceSec <= 0 || group.kmCount <= 0) {
        return null;
      }
      // Support fractional kmCount (e.g. 0.5) as one partial split; integers → one split per km.
      const wholeKm = Math.floor(group.kmCount);
      const fraction = group.kmCount - wholeKm;
      for (let i = 0; i < wholeKm; i++) {
        splits.push({
          distanceM: 1000,
          durationSec: paceSec,
          avgHr: null
        });
      }
      if (fraction > 0.001) {
        splits.push({
          distanceM: Math.round(fraction * 1000 * 1000) / 1000,
          durationSec: Math.max(1, Math.round(fraction * paceSec)),
          avgHr: null
        });
      }
    }
  }

  let distanceM = raw.distanceM;
  if ((distanceM == null || distanceM <= 0) && raw.distanceKm != null && raw.distanceKm > 0) {
    distanceM = Math.round(raw.distanceKm * 1000 * 1000) / 1000;
  }
  if ((distanceM == null || distanceM <= 0) && splits.length > 0) {
    distanceM = splits.reduce((sum, s) => sum + s.distanceM, 0);
  }

  let durationSec = raw.durationSec ?? null;
  if ((durationSec == null || durationSec <= 0) && raw.durationText) {
    durationSec = parseDurationToSec(raw.durationText);
  }
  // Derive total time from distance × pace/km when user only gave uniform pace.
  if ((durationSec == null || durationSec <= 0) && distanceM != null && distanceM > 0 && raw.paceText) {
    const paceSec = parseDurationToSec(raw.paceText);
    if (paceSec != null && paceSec > 0) {
      durationSec = Math.round((distanceM / 1000) * paceSec);
    }
  }
  if ((durationSec == null || durationSec <= 0) && splits.length > 0) {
    durationSec = splits.reduce((sum, s) => sum + s.durationSec, 0);
  }

  if (distanceM == null || distanceM <= 0 || durationSec == null || durationSec <= 0) {
    return null;
  }

  // If only a uniform pace was given (no groups), optionally materialize even km splits.
  if (splits.length === 0 && raw.paceText && Number.isInteger(distanceM / 1000)) {
    const paceSec = parseDurationToSec(raw.paceText);
    const kmCount = Math.round(distanceM / 1000);
    if (paceSec != null && paceSec > 0 && kmCount > 0) {
      for (let i = 0; i < kmCount; i++) {
        splits.push({ distanceM: 1000, durationSec: paceSec, avgHr: null });
      }
    }
  }

  return {
    kind: "run",
    date,
    runType: raw.runType ?? (raw.splitGroups && raw.splitGroups.length > 1 ? "intervals" : "outdoor"),
    distanceM,
    durationSec,
    avgHr: raw.avgHr ?? null,
    maxHr: raw.maxHr ?? null,
    notes: raw.notes?.trim() ? raw.notes.trim() : null,
    splits
  };
}

export const ALLOWED_WORKOUT_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export type WorkoutImageMime = (typeof ALLOWED_WORKOUT_IMAGE_MIME)[number];

/** @deprecated Use ALLOWED_WORKOUT_IMAGE_MIME */
export const ALLOWED_RUN_SCREENSHOT_MIME = ALLOWED_WORKOUT_IMAGE_MIME;
/** @deprecated Use WorkoutImageMime */
export type RunScreenshotMime = WorkoutImageMime;

/** ~3.5MB raw base64 payload ceiling for chat uploads. */
export const MAX_WORKOUT_IMAGE_BASE64_CHARS = 3_500_000;
/** @deprecated Use MAX_WORKOUT_IMAGE_BASE64_CHARS */
export const MAX_RUN_SCREENSHOT_BASE64_CHARS = MAX_WORKOUT_IMAGE_BASE64_CHARS;

const MAX_VISION_LOGS = 8;

const WORKOUT_IMAGE_SYSTEM = `${LOG_PARSE_SYSTEM}

You are reading a workout photo. It may be:
1) An Apple Watch / Apple Fitness / similar run summary screenshot, OR
2) A CrossFit gym whiteboard / WOD board / handwritten or printed list of strength or gymnastics movements.

Return JSON only in this shape:
{
  "logs": [ /* 0..${MAX_VISION_LOGS} objects with the same fields as a single log parse above */ ]
}

Rules for images:
- Run / walk summary with distance and time → one log with kind="run".
  Read visible numbers carefully: total distance, total duration, average/best pace, avg/max heart rate, calories, elevation, and km splits if shown.
  If only average pace and distance are visible, use distanceKm + paceText (or durationText if total time is shown).
  If a splits list is visible, fill splitGroups (or one group per km with that km's pace).
- CrossFit whiteboard / WOD / movement list → one kind="strength" log PER distinct exercise/movement (max ${MAX_VISION_LOGS}).
  Prefer matching names from the provided exercises catalog via exerciseQuery.
  For prescription schemes like 21-15-9 or "3x10", expand into sets (use rounds when helpful).
  If loads are written, put them in weight; if bodyweight or no load is shown, weight=null.
  Do not invent kilos or reps that are not readable. Put WOD name / board context in comment when useful.
- If the image is not a workout summary or board, return { "logs": [] }.
- Never mix invented stats. Prefer fewer accurate logs over guessing.`;

export const llmVisionLogParseSchema = z.object({
  logs: z.array(llmLogParseSchema).max(MAX_VISION_LOGS)
});

export type LlmVisionLogParse = z.infer<typeof llmVisionLogParseSchema>;

export type PlanningChatImage = {
  mimeType: WorkoutImageMime;
  /** Raw base64 without data: URL prefix */
  base64: string;
};

/** Normalize a multi-log vision response into ProposedLog drafts. */
export function normalizeVisionParsedLogs(
  raw: LlmVisionLogParse,
  exercises: DbRow<"exercise">[],
  today = todayIsoDate(),
  sourceMessage?: string
): ProposedLog[] {
  const out: ProposedLog[] = [];
  for (const item of raw.logs) {
    if (item.kind === "none") continue;
    const normalized = normalizeParsedLog(item, exercises, today, sourceMessage);
    if (normalized) out.push(normalized);
  }
  return out;
}

function toDataUrl(image: PlanningChatImage): string {
  return `data:${image.mimeType};base64,${image.base64}`;
}

export async function parseWorkoutLogFromMessage(options: {
  apiKey: string;
  model: string;
  message: string;
  today: string;
  exercises: Array<{ id: string; name: string; category: string }>;
}): Promise<ProposedLog | null> {
  if (!looksLikeLogIntent(options.message)) {
    return null;
  }

  const catalog = options.exercises.map((e) => ({ id: e.id, name: e.name, category: e.category }));
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: options.model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: LOG_PARSE_SYSTEM },
        {
          role: "user",
          content: `Today's date (ISO): ${options.today}\nExercises catalog (JSON):\n${JSON.stringify(catalog)}\n\nUser message:\n${options.message}`
        }
      ]
    })
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenAI log-parse error ${res.status}: ${t.slice(0, 500)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    return null;
  }

  try {
    const parsed = llmLogParseSchema.parse(JSON.parse(content) as unknown);
    return normalizeParsedLog(
      parsed,
      options.exercises as DbRow<"exercise">[],
      options.today,
      options.message
    );
  } catch {
    // Malformed model JSON should not break the coaching reply.
    return null;
  }
}

/** Vision parse of a run screenshot or CrossFit whiteboard → proposed log drafts. */
export async function parseWorkoutLogFromScreenshot(options: {
  apiKey: string;
  model: string;
  image: PlanningChatImage;
  today: string;
  exercises: Array<{ id: string; name: string; category: string }>;
  caption?: string;
}): Promise<ProposedLog[]> {
  const caption =
    options.caption?.trim() ||
    "Please extract any completed workout (run summary or CrossFit whiteboard) from this image.";
  const catalog = options.exercises.map((e) => ({ id: e.id, name: e.name, category: e.category }));
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: options.model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: WORKOUT_IMAGE_SYSTEM },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Today's date (ISO): ${options.today}\nExercises catalog (JSON):\n${JSON.stringify(catalog)}\n\nUser caption (optional):\n${caption}`
            },
            {
              type: "image_url",
              image_url: { url: toDataUrl(options.image), detail: "high" }
            }
          ]
        }
      ]
    })
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenAI vision log-parse error ${res.status}: ${t.slice(0, 500)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    return [];
  }

  try {
    const parsed = llmVisionLogParseSchema.parse(JSON.parse(content) as unknown);
    return normalizeVisionParsedLogs(
      parsed,
      options.exercises as DbRow<"exercise">[],
      options.today,
      caption
    );
  } catch {
    return [];
  }
}

/** @deprecated Use parseWorkoutLogFromScreenshot */
export async function parseRunLogFromScreenshot(
  options: Omit<Parameters<typeof parseWorkoutLogFromScreenshot>[0], "exercises"> & {
    exercises?: Array<{ id: string; name: string; category: string }>;
  }
): Promise<ProposedLog | null> {
  const logs = await parseWorkoutLogFromScreenshot({
    ...options,
    exercises: options.exercises ?? []
  });
  return logs[0] ?? null;
}

export function formatProposedLogSummary(log: ProposedLog): string {
  if (log.kind === "strength") {
    const setLines = log.sets
      .map((s, i) => {
        const load = s.weight == null ? "bodyweight" : `${s.weight} ${s.weightUnit}`;
        return `  ${i + 1}. ${s.reps} reps @ ${load}`;
      })
      .join("\n");
    const matchNote =
      log.matchConfidence === "none"
        ? `\n(No matching exercise in catalog for "${log.exerciseName}" — create it before confirming.)`
        : "";
    return `Proposed strength log (${log.date})\n${log.exerciseName}\n${setLines}${matchNote}`;
  }

  const km = Math.round((log.distanceM / 1000) * 1000) / 1000;
  const splitLines =
    log.splits.length > 0
      ? `\nSplits:\n${log.splits
          .map((s, i) => {
            const pace = s.distanceM > 0 ? Math.round((s.durationSec / (s.distanceM / 1000)) * 10) / 10 : 0;
            const paceLabel = `${Math.floor(pace / 60)}:${String(Math.round(pace % 60)).padStart(2, "0")}`;
            return `  Km ${i + 1}: ${paceLabel}/km`;
          })
          .join("\n")}`
      : "";
  return `Proposed run log (${log.date})\n${log.runType}: ${km} km in ${log.durationSec}s${splitLines}`;
}
