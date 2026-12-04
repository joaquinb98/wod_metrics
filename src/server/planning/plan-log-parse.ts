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
  "exerciseQuery": string (strength only — exercise name as said by the user),
  "sets": [{ "reps": number, "weight": number|null, "weightUnit": "kg"|"lb", "rounds": number? }] (strength only),
  "comment": string|null (strength optional),
  "runType": "outdoor"|"indoor"|"intervals" (run only, default outdoor),
  "distanceKm": number (run — preferred),
  "distanceM": number (run — alternative),
  "durationSec": number (run — if known as seconds),
  "durationText": "mm:ss" or "h:mm:ss" (run — preferred when user says time that way),
  "avgHr": number|null,
  "maxHr": number|null,
  "notes": string|null,
  "rationale": string
}

Rules:
- kind=none if the user is asking for advice, a WOD, analysis, or is NOT clearly logging a completed workout.
- strength: one exercise only. Expand language like "2 rounds of 10 reps @ 10kg" into sets (use rounds on one set entry, or emit multiple identical sets).
- If weight is bodyweight / no load, set weight to null.
- Prefer kg unless the user clearly used lb/pounds.
- run: require both distance and duration when possible. Convert miles to km (1 mi = 1.60934 km) into distanceKm.
- Do not invent numbers that were not stated or clearly implied.
- If the message mixes advice with a log, still extract the log when clear.`;

/** Raw model output before server-side normalization. */
export const llmLogParseSchema = z.object({
  kind: z.enum(["none", "strength", "run"]),
  date: z.union([isoDateSchema, z.null()]).optional(),
  exerciseQuery: z.string().optional(),
  sets: z
    .array(
      z.object({
        reps: positiveIntSchema,
        weight: z.number().min(0).nullable().optional(),
        weightUnit: z.enum(["kg", "lb"]).optional().default("kg"),
        rounds: positiveIntSchema.optional()
      })
    )
    .optional(),
  comment: z.string().nullable().optional(),
  runType: z.enum(["outdoor", "indoor", "intervals"]).optional(),
  distanceKm: z.number().positive().optional(),
  distanceM: z.number().positive().optional(),
  durationSec: positiveIntSchema.optional(),
  durationText: z.string().optional(),
  avgHr: z.number().int().positive().max(250).nullable().optional(),
  maxHr: z.number().int().positive().max(250).nullable().optional(),
  notes: z.string().nullable().optional(),
  rationale: z.string().optional()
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

export type ProposedRunLog = {
  kind: "run";
  date: string;
  runType: "outdoor" | "indoor" | "intervals";
  distanceM: number;
  durationSec: number;
  avgHr: number | null;
  maxHr: number | null;
  notes: string | null;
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
  notes: z.string().nullable()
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

/** Pure normalization used by tests and the OpenAI path. */
export function normalizeParsedLog(
  raw: LlmLogParse,
  exercises: DbRow<"exercise">[],
  today = todayIsoDate()
): ProposedLog | null {
  if (raw.kind === "none") return null;

  const date = raw.date && isoDateSchema.safeParse(raw.date).success ? raw.date : today;

  if (raw.kind === "strength") {
    const query = raw.exerciseQuery?.trim() ?? "";
    if (!query || !raw.sets?.length) return null;
    const sets = expandSets(raw.sets);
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

  // run
  let distanceM = raw.distanceM;
  if (distanceM == null && raw.distanceKm != null) {
    distanceM = Math.round(raw.distanceKm * 1000 * 1000) / 1000;
  }
  let durationSec = raw.durationSec ?? null;
  if (durationSec == null && raw.durationText) {
    durationSec = parseDurationToSec(raw.durationText);
  }
  if (distanceM == null || distanceM <= 0 || durationSec == null || durationSec <= 0) {
    return null;
  }

  return {
    kind: "run",
    date,
    runType: raw.runType ?? "outdoor",
    distanceM,
    durationSec,
    avgHr: raw.avgHr ?? null,
    maxHr: raw.maxHr ?? null,
    notes: raw.notes?.trim() ? raw.notes.trim() : null
  };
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
    throw new Error("Empty log-parse model response");
  }

  const parsed = llmLogParseSchema.parse(JSON.parse(content) as unknown);
  return normalizeParsedLog(
    parsed,
    options.exercises as DbRow<"exercise">[],
    options.today
  );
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
  return `Proposed run log (${log.date})\n${log.runType}: ${km} km in ${log.durationSec}s`;
}
