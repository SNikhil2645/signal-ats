"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  FileCheck2,
  FileText,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_RESUME_TEXT } from "@/lib/sample-data";
import { cn, countWords, formatBytes } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

export type ResumeInputMode = "upload" | "paste";

interface ResumeDropzoneProps {
  mode: ResumeInputMode;
  onModeChange: (mode: ResumeInputMode) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  pastedText: string;
  onPastedTextChange: (text: string) => void;
  error: string | null;
  onErrorChange: (error: string | null) => void;
  disabled?: boolean;
}

const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];

export function ResumeDropzone({
  mode,
  onModeChange,
  file,
  onFileChange,
  pastedText,
  onPastedTextChange,
  error,
  onErrorChange,
  disabled = false,
}: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndAcceptFile = (candidate: File) => {
    const lowerName = candidate.name.toLowerCase();
    const validExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      onErrorChange("Unsupported file type. Please choose a .pdf or .docx resume.");
      return;
    }
    if (candidate.size === 0) {
      onErrorChange("That file appears to be empty. Please select another resume.");
      return;
    }
    if (candidate.size > INPUT_LIMITS.MAX_FILE_SIZE_BYTES) {
      onErrorChange(
        `File exceeds the 4 MB limit (${formatBytes(candidate.size)}). Please compress or export a smaller PDF/DOCX.`
      );
      return;
    }
    onErrorChange(null);
    onFileChange(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) validateAndAcceptFile(dropped);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (picked) validateAndAcceptFile(picked);
    e.target.value = "";
  };

  const wordCount = countWords(pastedText);
  const errorId = "resume-input-error";

  return (
    <div className="flex h-full flex-col rounded-2xl border border-hairline bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            1. Your Resume <span className="text-rose-500" aria-hidden="true">*</span>
          </h2>
          <p className="text-xs text-ink-muted">Upload a file or paste plain text</p>
        </div>

        <div
          role="tablist"
          aria-label="Resume input mode"
          className="inline-flex rounded-lg border border-hairline bg-subtle p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "upload"}
            disabled={disabled}
            onClick={() => {
              onModeChange("upload");
              onErrorChange(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              mode === "upload"
                ? "bg-card text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink"
            )}
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            Upload
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "paste"}
            disabled={disabled}
            onClick={() => {
              onModeChange("paste");
              onErrorChange(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              mode === "paste"
                ? "bg-card text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink"
            )}
          >
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            Paste text
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        {mode === "upload" ? (
          <>
            <input
              ref={inputRef}
              id="resume-file-input"
              name="resume"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFilePick}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : "resume-file-help"}
              className="visually-hidden"
            />

            {!file ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!disabled) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-1 min-h-[240px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
                  isDragging
                    ? "border-teal-600 bg-brand-soft dark:border-teal-400"
                    : error
                      ? "border-rose-400 bg-rose-500/5"
                      : "border-hairline-strong bg-subtle/40 hover:border-teal-600/60 hover:bg-subtle/70 dark:hover:border-teal-400/60"
                )}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-hairline bg-card text-teal-700 shadow-2xs dark:text-teal-400">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-4 text-sm font-medium text-ink">
                  Drag and drop your resume here
                </p>
                <p id="resume-file-help" className="mt-1 text-xs text-ink-muted">
                  Supports text-based <strong>.pdf</strong> and <strong>.docx</strong> up to 4 MB
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                  >
                    Browse files
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onClick={() => {
                      onModeChange("paste");
                      onPastedTextChange(SAMPLE_RESUME_TEXT);
                      onErrorChange(null);
                    }}
                  >
                    Use sample resume
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 min-h-[240px] flex-col items-center justify-center gap-4 rounded-xl border border-brand-border bg-brand-soft/60 p-6 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-xs dark:bg-teal-400 dark:text-slate-950">
                  <FileCheck2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="max-w-full space-y-1">
                  <p className="truncate text-sm font-semibold text-ink" title={file.name}>
                    {file.name}
                  </p>
                  <div className="flex items-center justify-center gap-2 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1 font-mono uppercase">
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      {file.name.split(".").pop()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatBytes(file.size)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Ready to parse
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                  >
                    Replace file
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onClick={() => {
                      onFileChange(null);
                      onErrorChange(null);
                    }}
                    className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="resume-text-input" className="text-xs font-medium text-ink-secondary">
                Paste full resume content
              </label>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  onPastedTextChange(SAMPLE_RESUME_TEXT);
                  onErrorChange(null);
                }}
                className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400 cursor-pointer disabled:opacity-50"
              >
                Insert sample resume
              </button>
            </div>
            <textarea
              id="resume-text-input"
              name="resumeText"
              value={pastedText}
              onChange={(e) => {
                onPastedTextChange(e.target.value);
                if (error) onErrorChange(null);
              }}
              disabled={disabled}
              rows={10}
              maxLength={INPUT_LIMITS.MAX_RESUME_CHARS}
              placeholder="Paste your resume text here (summary, skills, experience, projects, education)..."
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : "resume-paste-meta"}
              className={cn(
                "min-h-[210px] w-full flex-1 resize-y rounded-xl border bg-subtle/40 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:bg-card focus:outline-none focus:ring-2 focus:ring-brand/40",
                error ? "border-rose-400" : "border-hairline-strong"
              )}
            />
            <div id="resume-paste-meta" className="flex items-center justify-between text-[11px] text-ink-muted font-mono tabular-nums">
              <span>{wordCount} words</span>
              <span>
                {pastedText.length.toLocaleString()} / {INPUT_LIMITS.MAX_RESUME_CHARS.toLocaleString()} chars
              </span>
            </div>
          </div>
        )}

        {error && (
          <div
            id={errorId}
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
