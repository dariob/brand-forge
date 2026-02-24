"use client";

import { useStore } from "@/lib/store";
import WizardStepper from "@/components/WizardStepper";
import StepContext from "@/components/steps/StepContext";
import StepConfigure from "@/components/steps/StepConfigure";
import StepGenerate from "@/components/steps/StepGenerate";
import StepResults from "@/components/steps/StepResults";
import { AnimatePresence } from "framer-motion";
import { Flame } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const { currentStep } = useStore();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-linear-to-br from-orange-500 to-red-600 flex items-center justify-center">
                <Flame className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg leading-none">Brand Forge</h1>
                <p className="text-[10px] text-muted-foreground">
                  AI-Powered Name & Domain Hunter
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <WizardStepper />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <AnimatePresence mode="wait">
          {currentStep === 0 && <StepContext key="context" />}
          {currentStep === 1 && <StepConfigure key="configure" />}
          {currentStep === 2 && <StepGenerate key="generate" />}
          {currentStep === 3 && <StepResults key="results" />}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t mt-12">
        <div className="container mx-auto px-4 py-4 text-center text-xs text-muted-foreground space-y-2">
          <p>
            Brand Forge — Built with Next.js 16, Tailwind CSS v4, shadcn/ui, and OpenAI.
            Domain checks use RDAP/DNS and may have false positives.
            Always verify availability on your registrar before purchasing.
          </p>
          <p>
            Created by Dario Barilà · Open Source Project
          </p>
        </div>
      </footer>
    </div>
  );
}
