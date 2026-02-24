import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { SYSTEM_BRANDING, buildGenerationPrompt } from "@/lib/prompts";

const SCHEMA_GENERATE = {
  type: "object" as const,
  properties: {
    brief: { type: "string" as const },
    candidates: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          name: { type: "string" as const },
          rationale: { type: "string" as const },
          keywords: { type: "array" as const, items: { type: "string" as const } },
          style_tags: { type: "array" as const, items: { type: "string" as const } },
          hack_tld: { type: ["string", "null"] as const },
        },
        required: ["name", "rationale", "keywords", "style_tags", "hack_tld"],
        additionalProperties: false,
      },
    },
  },
  required: ["brief", "candidates"],
  additionalProperties: false,
};

export async function POST(req: NextRequest) {
  try {
    const { context, count, model, customInstructions, apiKey: clientApiKey } = await req.json();

    // Use server key if available, otherwise use client key
    const apiKey = process.env.OPENAI_API_KEY || clientApiKey;

    if (!apiKey) {
      return NextResponse.json({ error: "API key required" }, { status: 400 });
    }

    if (!context || context.trim().length < 20) {
      return NextResponse.json(
        { error: "Please provide at least 20 characters of product context" },
        { status: 400 }
      );
    }

    const client = new OpenAI({ apiKey });
    const userPrompt = buildGenerationPrompt(context, count || 200, customInstructions);

    // For large candidate counts, split into multiple calls
    const maxPerCall = 80;
    const totalCandidates = Math.min(count || 200, 500);
    const calls = Math.ceil(totalCandidates / maxPerCall);

    const allCandidates: Array<{
      name: string;
      rationale: string;
      keywords: string[];
      style_tags: string[];
      hack_tld: string | null;
    }> = [];
    let brief = "";

    for (let i = 0; i < calls; i++) {
      const batchCount = Math.min(maxPerCall, totalCandidates - allCandidates.length);
      const batchPrompt =
        i === 0
          ? userPrompt
          : buildGenerationPrompt(
              context,
              batchCount,
              `${customInstructions || ""}\n\nIMPORTANT: This is batch ${i + 1} of ${calls}. Previously generated names to AVOID duplicating: ${allCandidates.map((c) => c.name).join(", ")}`
            );

      const resp = await client.responses.create({
        model: model || "gpt-4o-mini",
        input: [
          { role: "system", content: SYSTEM_BRANDING },
          { role: "user", content: batchPrompt },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "result",
            schema: SCHEMA_GENERATE,
            strict: true,
          },
        },
      });

      const raw = resp.output_text;
      if (!raw) continue;

      const parsed = JSON.parse(raw);
      if (i === 0 && parsed.brief) brief = parsed.brief;
      if (parsed.candidates) {
        allCandidates.push(...parsed.candidates);
      }
    }

    // Deduplicate
    const seen = new Set<string>();
    const unique = allCandidates.filter((c) => {
      const key = c.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (seen.has(key) || !key) return false;
      seen.add(key);
      return true;
    });

    return NextResponse.json({
      brief,
      candidates: unique,
      totalGenerated: allCandidates.length,
      uniqueCount: unique.length,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Generation error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
