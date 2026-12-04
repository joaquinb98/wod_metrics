import { describe, expect, it } from "vitest";
import { parseInsightFeedJson } from "@/server/insights/parse-insight-feed";

describe("parseInsightFeedJson", () => {
  it("parses valid insights and clamps length", () => {
    const cards = parseInsightFeedJson({
      insights: [
        {
          id: "pr-momentum",
          title: "PR streak",
          body: "You set two PRs this week. Keep the next session quality-focused.",
          tone: "celebrate",
          ctaHref: "/planning",
          ctaLabel: "Ask coach"
        },
        {
          title: "Missing",
          body: "",
          tone: "warn"
        },
        {
          title: "Easy run reminder",
          body: "Your last outdoor run was strong. Schedule another aerobic day.",
          tone: "suggest",
          ctaHref: "/runs/new"
        }
      ]
    });

    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({
      id: "pr-momentum",
      tone: "celebrate",
      ctaHref: "/planning",
      ctaLabel: "Ask coach"
    });
    expect(cards[1].ctaHref).toBe("/runs/new");
  });

  it("rejects unsafe CTAs and unknown tones", () => {
    const cards = parseInsightFeedJson({
      insights: [
        {
          title: "Hack",
          body: "Visit somewhere else",
          tone: "mystery",
          ctaHref: "https://evil.example"
        }
      ]
    });

    expect(cards).toHaveLength(1);
    expect(cards[0].tone).toBe("suggest");
    expect(cards[0].ctaHref).toBeUndefined();
  });

  it("returns empty for invalid payloads", () => {
    expect(parseInsightFeedJson(null)).toEqual([]);
    expect(parseInsightFeedJson({ insights: "nope" })).toEqual([]);
  });
});
