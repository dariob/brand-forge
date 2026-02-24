"use client";

import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { FileText, Settings2, Zap, Trophy } from "lucide-react";

const STEPS = [
  { label: "Context", icon: FileText },
  { label: "Configure", icon: Settings2 },
  { label: "Generate", icon: Zap },
  { label: "Results", icon: Trophy },
];

export default function WizardStepper() {
  const { currentStep, setStep, shortlist } = useStore();

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const isActive = currentStep === idx;
        const isDone = currentStep > idx;
        const canClick =
          idx < currentStep || (idx === 3 && shortlist.length > 0);

        return (
          <div key={step.label} className="flex items-center">
            {idx > 0 && (
              <div
                className={cn(
                  "w-6 sm:w-12 h-0.5 mx-1",
                  isDone ? "bg-primary" : "bg-muted"
                )}
              />
            )}
            <button
              onClick={() => canClick && setStep(idx)}
              disabled={!canClick && !isActive}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all",
                isActive && "bg-primary text-primary-foreground shadow-md",
                isDone && !isActive && "bg-primary/10 text-primary cursor-pointer hover:bg-primary/20",
                !isActive && !isDone && "text-muted-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{step.label}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
