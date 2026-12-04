import { buildUserTrainingSummary } from "@/server/insights/build-training-summary";
import { parseInsightFeedJson } from "@/server/insights/parse-insight-feed";
import type { InsightCard } from "@/server/insights/types";
import type { DashboardQueryResult } from "@/server/queries/dashboard-query";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const SYSTEM_PROMPT = `You are a personal CrossFit, strength, and running coach writing a short daily briefing for the athlete's dashboard.

Return JSON only with this shape:
{
  "insights": [
    {
      "id": "string-slug",
      "title": "short title",
      "body": "1-3 sentences of coaching copy",
      "tone": "encourage" | "warn" | "suggest" | "celebrate",
      "ctaHref": "optional path",
      "ctaLabel": "optional button label"
    }
  ]
}

Rules:
- Write 3 to 5 insights in English.
- Cover strength and/or running when that data exists; skip domains with no data.
- Ground every claim in the provided training summary. Do not invent PRs, weights, paces, distances, dates, or sessions.
- Prefer actionable, specific coaching over generic motivation.
- Allowed ctaHref values only: /planning, /exercises/<id>, /runs, /runs/new, /runs/<id>, /sessions/new.
- Keep titles under 60 characters and bodies under 280 characters.
- Do not use markdown.`;

type CacheEntry = {
  /** Calendar day this feed belongs to (UTC YYYY-MM-DD). */
  day: string;
  insights: InsightCard[];
};

const insightCache = new Map<string, CacheEntry>();

/** One feed per user per calendar day — generated only when the Dashboard is opened. */
function calendarDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function cacheKey(userId: string, now = new Date()): string {
  return `${userId}:${calendarDay(now)}`;
}

function pruneInsightCache(now = new Date()) {
  const today = calendarDay(now);
  for (const [key, entry] of insightCache) {
    if (entry.day !== today) {
      insightCache.delete(key);
    }
  }
}

async function callOpenAiInsightJson(key: string, model: string, summaryText: string): Promise<unknown> {
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.6,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Write today's dashboard insight feed from this training summary:\n\n${summaryText}`
        }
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

  return JSON.parse(content) as unknown;
}

export type DashboardInsightsResult = {
  insights: InsightCard[];
  unavailable: boolean;
};

export async function getDashboardInsightFeed(
  userId: string,
  dashboardData: DashboardQueryResult | null = null
): Promise<DashboardInsightsResult> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    return { insights: [], unavailable: true };
  }

  pruneInsightCache();

  const day = calendarDay();
  const keyForDay = cacheKey(userId);
  const cached = insightCache.get(keyForDay);
  if (cached && cached.day === day) {
    return { insights: cached.insights, unavailable: false };
  }

  try {
    const summary = await buildUserTrainingSummary(userId, dashboardData);
    const hasStrength =
      (summary.strengthHighlights?.sessionsThisMonth ?? 0) > 0 ||
      (summary.strengthHighlights?.latestPrs.length ?? 0) > 0 ||
      !summary.strengthPrompt.includes("No sessions logged yet.");
    const hasRunning = (summary.runningMonth?.runCount ?? 0) > 0 || summary.recentRuns.length > 0;

    if (!hasStrength && !hasRunning) {
      return { insights: [], unavailable: false };
    }

    const model = process.env.OPENAI_PLANNING_MODEL?.trim() || "gpt-4o-mini";
    const raw = await callOpenAiInsightJson(key, model, summary.promptText);
    const insights = parseInsightFeedJson(raw);

    if (insights.length === 0) {
      return { insights: [], unavailable: true };
    }

    insightCache.set(keyForDay, { day, insights });

    return { insights, unavailable: false };
  } catch {
    return { insights: [], unavailable: true };
  }
}

/** Test helper */
export function __clearInsightCacheForTests() {
  insightCache.clear();
}
