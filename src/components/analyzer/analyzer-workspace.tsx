"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Play, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_SCENARIOS } from "@/lib/sample-data";
import { countWords } from "@/lib/utils";
import {
  analysisResultSchema,
  INPUT_LIMITS,
  type AnalysisResult,
} from "@/lib/validation/schemas";
import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { JobDescriptionInput } from "./job-description-input";
import { ProgressStepper } from "./progress-stepper";
import { ResumeDropzone, type ResumeInputMode } from "./resume-dropzone";

const SESSION_KEY = "signalats:last-result";

export function AnalyzerWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const demoParam = searchParams.get("demo");

  const [mode, setMode] = useState<ResumeInputMode>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<{
    message: string;
    retryable: boolean;
  } | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveResult, setLiveResult] = useState<AnalysisResult | null>(null);
  const [dismissedDemo, setDismissedDemo] = useState(false);

  const demoScenario = demoParam
    ? (SAMPLE_SCENARIOS.find((s) => s.id === demoParam) ?? SAMPLE_SCENARIOS[0] ?? null)
    : null;

  const result = liveResult ?? (!dismissedDemo ? demoScenario?.result ?? null : null);
  const activeDemoId = !liveResult && !dismissedDemo ? demoScenario?.id ?? null : null;

  // Restore last real result from sessionStorage once on client mount (only when no ?demo= param)
  useEffect(() => {
    if (demoParam) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved) {
          const parsed = analysisResultSchema.safeParse(JSON.parse(saved));
          if (parsed.success && parsed.data.meta.provider !== "sample") {
            setLiveResult(parsed.data);
          }
        }
      } catch {
        // Ignore invalid session cache
      }
    });
    return () => {
      cancelled = true;
    };
  }, [demoParam]);

  const handleSelectDemo = (id: string) => {
    const scenario = SAMPLE_SCENARIOS.find((s) => s.id === id) ?? SAMPLE_SCENARIOS[0];
    if (!scenario) return;
    setLiveResult(null);
    setDismissedDemo(false);
    setGlobalError(null);
    router.replace(`/analyze?demo=${scenario.id}`, { scroll: false });
  };

  const handleReset = () => {
    setLiveResult(null);
    setDismissedDemo(true);
    setGlobalError(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (demoParam) {
      router.replace("/analyze", { scroll: false });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGlobalError(null);

    let hasError = false;

    if (mode === "upload" && !file) {
      setResumeError("Please upload a .pdf or .docx resume, or switch to Paste text.");
      hasError = true;
    } else if (mode === "paste") {
      const trimmed = pastedText.trim();
      if (trimmed.length < INPUT_LIMITS.MIN_RESUME_CHARS || countWords(trimmed) < 20) {
        setResumeError(
          `Please paste at least ${INPUT_LIMITS.MIN_RESUME_CHARS} characters (20+ words) of resume content.`
        );
        hasError = true;
      }
    }

    const jdTrimmed = jobDescription.trim();
    if (jdTrimmed.length < INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS) {
      setJdError(
        `Please paste at least ${INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS} characters of the target job description.`
      );
      hasError = true;
    }

    if (hasError) return;

    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      if (mode === "upload" && file) {
        formData.append("resume", file);
      } else {
        formData.append("resumeText", pastedText);
      }
      formData.append("jobDescription", jdTrimmed);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const apiError = payload?.error;
        setGlobalError({
          message:
            typeof apiError?.message === "string"
              ? apiError.message
              : "Something went wrong while analyzing your resume. Please try again.",
          retryable: Boolean(apiError?.retryable ?? true),
        });
        return;
      }

      const validated = analysisResultSchema.safeParse(payload);
      if (!validated.success) {
        setGlobalError({
          message: "Received an unexpected response format from the server. Please retry.",
          retryable: true,
        });
        return;
      }

      setLiveResult(validated.data);
      setDismissedDemo(false);
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(validated.data));
      } catch {
        // Ignore quota errors
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setGlobalError({
        message: "Network error while contacting the analysis API. Please check your connection and retry.",
        retryable: true,
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isAnalyzing) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <ProgressStepper />
      </section>
    );
  }

  if (result) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <ResultsDashboard
          result={result}
          onReset={handleReset}
          activeDemoId={activeDemoId}
          onSelectDemo={handleSelectDemo}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Analyze Resume Alignment
          </h1>
          <p className="text-sm text-ink-secondary">
            Upload a PDF/DOCX or paste text, add the target job description, and get a transparent weighted score.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleSelectDemo("fullstack-strong")}
        >
          <Play className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <span>Try Sample Demo</span>
        </Button>
      </div>

      {globalError && (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between dark:text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{globalError.message}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSelectDemo("fullstack-strong")}
            className="shrink-0"
          >
            View sample demo
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <ResumeDropzone
            mode={mode}
            onModeChange={setMode}
            file={file}
            onFileChange={setFile}
            pastedText={pastedText}
            onPastedTextChange={setPastedText}
            error={resumeError}
            onErrorChange={setResumeError}
          />
          <JobDescriptionInput
            value={jobDescription}
            onChange={setJobDescription}
            error={jdError}
            onErrorChange={setJdError}
          />
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-hairline bg-card p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <p>
              <strong className="font-semibold text-ink">Privacy first:</strong> Files are parsed
              in memory and discarded after the request finishes. When deployed with Gemini API,
              extracted text is sent server-side for structured analysis—avoid uploading sensitive
              personal IDs.
            </p>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full shrink-0 sm:w-auto">
            <span>Analyze Resume</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </section>
  );
}
