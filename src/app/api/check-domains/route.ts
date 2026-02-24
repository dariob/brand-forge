import { NextRequest, NextResponse } from "next/server";
import { checkDomainRDAP, generateDomainHacks } from "@/lib/domain-checker";
import type { DomainResult } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const { candidates, tlds, enableDomainHacks, concurrency = 10 } = await req.json();

    if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
      return NextResponse.json({ error: "No candidates provided" }, { status: 400 });
    }

    // Build domain list
    const domainsToCheck: { name: string; domain: string; isDomainHack: boolean }[] = [];

    for (const c of candidates) {
      const base = c.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!base || base.length < 2) continue;

      // Standard TLD combinations
      for (const tld of tlds) {
        domainsToCheck.push({
          name: c.name,
          domain: `${base}${tld}`,
          isDomainHack: false,
        });
      }

      // Domain hacks
      if (enableDomainHacks) {
        const hacks = generateDomainHacks(c.name);
        for (const hack of hacks) {
          // Avoid duplicates
          if (!domainsToCheck.some((d) => d.domain === hack.domain)) {
            domainsToCheck.push({
              name: c.name,
              domain: hack.domain,
              isDomainHack: true,
            });
          }
        }
      }
    }

    // Use streaming response for progress
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const results: DomainResult[] = [];
        const total = domainsToCheck.length;
        let checked = 0;

        // Process in batches
        for (let i = 0; i < domainsToCheck.length; i += concurrency) {
          const batch = domainsToCheck.slice(i, i + concurrency);
          const batchResults = await Promise.all(
            batch.map(async (d) => {
              const result = await checkDomainRDAP(d.domain);
              result.name = d.name;
              result.isDomainHack = d.isDomainHack;
              return result;
            })
          );

          results.push(...batchResults);
          checked += batch.length;

          // Send progress update
          const progress = {
            type: "progress",
            checked,
            total,
            available: results.filter((r) => r.available === true).length,
            taken: results.filter((r) => r.available === false).length,
            latestBatch: batchResults,
          };
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(progress)}\n\n`)
          );
        }

        // Send final results
        const final = {
          type: "done",
          results,
          stats: {
            total: results.length,
            available: results.filter((r) => r.available === true).length,
            taken: results.filter((r) => r.available === false).length,
            inconclusive: results.filter((r) => r.available === null).length,
          },
        };
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(final)}\n\n`)
        );
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Domain check error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
