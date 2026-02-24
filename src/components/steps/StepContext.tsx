"use client";

import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, Upload, ArrowRight, Sparkles } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";

export default function StepContext() {
  const { contextText, setContextText, setStep } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList) => {
      const texts: string[] = [];
      for (const file of Array.from(files)) {
        if (
          file.type === "text/plain" ||
          file.type === "text/markdown" ||
          file.name.endsWith(".md") ||
          file.name.endsWith(".txt") ||
          file.name.endsWith(".mdx")
        ) {
          const text = await file.text();
          texts.push(`\n### FILE: ${file.name}\n${text}`);
        }
      }
      if (texts.length > 0) {
        setContextText(contextText + texts.join("\n"));
      }
    },
    [contextText, setContextText]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles]
  );

  const canProceed = contextText.trim().length >= 50;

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
          Describe Your Product
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Paste your product documentation, pitch deck, or describe what you&apos;re building.
          The more context, the better the names.
        </p>
      </div>

      <div className="grid gap-6 max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Product Context
            </CardTitle>
            <CardDescription>
              Paste documentation, README, pitch text, feature lists — anything that describes your product.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className={`relative rounded-lg border-2 border-dashed transition-colors ${
                dragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-muted-foreground/50"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
            >
              <Textarea
                placeholder="Describe your product here...&#10;&#10;Example: We're building an enterprise AI governance platform that provides omnichannel agent infrastructure — web chat, WhatsApp, email, voice — with human approval workflows, knowledge ingestion from websites and documents, RBAC, scheduling, and full auditability..."
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                className="min-h-[300px] border-0 resize-none focus-visible:ring-0 text-base"
              />
              {dragActive && (
                <div className="absolute inset-0 bg-primary/10 rounded-lg flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-primary font-medium">Drop files here</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.txt,.mdx"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) handleFiles(e.target.files);
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload .md / .txt files
                </Button>
                <Label className="text-sm text-muted-foreground">
                  {contextText.length.toLocaleString()} characters
                </Label>
              </div>

              {contextText.length > 0 && contextText.length < 50 && (
                <p className="text-sm text-amber-500">
                  Add at least {50 - contextText.length} more characters for better results
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            size="lg"
            disabled={!canProceed}
            onClick={() => setStep(1)}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            Configure Generation
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
