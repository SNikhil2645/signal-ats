import { Check, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMatchBand, MATCH_BAND_META } from "@/lib/scoring/weights";
import type { AnalysisResult } from "@/lib/validation/schemas";

interface KeywordCoverageProps {
  keywords: AnalysisResult["keywords"];
}

export function KeywordCoverage({ keywords }: KeywordCoverageProps) {
  const band = MATCH_BAND_META[getMatchBand(keywords.coveragePercent)];

  return (
    <Card className="print-break-avoid flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Keyword Coverage</CardTitle>
            <CardDescription>
              High-signal domain terms, frameworks, and methodologies from the target JD.
            </CardDescription>
          </div>
          <span className="font-mono text-2xl font-semibold leading-none text-ink tabular-nums">
            {keywords.coveragePercent}
            <span className="text-sm font-normal text-ink-muted">%</span>
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.max(0, Math.min(100, keywords.coveragePercent))}%`,
              backgroundColor: band.barColor,
            }}
            role="progressbar"
            aria-valuenow={keywords.coveragePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Keyword coverage percentage"
          />
        </div>
      </CardHeader>

      <CardContent className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Present ({keywords.matched.length})
          </h4>
          {keywords.matched.length === 0 ? (
            <p className="text-xs italic text-ink-muted">No matching keywords found.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {keywords.matched.map((kw) => (
                <Badge key={`kw-m-${kw}`} tone="success">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>{kw}</span>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
            Missing ({keywords.missing.length})
          </h4>
          {keywords.missing.length === 0 ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              All high-signal keywords are already covered!
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {keywords.missing.map((kw) => (
                <Badge key={`kw-x-${kw}`} tone="danger">
                  <Minus className="h-3 w-3" aria-hidden="true" />
                  <span>{kw}</span>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
