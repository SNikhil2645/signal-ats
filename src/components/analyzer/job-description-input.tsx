"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Image as ImageIcon,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  CLIENT_ACCEPT_ATTR,
  extractClipboardImages,
  FORMAT_BADGE_LABELS,
  uploadAndParseDocument,
} from "@/lib/client/parse-upload";
import { SAMPLE_JOB_DESCRIPTION } from "@/lib/sample-data";
import { cn, countWords } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

type JdInputMode = "paste" | "upload" | "image";

interface JdScreenshotChip {
  id: string;
  name: string;
  url: string;
  extractedText: string;
}

interface JobDescriptionInputProps {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  onErrorChange: (error: string | null) => void;
  disabled?: boolean;
}

const MAX_SCREENSHOTS = 4;

export function JobDescriptionInput({
  value,
  onChange,
  error,
  onErrorChange,
  disabled = false,
}: JobDescriptionInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<JdInputMode>("paste");
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractLabel, setExtractLabel] = useState("Extracting text...");
  const [truncatedWarning, setTruncatedWarning] = useState(false);
  const [screenshots, setScreenshots] = useState<JdScreenshotChip[]>([]);

  const screenshotsRef = useRef<JdScreenshotChip[]>([]);
  const valueRef = useRef<string>(value);
  useEffect(() => {
    screenshotsRef.current = screenshots;
  }, [screenshots]);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Revoke any remaining temporary object URLs on unmount
  useEffect(() => {
    return () => {
      for (const chip of screenshotsRef.current) {
        URL.revokeObjectURL(chip.url);
      }
    };
  }, []);

  const appendExtractedText = (newText: string, truncated?: boolean) => {
    const current = valueRef.current;
    const combined = current.trim() ? `${current.trim()}\n\n${newText.trim()}` : newText.trim();
    if (combined.length > INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS) {
      const sliced = combined.slice(0, INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS);
      valueRef.current = sliced;
      onChange(sliced);
      setTruncatedWarning(true);
    } else {
      valueRef.current = combined;
      onChange(combined);
      setTruncatedWarning(Boolean(truncated));
    }
    onErrorChange(null);
  };

  const handleExtractFile = async (file: File, isScreenshot = false) => {
    if (isScreenshot && screenshots.length >= MAX_SCREENSHOTS) {
      onErrorChange(`You can attach up to ${MAX_SCREENSHOTS} job description screenshots.`);
      return;
    }

    onErrorChange(null);
    setIsExtracting(true);
    setExtractLabel(
      isScreenshot || file.type.startsWith("image/")
        ? "Extracting text from image..."
        : `Extracting text from ${file.name}...`
    );

    const previewUrl =
      isScreenshot || file.type.startsWith("image/") ? URL.createObjectURL(file) : null;

    try {
      const parsed = await uploadAndParseDocument(file, "jd");
      if (previewUrl) {
        setScreenshots((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${prev.length}`,
            name: file.name,
            url: previewUrl,
            extractedText: parsed.text,
          },
        ]);
      }
      appendExtractedText(parsed.text, parsed.truncated);
      setMode("paste");
    } catch (err) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      onErrorChange(
        err instanceof Error
          ? err.message
          : "Could not extract text from that file. Please try again or paste text."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleGlobalPaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (disabled || isExtracting) return;
    const images = extractClipboardImages(e.clipboardData);
    if (images.length === 0) return;

    // Intercept pasted screenshots seamlessly even while focused inside Paste Text textarea!
    e.preventDefault();
    const available = MAX_SCREENSHOTS - screenshots.length;
    if (available <= 0) {
      onErrorChange(`Maximum of ${MAX_SCREENSHOTS} screenshots reached. Remove one to paste another.`);
      return;
    }

    for (const img of images.slice(0, available)) {
      await handleExtractFile(img, true);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isExtracting) return;
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const f of files.slice(0, MAX_SCREENSHOTS)) {
      await handleExtractFile(f, f.type.startsWith("image/"));
    }
  };

  const removeScreenshot = (id: string) => {
    setScreenshots((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        const remaining = prev.filter((s) => s.id !== id);
        if (target.extractedText && valueRef.current.includes(target.extractedText)) {
          const updated = valueRef.current
            .replace(target.extractedText, "")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
          valueRef.current = updated;
          onChange(updated);
        }
        return remaining;
      }
      return prev;
    });
  };

  const clearAll = () => {
    for (const chip of screenshots) {
      URL.revokeObjectURL(chip.url);
    }
    setScreenshots([]);
    onChange("");
    setTruncatedWarning(false);
    onErrorChange(null);
  };

  const charCount = value.trim().length;
  const wordCount = countWords(value);
  const meetsMin = charCount >= INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS;
  const errorId = "jd-input-error";

  return (
    <div
      onPaste={(e) => void handleGlobalPaste(e)}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => void handleDrop(e)}
      className={cn(
        "glass-panel flex h-full flex-col rounded-2xl transition-all",
        isDragging && "ring-2 ring-brand ring-offset-0"
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={CLIENT_ACCEPT_ATTR}
        multiple
        onChange={async (e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          for (const f of picked.slice(0, MAX_SCREENSHOTS)) {
            await handleExtractFile(f, f.type.startsWith("image/"));
          }
        }}
        className="visually-hidden"
        aria-label="Upload job description document or image"
      />

      {/* Header with Segmented Tabs + Load Sample + Clear */}
      <div className="flex flex-col gap-2.5 border-b border-hairline px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <label htmlFor="job-description-input" className="block font-display text-sm font-semibold text-ink">
            2. Target Job Description <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <p className="text-xs text-ink-muted">
            Paste text, upload a doc/PDF, or Ctrl+V screenshots (up to 4)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Job description input mode"
            className="inline-flex rounded-lg border border-hairline bg-subtle p-0.5 text-[11px]"
          >
            {(
              [
                { id: "paste", label: "Paste Text" },
                { id: "upload", label: "Upload File" },
                { id: "image", label: "Paste Image" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                disabled={disabled}
                onClick={() => {
                  setMode(tab.id);
                  onErrorChange(null);
                }}
                className={cn(
                  "rounded-md px-2 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap",
                  mode === tab.id
                    ? "bg-brand-soft text-brand ring-1 ring-brand-border"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange(SAMPLE_JOB_DESCRIPTION);
              setMode("paste");
              setTruncatedWarning(false);
              onErrorChange(null);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-subtle px-2 py-1 text-[11px] font-medium text-brand transition-colors hover:bg-brand-soft cursor-pointer disabled:opacity-50"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load sample JD</span>
          </button>

          {(value.length > 0 || screenshots.length > 0) && (
            <button
              type="button"
              disabled={disabled}
              onClick={clearAll}
              aria-label="Clear job description"
              className="inline-flex items-center justify-center rounded-md p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        {/* Stacked Thumbnail Chips for Pasted/Uploaded Screenshots */}
        {screenshots.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {screenshots.map((chip, idx) => (
              <div
                key={chip.id}
                className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-soft/60 p-1.5 pr-2"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={chip.url}
                  alt={`Job description screenshot ${idx + 1}`}
                  className="h-8 w-8 rounded object-cover border border-hairline"
                />
                <div className="min-w-0 max-w-[120px]">
                  <p className="truncate font-mono text-[10px] font-medium text-ink">
                    Shot #{idx + 1}
                  </p>
                  <p className="truncate font-mono text-[9px] text-ink-muted">{chip.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeScreenshot(chip.id)}
                  aria-label={`Remove screenshot ${idx + 1}`}
                  className="rounded p-0.5 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Active Extraction Glass Spinner Overlay */}
        {isExtracting ? (
          <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-brand-border bg-brand-soft/40 p-6 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-brand" aria-hidden="true" />
            <p className="text-sm font-medium text-ink">{extractLabel}</p>
            <p className="text-xs text-ink-secondary">
              Extracted text will appear in the editable editor automatically.
            </p>
          </div>
        ) : mode === "upload" ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "flex min-h-[240px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer",
              isDragging
                ? "border-brand bg-brand-soft"
                : "border-hairline-strong bg-subtle/40 hover:border-brand/60 hover:bg-subtle/70"
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-medium text-ink">
              Drop a Job Description document or screenshot
            </p>
            <p className="mt-1 text-xs text-ink-muted">Click to browse files (max 4 MB)</p>
            <div className="mt-3 flex max-w-sm flex-wrap justify-center gap-1">
              {FORMAT_BADGE_LABELS.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded border border-hairline bg-card/70 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-ink-secondary"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        ) : mode === "image" ? (
          <div
            tabIndex={0}
            role="region"
            aria-label="Paste job description screenshot area"
            className={cn(
              "flex min-h-[240px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand",
              isDragging
                ? "border-brand bg-brand-soft"
                : "border-hairline-strong bg-subtle/40 hover:border-brand/60"
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand">
              <ImageIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-medium text-ink">
              Click here &amp; press <kbd className="rounded border border-hairline-strong bg-card px-1.5 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> / <kbd className="rounded border border-hairline-strong bg-card px-1.5 py-0.5 font-mono text-[10px]">Cmd+V</kbd>
            </p>
            <p className="mt-1 max-w-xs text-xs text-ink-muted">
              Supports up to {MAX_SCREENSHOTS} screenshots (LinkedIn, WhatsApp, campus flyers).
              Text merges in order automatically.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 rounded-lg border border-hairline-strong bg-subtle px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/50 cursor-pointer"
            >
              Or browse images
            </button>
          </div>
        ) : (
          <textarea
            id="job-description-input"
            name="jobDescription"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (error) onErrorChange(null);
            }}
            onBlur={() => {
              if (charCount > 0 && !meetsMin) {
                onErrorChange(
                  `Please provide at least ${INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS} characters so requirements can be extracted accurately.`
                );
              }
            }}
            disabled={disabled}
            rows={11}
            maxLength={INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS}
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : "jd-input-meta"}
            placeholder="Paste job description text, drop a PDF/DOCX/image here, or press Ctrl+V with a screenshot on your clipboard…"
            className={cn(
              "min-h-[240px] w-full flex-1 resize-y rounded-xl border bg-subtle/40 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:bg-card focus:outline-none focus:ring-2 focus:ring-brand/40",
              isDragging
                ? "border-dashed border-brand bg-brand-soft/40"
                : error
                  ? "border-rose-400"
                  : "border-hairline-strong"
            )}
          />
        )}

        <div
          id="jd-input-meta"
          className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums"
        >
          <span
            className={cn(
              "inline-flex items-center gap-1 font-sans text-xs",
              meetsMin ? "font-medium text-emerald-500 dark:text-emerald-300" : "text-ink-muted"
            )}
          >
            {meetsMin ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ready for extraction ({wordCount} words)
              </>
            ) : (
              `Minimum ${INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS} characters (${Math.max(
                0,
                INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS - charCount
              )} more needed)`
            )}
          </span>
          <span className="text-ink-muted">
            {charCount.toLocaleString()} / {INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS.toLocaleString()}
          </span>
        </div>

        {truncatedWarning && (
          <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-[11px] text-amber-600 dark:text-amber-300">
            Extracted text exceeded 15,000 characters and was truncated safely. Please review before analyzing.
          </p>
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
