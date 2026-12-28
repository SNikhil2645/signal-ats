import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "success" | "teal" | "warning" | "danger" | "outline";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-ink-secondary border-hairline",
  success:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25",
  teal:
    "bg-teal-500/10 text-teal-800 border-teal-500/25 dark:bg-teal-400/10 dark:text-teal-300 dark:border-teal-400/25",
  warning:
    "bg-amber-500/10 text-amber-800 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25",
  danger:
    "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/25",
  outline: "bg-transparent text-ink-secondary border-hairline-strong",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 transition-colors",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
