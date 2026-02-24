import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { SYSTEM_EVALUATOR, buildEvaluationPrompt } from "@/lib/prompts";

const SCHEMA_EVALUATE = {
  type: "object" as const,
  properties: {
    shortlist: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          domain: { type: "string" as const },
          name: { type: "string" as const },
          score: { type: "integer" as const },
          positioning: { type: "string" as const },
          why_it_wins: { type: "string" as const },
          risks: { type: "string" as const },
          best_for: { type: "string" as const },
          memorability: { type: "integer" as const },
          pronunciation: { type: "integer" as const },
          brandability: { type: "integer" as const },
        },
        required: [
          "domain", "name", "score", "positioning", "why_it_wins",
          "risks", "best_for", "memorability", "pronunciation", "brandability",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["shortlist"],
  additionalProperties: false,
};

export async function POST(req: NextRequest) {
  try {
    const { shortlist, model, apiKey: clientApiKey } = await req.json();

    // Use server key if available, otherwise use client key
    const apiKey = process.env.OPENAI_API_KEY || clientApiKey;

    if (!apiKey) {
      return NextResponse.json({ error: "API key required" }, { status: 400 });
    }

    if (!shortlist || shortlist.length === 0) {
      return NextResponse.json({ error: "No domains to evaluate" }, { status: 400 });
    }

    const client = new OpenAI({ apiKey });

    // Evaluate in batches of 30 to stay within token limits
    const batchSize = 30;
    const allEvaluated: Array<{
      domain: string;
      name: string;
      score: number;
      positioning: string;
      why_it_wins: string;
      risks: string;
      best_for: string;
      memorability: number;
      pronunciation: number;
      brandability: number;
    }> = [];

    for (let i = 0; i < shortlist.length; i += batchSize) {
      const batch = shortlist.slice(i, i + batchSize);
      const evalPrompt = buildEvaluationPrompt(batch);

      const resp = await client.responses.create({
        model: model || "gpt-4o-mini",
        input: [
          { role: "system", content: SYSTEM_EVALUATOR },
          { role: "user", content: evalPrompt },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "result",
            schema: SCHEMA_EVALUATE,
            strict: true,
          },
        },
      });

      const raw = resp.output_text;
      if (!raw) continue;

      const parsed = JSON.parse(raw);
      if (parsed.shortlist) {
        allEvaluated.push(...parsed.shortlist);
      }
    }

    // Sort by score descending
    allEvaluated.sort((a, b) => b.score - a.score);

    return NextResponse.json({ shortlist: allEvaluated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Evaluation error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
