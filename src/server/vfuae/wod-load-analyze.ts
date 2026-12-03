import { wodLlmResponseSchema, type WodLlmItem } from "@/lib/vfuae/wod-load-schemas";
import { listExercises } from "@/server/repositories/exercise-repo";
import { getMaxRmValueForExercise } from "@/server/repositories/pr-log-repo";
import type { DbRow } from "@/types/database";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MAX_WOD_CHARS = 12_000;

export type SuggestedLoadRow = {
  llm: WodLlmItem;
  exercise: DbRow<"exercise"> | null;
  bestOneRmKg: number | null;
  /** Suggested working weight in kg (single target or min of range) */
  suggestedKg: number | null;
  suggestedKgMax: number | null;
  note: string;
};

const SYSTEM = `You are a strength / CrossFit WOD parser. The user will paste a WOD text and a JSON array of their exercises (id, name, category: weightlifting | gym | gymnastics).

Task:
1) Find EVERY distinct exercise or movement that a user could log, including strength lifts, gymnastics, running, rowing, bike, ski, carries, and other conditioning movements. If one line contains multiple movements, return one item for each movement.
2) For each movement, classify its loadIntent. Detect explicit percentages of 1RM, implicit heavy/max prescriptions, RPE, bodyweight, fixed loads, and conditioning.
3) Copy an explicitly stated and unambiguous repetition count into prescribedReps. Use repetitions for one occurrence/set, not a guessed total across rounds. Leave it null when only distance, calories, time, "max", or an ambiguous scheme is given.
4) Copy an explicitly stated and unambiguous fixed load per implement into prescribedWeight and prescribedWeightUnit. For "2x30 lb DB", use 30 and lb. For male/female alternatives such as "50/35 lb", leave prescribedWeight null because the athlete's choice is unknown.
5) Match exerciseMention to at most ONE catalog exercise by id (matchedExerciseId) when the name clearly refers to the same movement. If unsure, set matchedExerciseId to null and matchConfidence to "low" or "none". Never invent an id.
6) needsUser1Rm is true when loadIntent is percent_1rm, percent_1rm_range, OR implicit_heavy AND a matched exercise exists.
7) For gymnastics (bodyweight) or conditioning without load prescription, set loadIntent and needsUser1Rm false appropriately.
8) For implicit_heavy, set loadIntent to "implicit_heavy" and estimate a % range from the rep scheme using these guidelines:
   - 1RM / max single: impliedPercentMin=97, impliedPercentMax=100
   - heavy 2 / 2RM: impliedPercentMin=93, impliedPercentMax=97
   - heavy 3 / 3RM: impliedPercentMin=88, impliedPercentMax=93
   - heavy 4: impliedPercentMin=86, impliedPercentMax=90
   - heavy 5 / 5RM: impliedPercentMin=82, impliedPercentMax=87
   - heavy 6: impliedPercentMin=80, impliedPercentMax=85
   - heavy 8: impliedPercentMin=75, impliedPercentMax=80
   - heavy 10 / 10RM: impliedPercentMin=70, impliedPercentMax=75
   - "build to a heavy set" (rep count unknown): impliedPercentMin=80, impliedPercentMax=90
   DO NOT fill percentMin/percentMax/singlePercent for implicit_heavy items — use impliedPercentMin/impliedPercentMax instead.

Each item fields: exerciseMention (string), matchedExerciseId (uuid string or null), matchConfidence (high|medium|low|none), loadIntent (percent_1rm | percent_1rm_range | implicit_heavy | rpe | bodyweight | fixed_load | conditioning | unclear | none), percentMin, percentMax, singlePercent, rpe, impliedPercentMin, impliedPercentMax, prescribedReps, prescribedWeight, prescribedWeightUnit (kg | lb), rawSnippet, needsUser1Rm (boolean). Use null for optional fields that are not stated. Use singlePercent for one explicit percentage; use percentMin and percentMax together for an explicit range. Use impliedPercentMin/impliedPercentMax only for implicit_heavy.

Output MUST be valid JSON only, matching: { "items": [ ... ] }`;

function buildUserPrompt(wodText: string, exercises: { id: string; name: string; category: string }[]): string {
  return `Exercises (JSON, use only these ids for matchedExerciseId):\n${JSON.stringify(exercises)}

WOD text:
---
${wodText.slice(0, MAX_WOD_CHARS)}
---`;
}

async function callOpenAiForWod(wodText: string, exercisePayload: { id: string; name: string; category: string }[]) {
  const key = process.env.OPENAI_API_KEY;
  if (!key?.trim()) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  const model = process.env.OPENAI_VFUAE_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: buildUserPrompt(wodText, exercisePayload) }
      ]
    })
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${t.slice(0, 500)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Empty model response");
  }
  const parsed = JSON.parse(content) as unknown;
  return wodLlmResponseSchema.parse(parsed);
}

function effectivePercents(item: WodLlmItem): { min: number; max: number; implicit: boolean } | null {
  if (item.loadIntent === "implicit_heavy") {
    if (item.impliedPercentMin != null && item.impliedPercentMax != null) {
      return { min: item.impliedPercentMin, max: item.impliedPercentMax, implicit: true };
    }
    // fallback if LLM forgot to fill implied fields
    return { min: 80, max: 90, implicit: true };
  }
  if (item.loadIntent === "percent_1rm" && item.singlePercent != null) {
    return { min: item.singlePercent, max: item.singlePercent, implicit: false };
  }
  if (item.loadIntent === "percent_1rm_range" && item.percentMin != null && item.percentMax != null) {
    return { min: item.percentMin, max: item.percentMax, implicit: false };
  }
  if (item.loadIntent === "percent_1rm" && item.percentMin != null) {
    return { min: item.percentMin, max: item.percentMin, implicit: false };
  }
  // Range intent may still send a single value or symmetric bounds
  if (item.loadIntent === "percent_1rm_range" && item.singlePercent != null) {
    return { min: item.singlePercent, max: item.singlePercent, implicit: false };
  }
  if (item.percentMin != null && item.percentMax != null) {
    return { min: item.percentMin, max: item.percentMax, implicit: false };
  }
  return null;
}

export async function analyzeWodLoadsForUser(userId: string, wodText: string): Promise<{
  items: SuggestedLoadRow[];
}> {
  const trimmed = wodText.trim();
  if (!trimmed) {
    return { items: [] };
  }

  const exercises = await listExercises(userId);
  const exercisePayload = exercises.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category
  }));

  const { items: llmItems } = await callOpenAiForWod(trimmed, exercisePayload);
  const byId = new Map(exercises.map((e) => [e.id, e]));

  const out: SuggestedLoadRow[] = [];
  for (const llm of llmItems) {
    const exercise = llm.matchedExerciseId ? (byId.get(llm.matchedExerciseId) ?? null) : null;
    if (llm.matchedExerciseId && !exercise) {
      out.push({
        llm,
        exercise: null,
        bestOneRmKg: null,
        suggestedKg: null,
        suggestedKgMax: null,
        note: "Model returned an exercise id that is not in your catalog."
      });
      continue;
    }

    if (!llm.needsUser1Rm || !exercise) {
      let note: string;
      if (!exercise) {
        note = "No matching exercise in your catalog (add the lift with a name the WOD can match).";
      } else if (exercise.category === "gymnastics" || llm.loadIntent === "bodyweight") {
        note = "Bodyweight / gymnastics: no 1RM-based load.";
      } else if (llm.loadIntent === "rpe") {
        note = "RPE-style prescription: use your usual RPE table or feel.";
      } else if (llm.loadIntent === "fixed_load") {
        note = "Fixed load in the WOD (e.g. DB/RX); not from your 1RM log.";
      } else if (llm.loadIntent === "implicit_heavy") {
        note = "Implicit heavy prescription detected but no matching exercise found in your catalog.";
      } else {
        note = "No load prescription found for this exercise, or the model could not map it.";
      }
      out.push({
        llm,
        exercise,
        bestOneRmKg: null,
        suggestedKg: null,
        suggestedKgMax: null,
        note
      });
      continue;
    }

    if (exercise.category === "gymnastics") {
      out.push({
        llm,
        exercise,
        bestOneRmKg: null,
        suggestedKg: null,
        suggestedKgMax: null,
        note: "Exercise is gymnastics in your catalog: 1RM not used."
      });
      continue;
    }

    const p = effectivePercents(llm);
    if (!p) {
      out.push({
        llm,
        exercise,
        bestOneRmKg: null,
        suggestedKg: null,
        suggestedKgMax: null,
        note: "Could not read a percentage for this line."
      });
      continue;
    }

    const bestOneRmKg = await getMaxRmValueForExercise(exercise.id, userId);
    if (bestOneRmKg == null || bestOneRmKg <= 0) {
      out.push({
        llm,
        exercise,
        bestOneRmKg: null,
        suggestedKg: null,
        suggestedKgMax: null,
        note: "No PR / 1RM in your log for this exercise yet. Log a session to get estimates."
      });
      continue;
    }

    const suggestedKg = (bestOneRmKg * p.min) / 100;
    const suggestedKgMax = p.min === p.max ? null : (bestOneRmKg * p.max) / 100;

    const pLabel = p.min === p.max ? `${p.min}%` : `${p.min}–${p.max}%`;
    const note = p.implicit
      ? `Estimated range for "${llm.rawSnippet.slice(0, 60)}" (≈ ${pLabel} of 1RM based on rep scheme). Adjust to feel.`
      : `From best logged 1RM in PR history × ${pLabel}.`;

    out.push({
      llm,
      exercise,
      bestOneRmKg,
      suggestedKg: Math.round(suggestedKg * 10) / 10,
      suggestedKgMax: suggestedKgMax == null ? null : Math.round(suggestedKgMax * 10) / 10,
      note
    });
  }

  return { items: out };
}
