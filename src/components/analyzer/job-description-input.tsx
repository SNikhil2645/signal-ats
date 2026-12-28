"use client";

import { AlertCircle, CheckCircle2, ClipboardList, Trash2 } from "lucide-react";
import { SAMPLE_JOB_DESCRIPTION } from "@/lib/sample-data";
import { cn, countWords } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

interface JobDescriptionInputProps {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  onErrorChange: (error: string | null) => void;
  disabled?: boolean;
}

export function JobDescriptionInput({
  value,
  onChange,
  error,
  onErrorChange,
  disabled = false,
}: JobDescriptionInputProps) {
  const charCount = value.trim().length;
  const wordCount = countWords(value);
  const meetsMin = charCount >= INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS;
  const errorId = "jd-input-error";

  const handleBlur = () => {
    if (charCount > 0 && !meetsMin) {
      onErrorChange(
        `Please paste at least ${INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS} characters so requirements can be extracted accurately.`
      );
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-hairline bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
        <div>
          <label htmlFor="job-description-input" className="block font-display text-sm font-semibold text-ink">
            2. Target Job Description <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <p className="text-xs text-ink-muted">Paste role title, skills, and responsibilities</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange(SAMPLE_JOB_DESCRIPTION);
              onErrorChange(null);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-subtle px-2.5 py-1 text-xs font-medium text-teal-700 transition-colors hover:bg-brand-soft dark:text-teal-400 cursor-pointer disabled:opacity-50"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Load sample JD
          </button>
          {value.length > 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onChange("");
                onErrorChange(null);
              }}
              aria-label="Clear job description"
              className="inline-flex items-center justify-center rounded-md p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <textarea
          id="job-description-input"
          name="jobDescription"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) onErrorChange(null);
          }}
          onBlur={handleBlur}
          disabled={disabled}
          rows={11}
          maxLength={INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : "jd-input-meta"}
          placeholder="Paste the full job description here—required skills, preferred qualifications, responsibilities, and education requirements..."
          className={cn(
            "min-h-[240px] w-full flex-1 resize-y rounded-xl border bg-subtle/40 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:bg-card focus:outline-none focus:ring-2 focus:ring-brand/40",
            error ? "border-rose-400" : "border-hairline-strong"
          )}
        />

        <div
          id="jd-input-meta"
          className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
        >
          <span
            className={cn(
              "inline-flex items-center gap-1 font-sans text-xs",
              meetsMin ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-ink-muted"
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
