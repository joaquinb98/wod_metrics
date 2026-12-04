import type { InsightCard, InsightTone } from "@/server/insights/types";

const TONES = new Set<InsightTone>(["encourage", "warn", "suggest", "celebrate"]);

const ALLOWED_CTA_PREFIXES = ["/planning", "/exercises/", "/runs", "/sessions"];

function isAllowedCta(href: string): boolean {
  if (href === "/planning" || href === "/runs" || href === "/runs/new" || href === "/sessions/new") {
    return true;
  }
  return ALLOWED_CTA_PREFIXES.some((prefix) => href.startsWith(prefix) && href.length > prefix.length);
}

function asTone(value: unknown): InsightTone {
  return typeof value === "string" && TONES.has(value as InsightTone) ? (value as InsightTone) : "suggest";
}

export function parseInsightFeedJson(raw: unknown): InsightCard[] {
  if (!raw || typeof raw !== "object") return [];
  const insights = (raw as { insights?: unknown }).insights;
  if (!Array.isArray(insights)) return [];

  const cards: InsightCard[] = [];
  for (let i = 0; i < insights.length && cards.length < 5; i += 1) {
    const item = insights[i];
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const body = typeof row.body === "string" ? row.body.trim() : "";
    if (!title || !body) continue;

    const id =
      typeof row.id === "string" && row.id.trim()
        ? row.id.trim().slice(0, 64)
        : `insight-${cards.length + 1}`;

    const ctaHrefRaw = typeof row.ctaHref === "string" ? row.ctaHref.trim() : "";
    const ctaHref = ctaHrefRaw && isAllowedCta(ctaHrefRaw) ? ctaHrefRaw : undefined;
    const ctaLabel =
      typeof row.ctaLabel === "string" && row.ctaLabel.trim() ? row.ctaLabel.trim().slice(0, 40) : undefined;

    cards.push({
      id,
      title: title.slice(0, 80),
      body: body.slice(0, 400),
      tone: asTone(row.tone),
      ...(ctaHref ? { ctaHref, ctaLabel: ctaLabel ?? defaultCtaLabel(ctaHref) } : {})
    });
  }

  return cards;
}

function defaultCtaLabel(href: string): string {
  if (href.startsWith("/planning")) return "Ask AI Coach";
  if (href === "/runs/new") return "Log run";
  if (href.startsWith("/runs")) return "View runs";
  if (href.startsWith("/exercises/")) return "Open exercise";
  if (href.startsWith("/sessions")) return "Log workout";
  return "Open";
}
