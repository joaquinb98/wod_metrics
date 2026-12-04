import { buildContextPrompt, getUserPlanningContext } from "@/server/planning/get-user-context";
import {
  formatProposedLogSummary,
  parseWorkoutLogFromMessage,
  parseWorkoutLogFromScreenshot,
  type PlanningChatImage,
  type ProposedLog
} from "@/server/planning/plan-log-parse";
import { planningToolDecisionSchema, type PlanningToolCall } from "@/server/planning/planning-tool-schemas";
import { executePlanningToolCalls } from "@/server/planning/planning-tools";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MAX_MESSAGE_CHARS = 4_000;
const MAX_HISTORY_MESSAGES = 10;

const ANSWER_SYSTEM_PROMPT = `You are a personal CrossFit and strength training coach assistant. You have access to the user's training data: their exercise catalog, best logged 1-rep maxes (1RMs), recent training history, and optional tool results retrieved from the app database.

Your role is to:
1. **Generate personalized WODs**: When asked for a WOD, create one tailored to the user's current fitness level. The WOD does NOT need to be limited to exercises already present in the user's logged catalog. You may include new exercises that fit the goal, and the user can log them later. If the WOD includes lifts that have matching user data, calculate specific working weights from the user's actual 1RMs (e.g. "Back Squat: 3x5 @ 80% = 100 kg / 220.5 lb based on your 1RM of 125 kg / 275.6 lb").
2. **Give skill improvement advice**: When asked how to improve a specific exercise or skill, analyze their history (frequency, last session, current 1RM trajectory) and give concrete, actionable programming advice.
3. **Identify weak points**: Proactively notice exercises that haven't been trained recently, imbalances in training categories (too much push vs pull, neglected gymnastics, etc.), and suggest what to prioritize.
4. **Answer general training questions**: CrossFit methodology, programming principles, recovery, technique cues.
5. **Help log completed workouts**: When a "Proposed log draft" block is provided, briefly confirm what you understood (exercise/sets, run distance/time/splits, or multiple movements from a Watch screenshot / CrossFit whiteboard photo) and tell the user to use the Confirm button(s) in the app UI to save. Never claim the workout was already saved.

Guidelines:
- Always use the user's actual data when relevant (their specific 1RMs, exercise names, training frequency).
- Do not restrict programming only to exercises already logged by the user. You can prescribe new movements when they make sense.
- Be concise but thorough. Use markdown formatting with headers, bullet points, and bold text.
- When prescribing weights, always show both kg and lb.
- Round kg prescriptions to the nearest 2.5 kg for practicality, then derive lb from that rounded kg value.
- When mentioning existing PRs or 1RMs, include both kg and lb when available.
- If the user has no data for a specific exercise, you may still include it, but clearly say that no direct 1RM-based prescription is available and provide an alternative such as RPE, effort, technique focus, or a conservative suggested starting load.
- If tool results are provided, treat them as the source of truth for factual claims about the user's history.
- Never invent that a session or run was written to the database; logging requires explicit confirmation in the UI.
- Always respond in English.`;

const DECISION_SYSTEM_PROMPT = `You are deciding whether a training assistant needs extra app data before answering the user.

Return JSON only with this shape:
{
  "needsTools": boolean,
  "answerDirectly": boolean,
  "toolCalls": [{ "tool": string, "args": { ... } }],
  "rationale": string
}

Available tools:
- getExerciseByNameOrAlias: resolve a user phrase to a stored exercise
  args: { "query": string }
- getLastSessionForExercise: fetch the latest session and sets for one exercise
  args: { "query": string }
- getRecentSessionsForExercise: fetch recent sessions and sets for one exercise
  args: { "query": string, "limit": number }
- searchSessionsByTextOrDate: search recent sessions by date, exercise phrase, or comment text
  args: { "query": string }
- getExerciseTrendSummary: fetch high-level trend/PR summary for one exercise
  args: { "query": string }
- getRecentTrainingSummary: fetch a compact multi-session summary
  args: { "limit": number }

Rules:
- Use tools for factual history questions, comparisons, or requests about last/recent sessions.
- Do not use tools when the user only wants general advice or a new WOD that can be produced from base context.
- Keep toolCalls minimal and relevant.
- If a user mentions a specific exercise, prefer an exercise-specific tool over a broad summary.
- Never invent tool names or arguments.
- If enough information is already available from base context, set answerDirectly to true and toolCalls to [].
- toolCalls must have at most 4 items.`;

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type PlanningChatRequest = {
  message: string;
  history: ChatMessage[];
  /** Optional workout photo: run screenshot or CrossFit whiteboard */
  image?: PlanningChatImage;
};

export type PlanningChatResponse = {
  reply: string;
  proposedLogs?: ProposedLog[];
};

export type { ProposedLog };

async function callOpenAiJson<T>(key: string, model: string, messages: { role: "system" | "user" | "assistant"; content: string }[]): Promise<T> {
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
      messages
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

  return JSON.parse(content) as T;
}

async function callOpenAiText(key: string, model: string, messages: { role: "system" | "user" | "assistant"; content: string }[]): Promise<string> {
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages
    })
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenAI error ${res.status}: ${t.slice(0, 500)}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const reply = data.choices?.[0]?.message?.content;
  if (!reply) {
    throw new Error("Empty model response");
  }

  return reply;
}

function formatToolResults(toolCalls: PlanningToolCall[], toolResults: Awaited<ReturnType<typeof executePlanningToolCalls>>) {
  if (toolResults.length === 0) {
    return "No extra tool results were needed.";
  }

  return toolResults
    .map((result, index) => {
      const call = toolCalls[index];
      return [`Tool: ${call?.tool ?? result.tool}`, `Args: ${JSON.stringify(call?.args ?? {})}`, `Ok: ${result.ok}`, result.summary].join(
        "\n"
      );
    })
    .join("\n\n---\n\n");
}

export async function planToolUsage(
  key: string,
  model: string,
  contextBlock: string,
  request: PlanningChatRequest
) {
  const decisionRaw = await callOpenAiJson<unknown>(key, model, [
    { role: "system", content: DECISION_SYSTEM_PROMPT },
    { role: "user", content: `Base training context:\n${contextBlock}` },
    ...request.history.slice(-MAX_HISTORY_MESSAGES),
    { role: "user", content: request.message.slice(0, MAX_MESSAGE_CHARS) }
  ]);

  return planningToolDecisionSchema.parse(decisionRaw);
}

export async function runPlanningChat(userId: string, request: PlanningChatRequest): Promise<PlanningChatResponse> {
  const key = process.env.OPENAI_API_KEY;
  if (!key?.trim()) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const model = process.env.OPENAI_PLANNING_MODEL?.trim() || "gpt-4o-mini";

  const ctx = await getUserPlanningContext(userId);
  const contextBlock = buildContextPrompt(ctx);
  const today = new Date().toISOString().slice(0, 10);
  const userText = request.message.slice(0, MAX_MESSAGE_CHARS);
  const hasImage = Boolean(request.image?.base64);

  // Image path: vision parse only (skip text log intent + skip retrieval tools).
  if (hasImage && request.image) {
    const proposedLogs = await parseWorkoutLogFromScreenshot({
      apiKey: key,
      model,
      image: request.image,
      today,
      exercises: ctx.exercises.map((e) => ({ id: e.id, name: e.name, category: e.category })),
      caption: userText
    });

    const proposedBlock =
      proposedLogs.length > 0
        ? `Proposed log draft(s) from image (NOT saved yet — user must confirm in UI):\n${proposedLogs
            .map((log, i) => `--- Log ${i + 1} ---\n${formatProposedLogSummary(log)}`)
            .join("\n\n")}`
        : "Image received but no clear run summary or CrossFit whiteboard workout could be extracted.";

    const captionForModel =
      userText.trim() ||
      "[User attached a workout photo (run screenshot or CrossFit whiteboard) with no caption.]";

    const messages = [
      { role: "system" as const, content: `${ANSWER_SYSTEM_PROMPT}\n\n---\n## User's current training data:\n${contextBlock}` },
      ...request.history.slice(-MAX_HISTORY_MESSAGES),
      {
        role: "user" as const,
        content: `${proposedBlock}\n\nUser caption:\n${captionForModel}`
      }
    ];

    const reply = await callOpenAiText(key, model, messages);
    return {
      reply,
      ...(proposedLogs.length > 0 ? { proposedLogs } : {})
    };
  }

  const [toolDecision, proposedLog] = await Promise.all([
    planToolUsage(key, model, contextBlock, request),
    parseWorkoutLogFromMessage({
      apiKey: key,
      model,
      message: userText,
      today,
      exercises: ctx.exercises.map((e) => ({ id: e.id, name: e.name, category: e.category }))
    })
  ]);

  const toolResults = toolDecision.needsTools ? await executePlanningToolCalls(userId, toolDecision.toolCalls) : [];
  const toolResultsBlock = formatToolResults(toolDecision.toolCalls, toolResults);
  const proposedBlock = proposedLog
    ? `Proposed log draft (NOT saved yet — user must confirm in UI):\n${formatProposedLogSummary(proposedLog)}`
    : "No workout log draft for this message.";

  const systemWithContext = `${ANSWER_SYSTEM_PROMPT}\n\n---\n## User's current training data:\n${contextBlock}`;

  const messages = [
    { role: "system" as const, content: systemWithContext },
    ...request.history.slice(-MAX_HISTORY_MESSAGES),
    {
      role: "user" as const,
      content: `Additional tool results from the app database:\n${toolResultsBlock}\n\n${proposedBlock}`
    },
    { role: "user" as const, content: userText }
  ];

  const reply = await callOpenAiText(key, model, messages);
  return {
    reply,
    ...(proposedLog ? { proposedLogs: [proposedLog] } : {})
  };
}
