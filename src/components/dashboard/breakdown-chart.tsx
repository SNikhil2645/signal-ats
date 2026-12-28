"use client";

import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMatchBand, MATCH_BAND_META } from "@/lib/scoring/weights";
import { cn } from "@/lib/utils";
import type { CategoryScore } from "@/types/analysis";

interface BreakdownChartProps {
  categories: CategoryScore[];
}

export function BreakdownChart({ categories }: BreakdownChartProps) {
  const [expandedId, setExpandedId] = useState<string | null>(categories[0]?.id ?? null);

  const chartData = categories.map((cat) => ({
    id: cat.id,
    name: cat.label.replace(" & Qualifications", ""),
    rawScore: cat.rawScore,
    weightPct: Math.round(cat.weight * 100),
    weightedScore: cat.weightedScore,
    color: MATCH_BAND_META[getMatchBand(cat.rawScore)].barColor,
  }));

  return (
    <Card className="print-break-avoid">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Weighted Score Breakdown</CardTitle>
            <CardDescription>
              Deterministic per-category raw scores and weighted contributions to your total match.
            </CardDescription>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-hairline bg-subtle px-2 py-1 font-mono text-[11px] text-ink-muted">
            <Info className="h-3 w-3" aria-hidden="true" />
            Pure TypeScript formula
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="var(--border-hairline)"
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                axisLine={{ stroke: "var(--border-hairline)" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={136}
                tick={{ fill: "var(--ink-secondary)", fontSize: 12, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--surface-subtle)", opacity: 0.6 }}
                contentStyle={{
                  backgroundColor: "var(--surface-card)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "0.75rem",
                  color: "var(--ink-primary)",
                  fontSize: "12px",
                  boxShadow: "0 8px 24px -8px rgba(0,0,0,0.18)",
                }}
                formatter={(value, _name, item) => {
                  const pct = (item?.payload as { weightPct?: number })?.weightPct ?? 0;
                  const weighted = (item?.payload as { weightedScore?: number })?.weightedScore ?? 0;
                  return [`${String(value)}/100 (weight ${pct}% → +${weighted.toFixed(1)} pts)`, "Score"];
                }}
              />
              <Bar dataKey="rawScore" radius={[0, 6, 6, 0]} barSize={24}>
                {chartData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Expandable formula rationale accordion */}
        <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline">
          {categories.map((cat) => {
            const isOpen = expandedId === cat.id;
            const weightPct = Math.round(cat.weight * 100);
            return (
              <div key={cat.id} className="bg-card">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : cat.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-subtle/60 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-sm font-medium text-ink">{cat.label}</span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {weightPct}% weight
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      <strong className="text-ink">{cat.rawScore}</strong>/100{" "}
                      <span className="text-teal-700 dark:text-teal-400">
                        (+{cat.weightedScore.toFixed(1)})
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-ink-muted transition-transform duration-150",
                        isOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-hairline bg-subtle/40 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                    {cat.rationale}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
