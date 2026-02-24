"use client";

import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ArrowLeft,
  Download,
  Heart,
  Search,
  Star,
  Globe,
  ExternalLink,
  RotateCcw,
  Copy,
  Check,
  Zap,
  Shield,
  Ear,
  Palette,
  TrendingUp,
  Filter,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo, useCallback } from "react";
import type { EvaluatedDomain } from "@/lib/store";

export default function StepResults() {
  const {
    brief,
    candidates,
    domainResults,
    shortlist,
    filterTld,
    setFilterTld,
    filterMinScore,
    setFilterMinScore,
    sortBy,
    setSortBy,
    favorites,
    toggleFavorite,
    setStep,
    reset,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("shortlist");

  const availableDomains = domainResults.filter((r) => r.available === true);
  const takenDomains = domainResults.filter((r) => r.available === false);
  const inconclusiveDomains = domainResults.filter((r) => r.available === null);

  // Get unique TLDs from shortlist
  const availableTlds = useMemo(() => {
    const tlds = new Set<string>();
    shortlist.forEach((item) => {
      const tld = "." + item.domain.split(".").slice(1).join(".");
      tlds.add(tld);
    });
    return Array.from(tlds).sort();
  }, [shortlist]);

  // Filter and sort shortlist
  const filteredShortlist = useMemo(() => {
    let items = [...shortlist];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.domain.toLowerCase().includes(q) ||
          item.positioning.toLowerCase().includes(q)
      );
    }

    if (filterTld !== "all") {
      items = items.filter((item) =>
        item.domain.endsWith(filterTld)
      );
    }

    if (filterMinScore > 0) {
      items = items.filter((item) => item.score >= filterMinScore);
    }

    items.sort((a, b) => {
      switch (sortBy) {
        case "score":
          return b.score - a.score;
        case "name":
          return a.name.localeCompare(b.name);
        case "memorability":
          return b.memorability - a.memorability;
        case "brandability":
          return b.brandability - a.brandability;
        default:
          return b.score - a.score;
      }
    });

    return items;
  }, [shortlist, searchQuery, filterTld, filterMinScore, sortBy]);

  const favoritesList = useMemo(
    () => shortlist.filter((item) => favorites.has(item.domain)),
    [shortlist, favorites]
  );

  const copyDomain = useCallback((domain: string) => {
    navigator.clipboard.writeText(domain);
    setCopiedDomain(domain);
    setTimeout(() => setCopiedDomain(null), 2000);
  }, []);

  const exportResults = useCallback(() => {
    const data = {
      generated_at: new Date().toISOString(),
      brief,
      stats: {
        candidates_generated: candidates.length,
        domains_checked: domainResults.length,
        available: availableDomains.length,
        taken: takenDomains.length,
        inconclusive: inconclusiveDomains.length,
      },
      shortlist_evaluated: shortlist,
      favorites: favoritesList,
      all_available_domains: availableDomains.map((d) => ({
        name: d.name,
        domain: d.domain,
        isDomainHack: d.isDomainHack,
      })),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brand-forge-results-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [brief, candidates, domainResults, availableDomains, takenDomains, inconclusiveDomains, shortlist, favoritesList]);

  const exportCSV = useCallback(() => {
    const headers = [
      "Rank", "Domain", "Name", "Score", "Memorability", "Pronunciation",
      "Brandability", "Positioning", "Why It Wins", "Risks", "Best For", "Favorite",
    ];
    const rows = filteredShortlist.map((item, idx) => [
      idx + 1,
      item.domain,
      item.name,
      item.score,
      item.memorability,
      item.pronunciation,
      item.brandability,
      `"${item.positioning.replace(/"/g, '""')}"`,
      `"${item.why_it_wins.replace(/"/g, '""')}"`,
      `"${item.risks.replace(/"/g, '""')}"`,
      `"${item.best_for.replace(/"/g, '""')}"`,
      favorites.has(item.domain) ? "Yes" : "No",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brand-forge-results-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredShortlist, favorites]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header with stats */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">
          Your Brand Shortlist
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          {shortlist.length} domains evaluated and scored by AI
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-4xl mx-auto">
        <MiniStat label="Generated" value={candidates.length} icon={Zap} />
        <MiniStat label="Domains Checked" value={domainResults.length} icon={Globe} />
        <MiniStat label="Available" value={availableDomains.length} color="text-green-500" icon={Check} />
        <MiniStat label="Taken" value={takenDomains.length} color="text-red-400" icon={Shield} />
        <MiniStat
          label="Favorites"
          value={favorites.size}
          color="text-pink-500"
          icon={Heart}
        />
      </div>

      {/* Brief */}
      {brief && (
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-sm">Product Brief (AI-extracted)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground leading-relaxed">{brief}</p>
          </CardContent>
        </Card>
      )}

      {/* Main content */}
      <div className="max-w-6xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <TabsList>
              <TabsTrigger value="shortlist">
                Shortlist ({filteredShortlist.length})
              </TabsTrigger>
              <TabsTrigger value="favorites">
                Favorites ({favoritesList.length})
              </TabsTrigger>
              <TabsTrigger value="all-available">
                All Available ({availableDomains.length})
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportResults}>
                <Download className="h-4 w-4 mr-2" />
                JSON
              </Button>
              <Button variant="outline" size="sm" onClick={exportCSV}>
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  reset();
                  setStep(0);
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                New Search
              </Button>
            </div>
          </div>

          {/* Filters */}
          <Card className="mb-4">
            <CardContent className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search names..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
                <Select value={filterTld} onValueChange={setFilterTld}>
                  <SelectTrigger className="w-28 h-9">
                    <SelectValue placeholder="TLD" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All TLDs</SelectItem>
                    {availableTlds.map((tld) => (
                      <SelectItem key={tld} value={tld}>
                        {tld}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                  <SelectTrigger className="w-36 h-9">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="score">Score</SelectItem>
                    <SelectItem value="name">Name</SelectItem>
                    <SelectItem value="memorability">Memorability</SelectItem>
                    <SelectItem value="brandability">Brandability</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2 min-w-[180px]">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    Min score: {filterMinScore}
                  </span>
                  <Slider
                    value={[filterMinScore]}
                    onValueChange={([v]) => setFilterMinScore(v)}
                    min={0}
                    max={10}
                    step={1}
                    className="w-24"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <TabsContent value="shortlist" className="mt-0">
            <ScrollArea className="h-[600px] pr-4">
              <div className="grid gap-3">
                <AnimatePresence>
                  {filteredShortlist.map((item, idx) => (
                    <DomainCard
                      key={item.domain}
                      item={item}
                      rank={idx + 1}
                      isFavorite={favorites.has(item.domain)}
                      onToggleFavorite={() => toggleFavorite(item.domain)}
                      onCopy={() => copyDomain(item.domain)}
                      isCopied={copiedDomain === item.domain}
                    />
                  ))}
                </AnimatePresence>
                {filteredShortlist.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    No results match your filters. Try adjusting them.
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="favorites" className="mt-0">
            <ScrollArea className="h-[600px] pr-4">
              <div className="grid gap-3">
                {favoritesList.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Click the heart icon on any domain to add it to your favorites.
                  </div>
                ) : (
                  favoritesList.map((item, idx) => (
                    <DomainCard
                      key={item.domain}
                      item={item}
                      rank={idx + 1}
                      isFavorite={true}
                      onToggleFavorite={() => toggleFavorite(item.domain)}
                      onCopy={() => copyDomain(item.domain)}
                      isCopied={copiedDomain === item.domain}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="all-available" className="mt-0">
            <ScrollArea className="h-[600px] pr-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {availableDomains.map((d) => (
                  <div
                    key={d.domain}
                    className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {d.isDomainHack && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          hack
                        </Badge>
                      )}
                      <span className="font-mono text-sm">{d.domain}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => copyDomain(d.domain)}
                    >
                      {copiedDomain === d.domain ? (
                        <Check className="h-3.5 w-3.5 text-green-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>

      <div className="flex justify-center pt-4">
        <Button variant="outline" onClick={() => setStep(1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Settings
        </Button>
      </div>
    </motion.div>
  );
}

function MiniStat({
  label,
  value,
  color,
  icon: Icon,
}: {
  label: string;
  value: number;
  color?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border">
      <Icon className={`h-4 w-4 ${color || "text-muted-foreground"}`} />
      <div>
        <div className={`text-lg font-bold leading-none ${color || ""}`}>
          {value.toLocaleString()}
        </div>
        <div className="text-[10px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function ScoreRing({ score, size = 48 }: { score: number; size?: number }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = score / 10;
  const offset = circumference * (1 - percent);

  const color =
    score >= 8
      ? "text-green-500"
      : score >= 6
      ? "text-blue-500"
      : score >= 4
      ? "text-amber-500"
      : "text-red-400";

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          className="text-muted/50"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={color}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`text-sm font-bold ${color}`}>{score}</span>
      </div>
    </div>
  );
}

function DomainCard({
  item,
  rank,
  isFavorite,
  onToggleFavorite,
  onCopy,
  isCopied,
}: {
  item: EvaluatedDomain;
  rank: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
  isCopied: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2, delay: rank * 0.02 }}
    >
      <Card
        className={`transition-all cursor-pointer hover:shadow-md ${
          isFavorite ? "border-pink-500/30 bg-pink-500/5" : ""
        }`}
        onClick={() => setExpanded(!expanded)}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {/* Rank */}
            <div className="text-2xl font-bold text-muted-foreground/50 w-8 text-right">
              {rank}
            </div>

            {/* Score ring */}
            <ScoreRing score={item.score} />

            {/* Main info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg">{item.name}</h3>
                <Badge variant="outline" className="font-mono text-xs">
                  {item.domain}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-1">
                {item.positioning}
              </p>
            </div>

            {/* Sub-scores */}
            <div className="hidden md:flex items-center gap-3">
              <Tooltip>
                <TooltipTrigger>
                  <SubScore icon={Ear} value={item.memorability} label="Memorability" />
                </TooltipTrigger>
                <TooltipContent>Memorability: {item.memorability}/10</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger>
                  <SubScore icon={Star} value={item.pronunciation} label="Pronunciation" />
                </TooltipTrigger>
                <TooltipContent>Pronunciation: {item.pronunciation}/10</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger>
                  <SubScore icon={Palette} value={item.brandability} label="Brandability" />
                </TooltipTrigger>
                <TooltipContent>Brandability: {item.brandability}/10</TooltipContent>
              </Tooltip>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite();
                }}
              >
                <Heart
                  className={`h-4 w-4 ${
                    isFavorite ? "fill-pink-500 text-pink-500" : ""
                  }`}
                />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopy();
                }}
              >
                {isCopied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(
                        `https://www.namecheap.com/domains/registration/results/?domain=${item.domain}`,
                        "_blank"
                      );
                    }}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Check on Namecheap</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Expanded details */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <Separator className="my-4" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-semibold flex items-center gap-1 mb-1">
                      <TrendingUp className="h-3.5 w-3.5 text-green-500" />
                      Why It Wins
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {item.why_it_wins}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold flex items-center gap-1 mb-1">
                      <Shield className="h-3.5 w-3.5 text-amber-500" />
                      Risks
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {item.risks}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <h4 className="text-sm font-semibold mb-1">Best For</h4>
                    <p className="text-sm text-muted-foreground">
                      {item.best_for}
                    </p>
                  </div>

                  {/* Mobile sub-scores */}
                  <div className="sm:col-span-2 flex md:hidden gap-4">
                    <SubScoreLabel icon={Ear} value={item.memorability} label="Memorability" />
                    <SubScoreLabel icon={Star} value={item.pronunciation} label="Pronunciation" />
                    <SubScoreLabel icon={Palette} value={item.brandability} label="Brandability" />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function SubScore({
  icon: Icon,
  value,
}: {
  icon: React.ElementType;
  value: number;
  label: string;
}) {
  const color =
    value >= 8
      ? "text-green-500"
      : value >= 6
      ? "text-blue-500"
      : value >= 4
      ? "text-amber-500"
      : "text-red-400";

  return (
    <div className="flex items-center gap-1">
      <Icon className={`h-3.5 w-3.5 ${color}`} />
      <span className={`text-xs font-bold ${color}`}>{value}</span>
    </div>
  );
}

function SubScoreLabel({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ElementType;
  value: number;
  label: string;
}) {
  const color =
    value >= 8
      ? "text-green-500"
      : value >= 6
      ? "text-blue-500"
      : value >= 4
      ? "text-amber-500"
      : "text-red-400";

  return (
    <div className="flex items-center gap-1.5">
      <Icon className={`h-3.5 w-3.5 ${color}`} />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-xs font-bold ${color}`}>{value}/10</span>
    </div>
  );
}
