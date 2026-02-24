import { create } from "zustand";

export interface Candidate {
  name: string;
  rationale: string;
  keywords: string[];
  style_tags: string[];
}

export interface DomainResult {
  name: string;
  domain: string;
  available: boolean | null;
  reason: string;
  isDomainHack?: boolean;
}

export interface EvaluatedDomain {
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
}

export interface BrandForgeState {
  // Step management
  currentStep: number;
  setStep: (step: number) => void;

  // Input
  contextText: string;
  setContextText: (text: string) => void;
  uploadedFiles: string[];
  setUploadedFiles: (files: string[]) => void;

  // Configuration
  tlds: string[];
  setTlds: (tlds: string[]) => void;
  enableDomainHacks: boolean;
  setEnableDomainHacks: (enabled: boolean) => void;
  candidateCount: number;
  setCandidateCount: (count: number) => void;
  shortlistCount: number;
  setShortlistCount: (count: number) => void;
  model: string;
  setModel: (model: string) => void;
  customInstructions: string;
  setCustomInstructions: (instructions: string) => void;

  // Generation state
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;
  generationProgress: GenerationProgress;
  setGenerationProgress: (progress: GenerationProgress) => void;

  // Results
  brief: string;
  setBrief: (brief: string) => void;
  candidates: Candidate[];
  setCandidates: (candidates: Candidate[]) => void;
  domainResults: DomainResult[];
  setDomainResults: (results: DomainResult[]) => void;
  shortlist: EvaluatedDomain[];
  setShortlist: (shortlist: EvaluatedDomain[]) => void;

  // Filters
  filterTld: string;
  setFilterTld: (tld: string) => void;
  filterMinScore: number;
  setFilterMinScore: (score: number) => void;
  sortBy: "score" | "name" | "memorability" | "brandability";
  setSortBy: (sort: "score" | "name" | "memorability" | "brandability") => void;

  // Favorites
  favorites: Set<string>;
  toggleFavorite: (domain: string) => void;

  // Reset
  reset: () => void;
}

export interface GenerationProgress {
  phase: "idle" | "generating" | "checking_domains" | "evaluating" | "done" | "error";
  message: string;
  percent: number;
  domainsChecked: number;
  domainsTotal: number;
}

const initialProgress: GenerationProgress = {
  phase: "idle",
  message: "",
  percent: 0,
  domainsChecked: 0,
  domainsTotal: 0,
};

export const useStore = create<BrandForgeState>((set) => ({
  currentStep: 0,
  setStep: (step) => set({ currentStep: step }),

  contextText: "",
  setContextText: (text) => set({ contextText: text }),
  uploadedFiles: [],
  setUploadedFiles: (files) => set({ uploadedFiles: files }),

  tlds: [".ai", ".com", ".io", ".tech", ".it"],
  setTlds: (tlds) => set({ tlds }),
  enableDomainHacks: true,
  setEnableDomainHacks: (enabled) => set({ enableDomainHacks: enabled }),
  candidateCount: 200,
  setCandidateCount: (count) => set({ candidateCount: count }),
  shortlistCount: 30,
  setShortlistCount: (count) => set({ shortlistCount: count }),
  model: "gpt-4o-mini",
  setModel: (model) => set({ model }),
  customInstructions: "",
  setCustomInstructions: (instructions) => set({ customInstructions: instructions }),

  isGenerating: false,
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  generationProgress: initialProgress,
  setGenerationProgress: (progress) => set({ generationProgress: progress }),

  brief: "",
  setBrief: (brief) => set({ brief }),
  candidates: [],
  setCandidates: (candidates) => set({ candidates }),
  domainResults: [],
  setDomainResults: (results) => set({ domainResults: results }),
  shortlist: [],
  setShortlist: (shortlist) => set({ shortlist }),

  filterTld: "all",
  setFilterTld: (tld) => set({ filterTld: tld }),
  filterMinScore: 0,
  setFilterMinScore: (score) => set({ filterMinScore: score }),
  sortBy: "score",
  setSortBy: (sort) => set({ sortBy: sort }),

  favorites: new Set(),
  toggleFavorite: (domain) =>
    set((state) => {
      const next = new Set(state.favorites);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return { favorites: next };
    }),

  reset: () =>
    set({
      currentStep: 0,
      contextText: "",
      uploadedFiles: [],
      isGenerating: false,
      generationProgress: initialProgress,
      brief: "",
      candidates: [],
      domainResults: [],
      shortlist: [],
      favorites: new Set(),
    }),
}));
