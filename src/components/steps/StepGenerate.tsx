"use client";

import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  Globe,
  Brain,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useCallback } from "react";
import type { DomainResult } from "@/lib/store";

const PHASE_CONFIG = {
  idle: { icon: Sparkles, color: "text-muted-foreground", label: "Ready" },
  generating: { icon: Brain, color: "text-blue-500", label: "Generating names with AI..." },
  checking_domains: { icon: Globe, color: "text-amber-500", label: "Checking domain availability..." },
  evaluating: { icon: Brain, color: "text-purple-500", label: "AI is evaluating the shortlist..." },
  done: { icon: CheckCircle2, color: "text-green-500", label: "Complete!" },
  error: { icon: AlertCircle, color: "text-red-500", label: "Error occurred" },
};

export default function StepGenerate() {
  const {
    contextText,
    tlds,
    enableDomainHacks,
    candidateCount,
    shortlistCount,
    model,
    customInstructions,
    isGenerating,
    setIsGenerating,
    generationProgress,
    setGenerationProgress,
    setCandidates,
    setBrief,
    setDomainResults,
    setShortlist,
    setStep,
  } = useStore();

  const abortRef = useRef<AbortController | null>(null);
  const hasStartedRef = useRef(false);

  const runPipeline = useCallback(async () => {
    if (isGenerating) return;
    setIsGenerating(true);

    const apiKey =
      typeof window !== "undefined"
        ? localStorage.getItem("openai_api_key") || ""
        : "";

    try {
      // Phase 1: Generate candidates
      setGenerationProgress({
        phase: "generating",
        message: `Generating ${candidateCount} brand name candidates...`,
        percent: 5,
        domainsChecked: 0,
        domainsTotal: 0,
      });

      const genResp = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: contextText.slice(0, 60000),
          count: candidateCount,
          model,
          customInstructions,
          apiKey,
        }),
      });

      if (!genResp.ok) {
        const err = await genResp.json();
        throw new Error(err.error || "Generation failed");
      }

      const genData = await genResp.json();
      setCandidates(genData.candidates);
      setBrief(genData.brief);

      setGenerationProgress({
        phase: "generating",
        message: `Generated ${genData.uniqueCount} unique candidates. Starting domain checks...`,
        percent: 25,
        domainsChecked: 0,
        domainsTotal: 0,
      });

      // Phase 2: Check domains via SSE
      setGenerationProgress({
        phase: "checking_domains",
        message: "Checking domain availability...",
        percent: 30,
        domainsChecked: 0,
        domainsTotal: 0,
      });

      const checkResp = await fetch("/api/check-domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidates: genData.candidates,
          tlds,
          enableDomainHacks,
          concurrency: 15,
        }),
      });

      if (!checkResp.ok) {
        const err = await checkResp.json();
        throw new Error(err.error || "Domain check failed");
      }

      // Read SSE stream
      const reader = checkResp.body?.getReader();
      const decoder = new TextDecoder();
      let allDomainResults: DomainResult[] = [];

      if (reader) {
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.type === "progress") {
                  const pct = 30 + Math.round((data.checked / data.total) * 45);
                  setGenerationProgress({
                    phase: "checking_domains",
                    message: `Checked ${data.checked}/${data.total} domains — ${data.available} available so far`,
                    percent: pct,
                    domainsChecked: data.checked,
                    domainsTotal: data.total,
                  });
                } else if (data.type === "done") {
                  allDomainResults = data.results;
                  setDomainResults(data.results);
                }
              } catch {
                // skip malformed SSE
              }
            }
          }
        }
      }

      // Phase 3: Evaluate shortlist
      const available = allDomainResults.filter((r) => r.available === true);

      if (available.length === 0) {
        setGenerationProgress({
          phase: "done",
          message: "No available domains found. Try with different TLDs or more candidates.",
          percent: 100,
          domainsChecked: allDomainResults.length,
          domainsTotal: allDomainResults.length,
        });
        setIsGenerating(false);
        return;
      }

      // Deduplicate by name, keep best TLD
      const tldPriority: Record<string, number> = {
        ".ai": 0, ".com": 1, ".io": 2, ".tech": 3, ".it": 4,
      };
      const byName = new Map<string, DomainResult>();
      const sorted = [...available].sort((a, b) => {
        const tldA = "." + a.domain.split(".").slice(1).join(".");
        const tldB = "." + b.domain.split(".").slice(1).join(".");
        return (tldPriority[tldA] ?? 9) - (tldPriority[tldB] ?? 9);
      });
      for (const r of sorted) {
        const key = r.name.toLowerCase();
        if (!byName.has(key)) byName.set(key, r);
      }
      // Also keep domain hacks as separate entries
      for (const r of available) {
        if (r.isDomainHack) {
          byName.set(r.domain, r);
        }
      }

      const shortlistForEval = Array.from(byName.values())
        .slice(0, shortlistCount)
        .map((r) => ({ name: r.name, domain: r.domain }));

      setGenerationProgress({
        phase: "evaluating",
        message: `Evaluating ${shortlistForEval.length} available domains with AI...`,
        percent: 80,
        domainsChecked: allDomainResults.length,
        domainsTotal: allDomainResults.length,
      });

      const evalResp = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shortlist: shortlistForEval,
          model,
          apiKey,
        }),
      });

      if (!evalResp.ok) {
        const err = await evalResp.json();
        throw new Error(err.error || "Evaluation failed");
      }

      const evalData = await evalResp.json();
      setShortlist(evalData.shortlist);

      setGenerationProgress({
        phase: "done",
        message: `Done! ${evalData.shortlist.length} domains evaluated and scored.`,
        percent: 100,
        domainsChecked: allDomainResults.length,
        domainsTotal: allDomainResults.length,
      });

      // Auto-advance to results
      setTimeout(() => setStep(3), 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setGenerationProgress({
        phase: "error",
        message,
        percent: 0,
        domainsChecked: 0,
        domainsTotal: 0,
      });
    } finally {
      setIsGenerating(false);
    }
  }, [
    isGenerating, setIsGenerating, contextText, tlds, enableDomainHacks,
    candidateCount, shortlistCount, model, customInstructions,
    setGenerationProgress, setCandidates, setBrief, setDomainResults,
    setShortlist, setStep,
  ]);

  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      runPipeline();
    }
    const controller = abortRef.current;
    return () => {
      controller?.abort();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const phase = PHASE_CONFIG[generationProgress.phase];
  const PhaseIcon = phase.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">
          Brand Forge in Progress
        </h2>
        <p className="text-muted-foreground text-lg">
          Sit back while the AI generates, checks, and evaluates your brand names.
        </p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <AnimatePresence mode="wait">
                <motion.div
                  key={generationProgress.phase}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                >
                  {generationProgress.phase === "generating" ||
                  generationProgress.phase === "checking_domains" ||
                  generationProgress.phase === "evaluating" ? (
                    <Loader2 className={`h-6 w-6 animate-spin ${phase.color}`} />
                  ) : (
                    <PhaseIcon className={`h-6 w-6 ${phase.color}`} />
                  )}
                </motion.div>
              </AnimatePresence>
              <span className={phase.color}>{phase.label}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={generationProgress.percent} className="h-3" />

            <p className="text-sm text-muted-foreground">
              {generationProgress.message}
            </p>

            {generationProgress.phase === "checking_domains" && (
              <div className="grid grid-cols-3 gap-4 pt-2">
                <StatCard
                  label="Checked"
                  value={generationProgress.domainsChecked}
                  total={generationProgress.domainsTotal}
                />
                <StatCard
                  label="Available"
                  value={
                    useStore.getState().domainResults.filter((r) => r.available === true).length ||
                    parseInt(generationProgress.message.match(/(\d+) available/)?.[1] || "0")
                  }
                  color="text-green-500"
                />
                <StatCard
                  label="Taken"
                  value={
                    useStore.getState().domainResults.filter((r) => r.available === false).length ||
                    0
                  }
                  color="text-red-400"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pipeline steps visualization */}
        <div className="space-y-3">
          <PipelineStep
            step={1}
            label="Generate brand name candidates"
            status={getStepStatus("generating", generationProgress.phase)}
          />
          <PipelineStep
            step={2}
            label="Check domain availability (RDAP + DNS)"
            status={getStepStatus("checking_domains", generationProgress.phase)}
          />
          <PipelineStep
            step={3}
            label="AI evaluation & scoring"
            status={getStepStatus("evaluating", generationProgress.phase)}
          />
        </div>

        {generationProgress.phase === "error" && (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Settings
            </Button>
            <Button
              onClick={() => {
                hasStartedRef.current = false;
                runPipeline();
              }}
            >
              Retry
            </Button>
          </div>
        )}

        {generationProgress.phase === "done" && (
          <Button size="lg" className="w-full" onClick={() => setStep(3)}>
            <Sparkles className="h-4 w-4 mr-2" />
            View Results
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total?: number;
  color?: string;
}) {
  return (
    <div className="text-center p-3 rounded-lg bg-muted/50">
      <div className={`text-2xl font-bold ${color || ""}`}>
        {value.toLocaleString()}
        {total ? (
          <span className="text-sm font-normal text-muted-foreground">
            /{total.toLocaleString()}
          </span>
        ) : null}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

type PhaseKey = "idle" | "generating" | "checking_domains" | "evaluating" | "done" | "error";

function getStepStatus(
  stepPhase: PhaseKey,
  currentPhase: PhaseKey
): "pending" | "active" | "done" {
  const order: PhaseKey[] = ["idle", "generating", "checking_domains", "evaluating", "done"];
  const stepIdx = order.indexOf(stepPhase);
  const currentIdx = order.indexOf(currentPhase);

  if (currentPhase === "error") {
    return stepIdx <= currentIdx ? "active" : "pending";
  }
  if (currentIdx > stepIdx) return "done";
  if (currentIdx === stepIdx) return "active";
  return "pending";
}

function PipelineStep({
  step,
  label,
  status,
}: {
  step: number;
  label: string;
  status: "pending" | "active" | "done";
}) {
  return (
    <motion.div
      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
        status === "active"
          ? "bg-primary/10 border border-primary/20"
          : status === "done"
          ? "bg-green-500/10 border border-green-500/20"
          : "bg-muted/30 border border-transparent"
      }`}
      animate={status === "active" ? { scale: [1, 1.01, 1] } : {}}
      transition={{ repeat: Infinity, duration: 2 }}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
          status === "done"
            ? "bg-green-500 text-white"
            : status === "active"
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {status === "done" ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : status === "active" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          step
        )}
      </div>
      <span
        className={
          status === "pending" ? "text-muted-foreground" : "font-medium"
        }
      >
        {label}
      </span>
    </motion.div>
  );
}
