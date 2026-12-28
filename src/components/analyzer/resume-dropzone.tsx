"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  Eye,
  EyeOff,
  FileCheck2,
  Image as ImageIcon,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CLIENT_ACCEPT_ATTR,
  extractClipboardImages,
  FORMAT_BADGE_LABELS,
  isImageFile,
  uploadAndParseDocument,
  type ParsedDocumentResponse,
} from "@/lib/client/parse-upload";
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
  const [isExtracting, setIsExtracting] = useState(false);
  const [parseMeta, setParseMeta] = useState<ParsedDocumentResponse | null>(null);
  const [showExtractedEditor, setShowExtractedEditor] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  // Clean up object URL on replace or unmount
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const processFile = async (candidate: File) => {
    onErrorChange(null);
    setParseMeta(null);
    setIsExtracting(true);

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }

    if (isImageFile(candidate)) {
      setImagePreviewUrl(URL.createObjectURL(candidate));
    }

    try {
      const parsed = await uploadAndParseDocument(candidate, "resume");
      onFileChange(candidate);
      onPastedTextChange(parsed.text);
      setParseMeta(parsed);
      setShowExtractedEditor(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not extract text from this file. Please try another format or paste text.";
      onErrorChange(msg);
      onFileChange(null);
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
        setImagePreviewUrl(null);
      }
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isExtracting) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) void processFile(dropped);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (disabled || isExtracting) return;
    const images = extractClipboardImages(e.clipboardData);
    if (images.length > 0 && images[0]) {
      e.preventDefault();
      onModeChange("upload");
      void processFile(images[0]);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (picked) void processFile(picked);
    e.target.value = "";
  };

  const clearUploaded = () => {
    onFileChange(null);
    setParseMeta(null);
    onPastedTextChange("");
    setShowExtractedEditor(false);
    onErrorChange(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
  };

  const wordCount = countWords(pastedText);
  const errorId = "resume-input-error";

  return (
    <div
      onPaste={handlePaste}
      className="glass-panel flex h-full flex-col rounded-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            1. Your Resume <span className="text-rose-500" aria-hidden="true">*</span>
          </h2>
          <p className="text-xs text-ink-muted">
            Upload doc/image, press Ctrl+V screenshot, or paste text
          </p>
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
                ? "bg-brand-soft text-brand ring-1 ring-brand-border"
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
                ? "bg-brand-soft text-brand ring-1 ring-brand-border"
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
              accept={CLIENT_ACCEPT_ATTR}
              onChange={handleFilePick}
              disabled={disabled || isExtracting}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : "resume-file-help"}
              className="visually-hidden"
            />

            {isExtracting ? (
              <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-brand-border bg-brand-soft/40 p-6 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-brand" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-ink">Extracting readable text…</p>
                  <p className="text-xs text-ink-secondary">
                    Running serverless in-memory parser with Gemini OCR fallback if needed
                  </p>
                </div>
              </div>
            ) : !file && !parseMeta ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!disabled) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex min-h-[240px] flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
                  isDragging
                    ? "border-brand bg-brand-soft"
                    : error
                      ? "border-rose-400/70 bg-rose-500/5"
                      : "border-hairline-strong bg-subtle/40 hover:border-brand/60 hover:bg-subtle/70"
                )}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-4 text-sm font-medium text-ink">
                  Drag &amp; drop a file, browse, or press <kbd className="rounded border border-hairline-strong bg-card px-1.5 py-0.5 font-mono text-[10px]">Ctrl+V</kbd>
                </p>
                <p id="resume-file-help" className="mt-1 text-xs text-ink-muted">
                  Documents &amp; screenshots up to 4 MB (large images auto-compress)
                </p>

                {/* Supported Format Badges */}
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
              <div className="flex flex-1 flex-col gap-3 rounded-xl border border-brand-border bg-brand-soft/45 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {imagePreviewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imagePreviewUrl}
                        alt="Uploaded resume preview"
                        className="h-12 w-12 shrink-0 rounded-lg border border-hairline object-cover"
                      />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-400 text-slate-950">
                        {file && isImageFile(file) ? (
                          <ImageIcon className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {file?.name ?? parseMeta?.fileName ?? "Extracted resume"}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-ink-secondary">
                        <span className="uppercase text-brand">
                          {parseMeta?.fileType ?? file?.name.split(".").pop()}
                        </span>
                        {file && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatBytes(file.size)}</span>
                          </>
                        )}
                        {parseMeta ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400">
                              {parseMeta.method} · {(parseMeta.elapsedMs / 1000).toFixed(2)}s
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{parseMeta.wordCount} words</span>
                          </>
                        ) : (
                          wordCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{wordCount} words extracted</span>
                            </>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={disabled}
                      onClick={() => inputRef.current?.click()}
                    >
                      Replace
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      onClick={clearUploaded}
                      className="text-rose-400 hover:bg-rose-500/10"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Preview / Edit Extracted Text Toggle */}
                <div className="flex items-center justify-between border-t border-hairline pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowExtractedEditor((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline cursor-pointer"
                  >
                    {showExtractedEditor ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide extracted text</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Preview / Edit Extracted Text</span>
                      </>
                    )}
                  </button>
                  {parseMeta?.truncated && (
                    <span className="font-mono text-[10px] text-amber-400">
                      Truncated to 25k chars
                    </span>
                  )}
                </div>

                {showExtractedEditor ? (
                  <textarea
                    value={pastedText}
                    onChange={(e) => onPastedTextChange(e.target.value)}
                    rows={8}
                    maxLength={INPUT_LIMITS.MAX_RESUME_CHARS}
                    aria-label="Preview and edit extracted resume text"
                    className="w-full resize-y rounded-xl border border-hairline-strong bg-card px-3 py-2.5 text-xs leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                ) : (
                  pastedText && (
                    <p className="line-clamp-4 rounded-lg border border-hairline bg-card/60 px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-secondary">
                      {pastedText.slice(0, 420)}
                    </p>
                  )
                )}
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
                className="text-xs font-medium text-brand hover:underline cursor-pointer disabled:opacity-50"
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
            <div
              id="resume-paste-meta"
              className="flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums"
            >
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
