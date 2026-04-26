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
1) Find lines that imply a working weight from a 1-rep max or similar: percentages of 1RM (e.g. "65-70%", "at 80% 1RM", "3x5 @ 75%"), or similar strength prescriptions.
2) Ignore pure conditioning / metcon with fixed gear ("50/35 lb DB", calories, runs) UNLESS a %1RM is also given for a lift in the same line.
3) For each distinct strength prescription, return one item with loadIntent, optional percentMin/percentMax/singlePercent, and the exercise as written in the WOD (exerciseMention).
4) Match exerciseMention to at most ONE catalog exercise by id (matchedExerciseId) when the name clearly refers to the same lift (e.g. "Back Squat" -> user exercise "Back Squat" or "Barbell Back Squat"). If unsure, set matchedExerciseId to null and matchConfidence to "low" or "none".
5) needsUser1Rm is true when loadIntent is percent_1rm or percent_1rm_range and a % value is present.
6) For gymnastics (bodyweight) or conditioning without %1RM, set loadIntent and needsUser1Rm false appropriately.

Each item fields: exerciseMention (string), matchedExerciseId (uuid string or null), matchConfidence (high|medium|low|none), loadIntent (percent_1rm | percent_1rm_range | rpe | bodyweight | fixed_load | conditioning | unclear | none), percentMin, percentMax, singlePercent, rpe, rawSnippet, needsUser1Rm (boolean). Use singlePercent for one percentage; use percentMin and percentMax together for a range.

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

function effectivePercents(item: WodLlmItem): { min: number; max: number } | null {
  if (item.loadIntent === "percent_1rm" && item.singlePercent != null) {
    return { min: item.singlePercent, max: item.singlePercent };
  }
  if (item.loadIntent === "percent_1rm_range" && item.percentMin != null && item.percentMax != null) {
    return { min: item.percentMin, max: item.percentMax };
  }
  if (item.loadIntent === "percent_1rm" && item.percentMin != null) {
    return { min: item.percentMin, max: item.percentMin };
  }
  // Range intent may still send a single value or symmetric bounds
  if (item.loadIntent === "percent_1rm_range" && item.singlePercent != null) {
    return { min: item.singlePercent, max: item.singlePercent };
  }
  if (item.percentMin != null && item.percentMax != null) {
    return { min: item.percentMin, max: item.percentMax };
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
      } else {
        note = "No %1RM line to map from this WOD, or the model did not mark it as a percentage.";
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

    out.push({
      llm,
      exercise,
      bestOneRmKg,
      suggestedKg: Math.round(suggestedKg * 10) / 10,
      suggestedKgMax: suggestedKgMax == null ? null : Math.round(suggestedKgMax * 10) / 10,
      note: `From best logged 1RM (kg) in PR history × ${p.min}${p.min === p.max ? "" : `–${p.max}`}%.`
    });
  }

  return { items: out };
}
