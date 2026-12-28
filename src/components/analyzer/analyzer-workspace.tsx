"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Play, ShieldCheck } from "lucide-react";
import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { Button } from "@/components/ui/button";
import { useSignalATS } from "@/context/signal-ats-context";
import { countWords } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";
import { JobDescriptionInput } from "./job-description-input";
import { ProgressStepper } from "./progress-stepper";
import { ResumeDropzone } from "./resume-dropzone";

export function AnalyzerWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const demoParam = searchParams.get("demo");

  const {
    intakeMode,
    setIntakeMode,
    resumeFile,
    setResumeFile,
    resumeText,
    setResumeText,
    jobDescription,
    setJobDescription,
    analysisResult,
    isDemoMode,
    parseStatus,
    lastError,
    clearError,
    activeScenarioId,
    selectScenario,
    runAnalysis,
  } = useSignalATS();

  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  // Show dashboard automatically when ?demo= is specified or after a real live analysis
  const [showInputForm, setShowInputForm] = useState<boolean>(!demoParam && isDemoMode);

  // If user arrives via ?demo=<id>, sync scenario into shared context
  useEffect(() => {
    if (!demoParam) return;
    if (demoParam !== activeScenarioId) {
      selectScenario(demoParam);
    }
  }, [activeScenarioId, demoParam, selectScenario]);

  const isAnalyzing = parseStatus === "analyzing";
  const showingDashboard = Boolean(demoParam) || (!showInputForm && !isAnalyzing);

  const handleSelectDemo = (id: string) => {
    selectScenario(id);
    setShowInputForm(false);
    router.replace(`/analyze?demo=${id}`, { scroll: false });
  };

  const handleReset = () => {
    setShowInputForm(true);
    clearError();
    if (demoParam) {
      router.replace("/analyze", { scroll: false });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearError();

    let hasError = false;

    const hasExtractedText = resumeText.trim().length > 0;
    if (intakeMode === "upload" && !resumeFile && !hasExtractedText) {
      setResumeError("Please upload a document or image, or switch to Paste text.");
      hasError = true;
    } else {
      const trimmed = resumeText.trim();
      if (!resumeFile && (trimmed.length < INPUT_LIMITS.MIN_RESUME_CHARS || countWords(trimmed) < 20)) {
        setResumeError(
          `Please provide at least ${INPUT_LIMITS.MIN_RESUME_CHARS} characters (20+ words) of resume content.`
        );
        hasError = true;
      } else if (hasExtractedText && (trimmed.length < INPUT_LIMITS.MIN_RESUME_CHARS || countWords(trimmed) < 20)) {
        setResumeError(
          `Extracted resume text is shorter than ${INPUT_LIMITS.MIN_RESUME_CHARS} characters (20+ words). Edit or paste more content.`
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

    // Prefer already-extracted/reviewed resumeText (avoids double OCR/parse!)
    const result = await runAnalysis({
      file: hasExtractedText ? null : resumeFile,
      text: hasExtractedText ? resumeText : "",
      jd: jdTrimmed,
    });

    if (result) {
      setShowInputForm(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isAnalyzing) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16">
        <ProgressStepper />
      </section>
    );
  }

  if (showingDashboard) {
    return (
      <section className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5 sm:py-8">
        <ResultsDashboard
          result={analysisResult}
          onReset={handleReset}
          activeDemoId={isDemoMode ? activeScenarioId : null}
          onSelectDemo={handleSelectDemo}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1440px] px-3 py-8 sm:px-5 sm:py-10">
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
          onClick={() => handleSelectDemo(activeScenarioId || "fullstack-strong")}
        >
          <Play className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>Try Sample Demo</span>
        </Button>
      </div>

      {lastError && (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{lastError}</p>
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
            mode={intakeMode}
            onModeChange={setIntakeMode}
            file={resumeFile}
            onFileChange={setResumeFile}
            pastedText={resumeText}
            onPastedTextChange={setResumeText}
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

        <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <p>
              <strong className="font-semibold text-ink">Privacy first:</strong> Files and images
              are processed in memory and never saved to a database or localStorage. Only extracted
              text (or file/image bytes during OCR fallback) is sent server-side to the active AI
              provider.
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
