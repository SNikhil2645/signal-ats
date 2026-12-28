"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  FileCheck2,
  Loader2,
  Play,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { SAMPLE_RESUME_TEXT } from "@/lib/sample-data";
import {
  CLIENT_ACCEPT_ATTR,
  extractClipboardImages,
  uploadAndParseDocument,
} from "@/lib/client/parse-upload";
import { cn } from "@/lib/utils";

export function IntakeColumn() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const {
    resumeFile,
    setResumeFile,
    resumeText,
    setResumeText,
    intakeMode,
    setIntakeMode,
    parseStatus,
    parseElapsedMs,
    lastError,
    clearError,
    analysisResult,
    isDemoMode,
    runAnalysis,
    resetToDemo,
  } = useSignalATS();

  const acceptFile = async (file: File) => {
    setLocalError(null);
    clearError();
    setIntakeMode("upload");
    setIsParsingFile(true);
    try {
      const parsed = await uploadAndParseDocument(file, "resume");
      setResumeFile(file);
      setResumeText(parsed.text);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not parse this file. Try another format."
      );
      setResumeFile(null);
      setResumeText("");
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleAnalyze = async () => {
    setLocalError(null);
    const hasExtracted = resumeText.trim().length > 0;
    if (!resumeFile && !hasExtracted) {
      router.push("/analyze");
      return;
    }
    // Reuse extracted resumeText to avoid double parsing/OCR!
    const res = await runAnalysis({
      file: hasExtracted ? null : resumeFile,
      text: hasExtracted ? resumeText : "",
    });
    if (res) {
      router.push("/analyze");
    }
  };

  const elapsedSec = parseElapsedMs !== null ? (parseElapsedMs / 1000).toFixed(2) : null;
  const displayName = resumeFile?.name ?? analysisResult.meta.fileName ?? "sample-resume.pdf";
  const topSkills = analysisResult.skills.matched.slice(0, 4);
  const errorMessage = localError ?? lastError;

  return (
    <div className="flex flex-col justify-between gap-5">
      <div className="space-y-4">
        {/* Top Pill Badge */}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 font-mono text-[11px] font-medium text-brand">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Explainable ATS Scoring · Zero Guesswork</span>
        </span>

        {/* Display Headline with Hand-Drawn SVG Brush Underline on "Apply." */}
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-[2.75rem] lg:text-[2.9rem] lg:leading-[1.06]">
          Know your true fit before you hit{" "}
          <span className="relative inline-block text-teal-400">
            Apply.
            <svg
              aria-hidden="true"
              viewBox="0 0 180 18"
              fill="none"
              className="absolute -bottom-1.5 left-0 w-full text-teal-400/90"
            >
              <path
                d="M3 13.5C36 6.2 98 3.5 177 8.5"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M18 15.8C62 11.4 118 9.8 164 12.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
          </span>
        </h1>

        <p className="text-sm leading-relaxed text-ink-secondary">
          Parse PDF, DOCX, or pasted resumes strictly in memory. Extract requirements via{" "}
          <strong className="font-medium text-ink">Ollama or Gemini</strong>, compute a transparent
          weighted match score in pure TypeScript, and receive truthful coaching grounded in your
          real experience.
        </p>
      </div>

      {/* Document Intake Glass Card */}
      <div
        onPaste={(e) => {
          const images = extractClipboardImages(e.clipboardData);
          if (images[0]) {
            e.preventDefault();
            void acceptFile(images[0]);
          }
        }}
        className="glass-panel rounded-2xl p-4 sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            Document Intake
          </span>
          <div className="inline-flex rounded-lg border border-hairline bg-subtle p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setIntakeMode("upload")}
              className={cn(
                "rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer",
                intakeMode === "upload" ? "bg-brand-soft text-brand" : "text-ink-muted hover:text-ink"
              )}
            >
              Upload
            </button>
            <button
              type="button"
              onClick={() => setIntakeMode("paste")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer",
                intakeMode === "paste" ? "bg-brand-soft text-brand" : "text-ink-muted hover:text-ink"
              )}
            >
              <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
              Paste
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={CLIENT_ACCEPT_ATTR}
          onChange={(e) => {
            const picked = e.target.files?.[0];
            if (picked) void acceptFile(picked);
            e.target.value = "";
          }}
          className="visually-hidden"
          aria-label="Upload PDF or DOCX resume"
        />

        {intakeMode === "upload" ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) acceptFile(dropped);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Drop PDF or DOCX resume or click to browse"
            className={cn(
              "group flex flex-col gap-3 rounded-xl border border-dashed p-4 transition-all cursor-pointer",
              dragging
                ? "border-brand bg-brand-soft"
                : "border-hairline-strong bg-subtle/60 hover:border-brand/60 hover:bg-subtle"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-brand">
                  {resumeFile || isDemoMode ? (
                    <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{displayName}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-emerald-500 dark:text-emerald-300">
                    {isParsingFile
                      ? "Extracting text in memory…"
                      : parseStatus === "analyzing"
                        ? "Analyzing with AI…"
                        : `Memory-parsed${elapsedSec ? ` · ${elapsedSec}s` : ""}${
                            isDemoMode && !resumeFile ? " · demo" : ""
                          }`}
                  </p>
                </div>
              </div>

              {resumeFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setResumeFile(null);
                    setResumeText("");
                  }}
                  aria-label="Remove uploaded file"
                  className="rounded-md p-1 text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {topSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {topSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-hairline bg-card/60 px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                  >
                    {skill}
                  </span>
                ))}
                <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                  Drop PDF/DOCX to replace
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                if (localError) setLocalError(null);
              }}
              rows={5}
              placeholder="Paste your resume text here…"
              aria-label="Paste resume text"
              className="w-full resize-none rounded-xl border border-hairline-strong bg-subtle px-3 py-2.5 text-xs leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            <button
              type="button"
              onClick={() => setResumeText(SAMPLE_RESUME_TEXT)}
              className="font-mono text-[10px] text-brand hover:underline cursor-pointer"
            >
              Insert sample resume text
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={parseStatus === "analyzing"}
            onClick={handleAnalyze}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.25)] transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
          >
            {parseStatus === "analyzing" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            <span>Analyze Your Resume</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => resetToDemo("fullstack-strong")}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-hairline-strong bg-subtle px-4 text-xs font-medium text-ink transition-colors hover:border-brand/50 hover:bg-brand-soft cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Try Sample Demo</span>
          </button>
        </div>
      </div>

      {/* Trust Row */}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium text-ink-muted">
        <li className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          No account required
        </li>
        <li className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Zero resume storage
        </li>
        <li className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Never fabricates claims
        </li>
      </ul>
    </div>
  );
}
