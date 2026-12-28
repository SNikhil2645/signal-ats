"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SAMPLE_SCENARIOS, type SampleScenario } from "@/lib/sample-data";
import {
  applyTailorSelections,
  computeTailorScoreComparison,
} from "@/lib/scoring/tailor-score";
import {
  DEFAULT_SCORING_WEIGHTS,
  recalculateWithWeights,
} from "@/lib/scoring/weights";
import {
  analysisResultSchema,
  tailorResponseSchema,
  type AnalysisResult,
  type TailoredResume,
  type TailorOptions,
  type TailorResponse,
} from "@/lib/validation/schemas";
import type { ScoringWeights } from "@/types/analysis";

export interface ProviderStatus {
  provider: "ollama" | "gemini";
  model: string;
  maxFileSizeBytes: number;
}

interface SignalATSContextValue {
  // Provider status from GET /api/health
  providerStatus: ProviderStatus | null;

  // Target Role & Scenario Selection (all kept strictly in React memory — no DB / localStorage for resumes)
  scenarios: SampleScenario[];
  activeScenarioId: string;
  selectScenario: (id: string) => void;
  jobDescription: string;
  setJobDescription: (jd: string) => void;

  // Resume intake state (in memory only)
  resumeFile: File | null;
  setResumeFile: (file: File | null) => void;
  resumeText: string;
  setResumeText: (text: string) => void;
  intakeMode: "upload" | "paste";
  setIntakeMode: (mode: "upload" | "paste") => void;
  parseStatus: "idle" | "ready" | "analyzing" | "error";
  parseElapsedMs: number | null;
  lastError: string | null;
  clearError: () => void;

  // Active analysis & demo indicator
  analysisResult: AnalysisResult;
  isDemoMode: boolean;
  hasCustomUpload: boolean;
  runAnalysis: (override?: { file?: File | null; text?: string; jd?: string }) => Promise<AnalysisResult | null>;
  resetToDemo: (scenarioId?: string) => void;

  // Live deterministic rubric weights (synced across Overview, Analyzer, and Tailor)
  weights: ScoringWeights;
  setWeights: React.Dispatch<React.SetStateAction<ScoringWeights>>;
  resetWeights: () => void;
  weightedView: ReturnType<typeof recalculateWithWeights>;

  // Tailoring Studio state
  tailorOptions: TailorOptions;
  setTailorOptions: React.Dispatch<React.SetStateAction<TailorOptions>>;
  tailorDraft: TailorResponse | null;
  isTailoring: boolean;
  tailorError: string | null;
  acceptedChangeIds: Set<string>;
  toggleChangeAccepted: (id: string) => void;
  setAllChangesAccepted: (accepted: boolean) => void;
  editedChangeText: Record<string, string>;
  setEditedChangeTextForId: (id: string, text: string) => void;
  confirmedMissingKeywords: string[];
  toggleConfirmedMissingKeyword: (kw: string) => void;
  runTailor: (overrideOptions?: Partial<TailorOptions>) => Promise<TailorResponse | null>;
  activeTailoredResume: TailoredResume | null;
  liveTailorComparison: ReturnType<typeof computeTailorScoreComparison> | null;

  // Command palette modal state (⌘K)
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
}

const SignalATSContext = createContext<SignalATSContextValue | null>(null);

const DEFAULT_SCENARIO = SAMPLE_SCENARIOS[0]!;

function initAcceptedSet(draft: TailorResponse | null): Set<string> {
  return new Set((draft?.changes ?? []).map((c) => c.id));
}

export function SignalATSProvider({ children }: { children: ReactNode }) {
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);

  const [activeScenarioId, setActiveScenarioId] = useState<string>(DEFAULT_SCENARIO.id);
  const [jobDescription, setJobDescription] = useState<string>(DEFAULT_SCENARIO.jobDescription);

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState<string>("");
  const [intakeMode, setIntakeMode] = useState<"upload" | "paste">("upload");
  const [parseStatus, setParseStatus] = useState<"idle" | "ready" | "analyzing" | "error">("idle");
  const [parseElapsedMs, setParseElapsedMs] = useState<number | null>(DEFAULT_SCENARIO.result.meta.processingMs);
  const [lastError, setLastError] = useState<string | null>(null);

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult>(DEFAULT_SCENARIO.result);
  const [weights, setWeights] = useState<ScoringWeights>({ ...DEFAULT_SCORING_WEIGHTS });

  const [tailorOptions, setTailorOptions] = useState<TailorOptions>({
    integrateKeywords: true,
    tailorBullets: true,
    singlePage: true,
  });
  const [tailorDraft, setTailorDraft] = useState<TailorResponse | null>(DEFAULT_SCENARIO.sampleTailor);
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [acceptedChangeIds, setAcceptedChangeIds] = useState<Set<string>>(() =>
    initAcceptedSet(DEFAULT_SCENARIO.sampleTailor)
  );
  const [editedChangeText, setEditedChangeText] = useState<Record<string, string>>({});
  const [confirmedMissingKeywords, setConfirmedMissingKeywords] = useState<string[]>([]);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Wire live provider status dot dynamically to GET /api/health
  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          active &&
          data?.status === "ok" &&
          (data.provider === "ollama" || data.provider === "gemini")
        ) {
          setProviderStatus({
            provider: data.provider,
            model: data.model,
            maxFileSizeBytes: data.maxFileSizeBytes ?? 4 * 1024 * 1024,
          });
        }
      })
      .catch(() => {
        // Leave null if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Global ⌘K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isDemoMode = analysisResult.meta.provider === "sample";
  const hasCustomUpload = Boolean(resumeFile || resumeText.trim().length > 0);

  const selectScenario = useCallback((id: string) => {
    const scenario = SAMPLE_SCENARIOS.find((s) => s.id === id) ?? DEFAULT_SCENARIO;
    setActiveScenarioId(scenario.id);
    setJobDescription(scenario.jobDescription);
    setResumeFile(null);
    setResumeText("");
    setAnalysisResult(scenario.result);
    setParseElapsedMs(scenario.result.meta.processingMs);
    setParseStatus("ready");
    setLastError(null);
    setTailorDraft(scenario.sampleTailor);
    setTailorError(null);
    setAcceptedChangeIds(initAcceptedSet(scenario.sampleTailor));
    setEditedChangeText({});
    setConfirmedMissingKeywords([]);
  }, []);

  const resetToDemo = useCallback(
    (scenarioId?: string) => {
      selectScenario(scenarioId ?? activeScenarioId ?? DEFAULT_SCENARIO.id);
    },
    [activeScenarioId, selectScenario]
  );

  const resetWeights = useCallback(() => {
    setWeights({ ...DEFAULT_SCORING_WEIGHTS });
  }, []);

  const runAnalysis = useCallback(
    async (override?: { file?: File | null; text?: string; jd?: string }) => {
      const targetFile = override?.file !== undefined ? override.file : resumeFile;
      const targetText = override?.text !== undefined ? override.text : resumeText;
      const targetJd = override?.jd !== undefined ? override.jd : jobDescription;

      setLastError(null);
      setParseStatus("analyzing");
      const started = performance.now();

      try {
        const formData = new FormData();
        if (targetFile) {
          formData.append("resume", targetFile);
        } else if (targetText.trim().length > 0) {
          formData.append("resumeText", targetText.trim());
        } else {
          setLastError("Please upload a PDF/DOCX resume or paste your resume text first.");
          setParseStatus("error");
          return null;
        }

        if (targetJd.trim().length < 80) {
          setLastError("Please provide at least 80 characters for the target job description.");
          setParseStatus("error");
          return null;
        }

        formData.append("jobDescription", targetJd.trim());

        const res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          setLastError(
            typeof payload?.error?.message === "string"
              ? payload.error.message
              : "Analysis failed. Please verify your file and try again."
          );
          setParseStatus("error");
          return null;
        }

        const parsed = analysisResultSchema.safeParse(payload);
        if (!parsed.success) {
          setLastError("Received an invalid analysis response from the server.");
          setParseStatus("error");
          return null;
        }

        setAnalysisResult(parsed.data);
        setParseElapsedMs(Math.round(performance.now() - started));
        setParseStatus("ready");
        // Clear old sample tailor draft so next tailor action targets the user's real resume
        setTailorDraft(null);
        setAcceptedChangeIds(new Set());
        setEditedChangeText({});
        setConfirmedMissingKeywords([]);
        return parsed.data;
      } catch {
        setLastError("Network error while analyzing resume. Please check your connection and retry.");
        setParseStatus("error");
        return null;
      }
    },
    [jobDescription, resumeFile, resumeText]
  );

  const runTailor = useCallback(
    async (overrideOptions?: Partial<TailorOptions>) => {
      const mergedOptions: TailorOptions = { ...tailorOptions, ...overrideOptions };
      setTailorError(null);

      // In demo mode, reuse deterministic sample draft cleanly without burning API quota
      if (analysisResult.meta.provider === "sample") {
        const scenario =
          SAMPLE_SCENARIOS.find((s) => s.id === activeScenarioId) ?? DEFAULT_SCENARIO;
        setTailorDraft(scenario.sampleTailor);
        setAcceptedChangeIds(initAcceptedSet(scenario.sampleTailor));
        setEditedChangeText({});
        setConfirmedMissingKeywords([]);
        return scenario.sampleTailor;
      }

      if (!analysisResult.extraction) {
        setTailorError("Please run a resume analysis first so we have structured resume data to tailor.");
        return null;
      }

      setIsTailoring(true);
      try {
        const res = await fetch("/api/tailor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            parsedResume: analysisResult.extraction.resume,
            jobDescription,
            targetRole: analysisResult.jobSummary.roleTitle,
            extractedRequirements: analysisResult.extraction.jobDescription,
            options: mergedOptions,
          }),
        });

        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          setTailorError(
            typeof payload?.error?.message === "string"
              ? payload.error.message
              : "Tailoring request failed. Please retry."
          );
          return null;
        }

        const parsed = tailorResponseSchema.safeParse(payload);
        if (!parsed.success) {
          setTailorError("Received an unexpected tailoring payload from the server.");
          return null;
        }

        setTailorDraft(parsed.data);
        setAcceptedChangeIds(initAcceptedSet(parsed.data));
        setEditedChangeText({});
        setConfirmedMissingKeywords([]);
        return parsed.data;
      } catch {
        setTailorError("Network error while tailoring resume. Please try again.");
        return null;
      } finally {
        setIsTailoring(false);
      }
    },
    [activeScenarioId, analysisResult, jobDescription, tailorOptions]
  );

  const toggleChangeAccepted = useCallback((id: string) => {
    setAcceptedChangeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setAllChangesAccepted = useCallback(
    (accepted: boolean) => {
      if (!tailorDraft) return;
      setAcceptedChangeIds(
        accepted ? new Set(tailorDraft.changes.map((c) => c.id)) : new Set()
      );
    },
    [tailorDraft]
  );

  const setEditedChangeTextForId = useCallback((id: string, text: string) => {
    setEditedChangeText((prev) => ({ ...prev, [id]: text }));
  }, []);

  const toggleConfirmedMissingKeyword = useCallback((kw: string) => {
    setConfirmedMissingKeywords((prev) =>
      prev.includes(kw) ? prev.filter((item) => item !== kw) : [...prev, kw]
    );
  }, []);

  const weightedView = useMemo(
    () => recalculateWithWeights(analysisResult.categories, weights),
    [analysisResult.categories, weights]
  );

  // Build active tailored resume applying user's live Accept/Reject + inline edits + confirmed missing keywords
  const activeTailoredResume = useMemo<TailoredResume | null>(() => {
    const baseResume = analysisResult.extraction?.resume;
    if (!baseResume) return tailorDraft?.tailoredResume ?? null;

    if (!tailorDraft) {
      return applyTailorSelections({
        baseResume,
        changes: [],
        acceptedIds: new Set(),
        editedTextById: {},
        confirmedKeywords: confirmedMissingKeywords,
      });
    }

    return applyTailorSelections({
      baseResume,
      changes: tailorDraft.changes,
      acceptedIds: acceptedChangeIds,
      editedTextById: editedChangeText,
      confirmedKeywords: confirmedMissingKeywords,
    });
  }, [
    acceptedChangeIds,
    analysisResult.extraction?.resume,
    confirmedMissingKeywords,
    editedChangeText,
    tailorDraft,
  ]);

  // Live deterministic score comparison reflecting current toggles, edits, AND rubric weights!
  const liveTailorComparison = useMemo(() => {
    const extraction = analysisResult.extraction;
    if (!extraction || !activeTailoredResume) return null;

    return computeTailorScoreComparison({
      originalResume: extraction.resume,
      tailoredResume: activeTailoredResume,
      requirements: extraction.jobDescription,
      weights,
    });
  }, [activeTailoredResume, analysisResult.extraction, weights]);

  const value: SignalATSContextValue = {
    providerStatus,
    scenarios: SAMPLE_SCENARIOS,
    activeScenarioId,
    selectScenario,
    jobDescription,
    setJobDescription,
    resumeFile,
    setResumeFile,
    resumeText,
    setResumeText,
    intakeMode,
    setIntakeMode,
    parseStatus,
    parseElapsedMs,
    lastError,
    clearError: () => setLastError(null),
    analysisResult,
    isDemoMode,
    hasCustomUpload,
    runAnalysis,
    resetToDemo,
    weights,
    setWeights,
    resetWeights,
    weightedView,
    tailorOptions,
    setTailorOptions,
    tailorDraft,
    isTailoring,
    tailorError,
    acceptedChangeIds,
    toggleChangeAccepted,
    setAllChangesAccepted,
    editedChangeText,
    setEditedChangeTextForId,
    confirmedMissingKeywords,
    toggleConfirmedMissingKeyword,
    runTailor,
    activeTailoredResume,
    liveTailorComparison,
    commandPaletteOpen,
    setCommandPaletteOpen,
  };

  return (
    <SignalATSContext.Provider value={value}>{children}</SignalATSContext.Provider>
  );
}

export function useSignalATS() {
  const ctx = useContext(SignalATSContext);
  if (!ctx) {
    throw new Error("useSignalATS must be used inside SignalATSProvider");
  }
  return ctx;
}
