import { FileText, Scale, Sparkles } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Upload or paste safely",
    description:
      "Drop a PDF or DOCX (verified by binary magic bytes) or paste raw resume text alongside your target job description. Files stay strictly in memory.",
    icon: FileText,
  },
  {
    number: "02",
    title: "Deterministic weighted scoring",
    description:
      "The LLM extracts structured facts only. Pure TypeScript matches aliases, redistributes empty categories, and computes every percentage transparently.",
    icon: Scale,
  },
  {
    number: "03",
    title: "Truthful, grounded coaching",
    description:
      "Receive strengths backed by resume evidence, honest skill gaps framed as learning items, and bullet rewrites that never fabricate credentials.",
    icon: Sparkles,
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-xs font-medium uppercase tracking-wider text-teal-700 dark:text-teal-400">
          How It Works
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Built like an engineering pipeline, not a black-box prompt wrapper.
        </h2>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.number}
              className="group relative flex flex-col gap-4 rounded-2xl border border-hairline bg-card p-6 transition-colors hover:border-hairline-strong"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-teal-700 dark:text-teal-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-medium text-ink-muted">
                  {step.number}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-ink">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">{step.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
