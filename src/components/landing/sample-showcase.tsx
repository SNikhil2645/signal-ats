import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SAMPLE_SCENARIOS } from "@/lib/sample-data";
import { MATCH_BAND_META } from "@/lib/scoring/weights";

export function SampleShowcase() {
  return (
    <section className="border-y border-hairline bg-subtle/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Instant Demo
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Explore real report formats in one click.
            </h2>
          </div>
          <p className="text-sm text-ink-secondary">
            Zero file upload needed—switch between strong, moderate, and low match bands.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SAMPLE_SCENARIOS.map((scenario) => {
            const band = MATCH_BAND_META[scenario.result.matchBand];
            return (
              <Link
                key={scenario.id}
                href={`/analyze?demo=${scenario.id}`}
                className="group flex flex-col justify-between gap-5 rounded-2xl border border-hairline bg-card p-6 transition-all hover:border-teal-600/50 hover:shadow-sm dark:hover:border-teal-400/50"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${band.badgeBg}`}>
                      {scenario.bandLabel}
                    </span>
                    <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                      {scenario.score}
                      <span className="text-xs font-normal text-ink-muted">/100</span>
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                      {scenario.label}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-ink-muted">{scenario.role}</p>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">{scenario.summary}</p>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <span>Open interactive report</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
