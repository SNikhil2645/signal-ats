import Link from "next/link";
import { ArrowRight, Cpu, FileLock2, Layers, ShieldAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

const PILLARS = [
  {
    icon: Layers,
    title: "Provider-agnostic AI",
    description:
      "Swap between local Ollama models and Google Gemini purely via environment variables—zero business-logic changes.",
  },
  {
    icon: FileLock2,
    title: "Hardened document parsing",
    description:
      "Magic-byte verification (%PDF-, PK zip), size caps, in-memory extraction, and scanned-PDF detection prevent bad inputs.",
  },
  {
    icon: ShieldAlert,
    title: "Prompt-injection defense",
    description:
      "Resume and JD text are sanitized, stripped of control characters, and quarantined inside XML untrusted-data delimiters.",
  },
  {
    icon: Cpu,
    title: "Zod schema contracts",
    description:
      "One Zod v4 source of truth generates JSON Schemas for LLM enforcement and validates every API payload before rendering.",
  },
];

export function ArchitectureGrid() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div className="space-y-4">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Security & Reliability
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Production-ready foundations under the hood.
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            All API keys stay strictly on the server, resumes are never written to disk, and
            every LLM response passes schema verification with a single bounded repair retry.
          </p>
          <div className="pt-2">
            <Link href="/analyze" className={buttonClasses({ variant: "primary", size: "md" })}>
              <span>Launch Analyzer</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-5"
              >
                <Icon className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-ink">{item.title}</h3>
                <p className="text-xs leading-relaxed text-ink-secondary">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
