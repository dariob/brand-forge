"use client";

import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Cpu,
  Settings2,
  Zap,
  X,
  Key,
  Check,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

const DEFAULT_TLDS = [".ai", ".com", ".io", ".tech", ".it"];

export default function StepConfigure() {
  const {
    tlds,
    setTlds,
    enableDomainHacks,
    setEnableDomainHacks,
    candidateCount,
    setCandidateCount,
    shortlistCount,
    setShortlistCount,
    model,
    setModel,
    customInstructions,
    setCustomInstructions,
    setStep,
  } = useStore();

  const [newTld, setNewTld] = useState("");
  const [hasServerKey, setHasServerKey] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    // Try client env var first, then localStorage
    if (typeof window !== "undefined") {
      const envKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
      if (envKey) return envKey;
      return localStorage.getItem("openai_api_key") || "";
    }
    return process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
  });

  // Check if server key is available
  useEffect(() => {
    if (typeof window !== "undefined") {
      fetch("/api/check-server-key")
        .then(res => res.json())
        .then(data => setHasServerKey(data.hasServerKey))
        .catch(() => setHasServerKey(false));
    }
  }, []);

  const handleAddTld = () => {
    const tld = newTld.startsWith(".") ? newTld.toLowerCase() : `.${newTld.toLowerCase()}`;
    if (tld.length >= 2 && !tlds.includes(tld)) {
      setTlds([...tlds, tld]);
    }
    setNewTld("");
  };

  const handleRemoveTld = (tld: string) => {
    setTlds(tlds.filter((t) => t !== tld));
  };

  const saveApiKey = (key: string) => {
    setApiKey(key);
    if (typeof window !== "undefined") {
      if (key) localStorage.setItem("openai_api_key", key);
      else localStorage.removeItem("openai_api_key");
    }
  };

  const canProceed = (hasServerKey || apiKey.trim().length > 10) && tlds.length > 0;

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
          Configure Your Hunt
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Fine-tune the generation parameters for optimal results.
        </p>
      </div>

      <div className="grid gap-6 max-w-4xl mx-auto">
        {/* API Key - only show if no server key */}
        {!hasServerKey && (
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-amber-500" />
                OpenAI API Key
              </CardTitle>
              <CardDescription>
                Enter your API key (stored locally in browser).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                type="password"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                className="font-mono"
              />
            </CardContent>
          </Card>
        )}

        {/* Server key indicator */}
        {hasServerKey && (
          <Card className="border-green-500/30 bg-green-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-500" />
                API Key Configured
              </CardTitle>
              <CardDescription>
                Server-side API key is active and will be used automatically.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {/* TLDs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Target TLDs
            </CardTitle>
            <CardDescription>
              Which domain extensions to check for availability.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {tlds.map((tld) => (
                <Badge
                  key={tld}
                  variant="secondary"
                  className="text-sm px-3 py-1 gap-1"
                >
                  {tld}
                  <button
                    onClick={() => handleRemoveTld(tld)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder=".dev"
                value={newTld}
                onChange={(e) => setNewTld(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTld()}
                className="w-32"
              />
              <Button variant="outline" size="sm" onClick={handleAddTld}>
                Add TLD
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setTlds(DEFAULT_TLDS)}
              >
                Reset defaults
              </Button>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Switch
                checked={enableDomainHacks}
                onCheckedChange={setEnableDomainHacks}
              />
              <div>
                <Label className="font-medium">Enable Domain Hacks</Label>
                <p className="text-sm text-muted-foreground">
                  Also check creative domain hacks (e.g., bra.in, not.io, delic.io)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Generation settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" />
              Generation Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Candidate Names to Generate</Label>
                <span className="text-sm font-mono text-muted-foreground">
                  {candidateCount}
                </span>
              </div>
              <Slider
                value={[candidateCount]}
                onValueChange={([v]) => setCandidateCount(v)}
                min={50}
                max={500}
                step={25}
              />
              <p className="text-xs text-muted-foreground">
                More candidates = more domain combinations to check. 200 is a good balance.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Shortlist Size for AI Evaluation</Label>
                <span className="text-sm font-mono text-muted-foreground">
                  {shortlistCount}
                </span>
              </div>
              <Slider
                value={[shortlistCount]}
                onValueChange={([v]) => setShortlistCount(v)}
                min={10}
                max={100}
                step={5}
              />
            </div>

            <div className="space-y-2">
              <Label>AI Model</Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o-mini">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-green-500" />
                      GPT-4o Mini — Fast & cheap
                    </div>
                  </SelectItem>
                  <SelectItem value="gpt-4o">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-blue-500" />
                      GPT-4o — Better quality
                    </div>
                  </SelectItem>
                  <SelectItem value="o3-mini">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-purple-500" />
                      o3-mini — Reasoning model
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Custom instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Custom Instructions (optional)
            </CardTitle>
            <CardDescription>
              Add specific naming preferences, style guidance, or constraints.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="E.g., I prefer names with a Nordic/Scandinavian feel... or: Focus on names that convey trust and governance... or: The target audience is enterprise CTOs..."
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              className="min-h-[100px]"
            />
          </CardContent>
        </Card>

        <div className="flex justify-between">
          <Button variant="outline" size="lg" onClick={() => setStep(0)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Button
            size="lg"
            disabled={!canProceed}
            onClick={() => setStep(2)}
            className="gap-2"
          >
            Start Generation
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
