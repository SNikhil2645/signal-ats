"use client";

import { useMemo, useState } from "react";
import { Check, CircleDashed, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/lib/validation/schemas";

type SkillFilter = "all" | "matched" | "partial" | "missingRequired" | "missingPreferred" | "soft";

interface SkillsMatrixProps {
  skills: AnalysisResult["skills"];
}

export function SkillsMatrix({ skills }: SkillsMatrixProps) {
  const [filter, setFilter] = useState<SkillFilter>("all");
  const [query, setQuery] = useState("");

  const filterTabs: { id: SkillFilter; label: string; count: number }[] = [
    {
      id: "all",
      label: "All",
      count:
        skills.matched.length +
        skills.partial.length +
        skills.missingRequired.length +
        skills.missingPreferred.length +
        skills.softMatched.length +
        skills.softMissing.length,
    },
    { id: "matched", label: "Matched", count: skills.matched.length },
    { id: "partial", label: "Partial", count: skills.partial.length },
    { id: "missingRequired", label: "Missing (Req)", count: skills.missingRequired.length },
    { id: "missingPreferred", label: "Missing (Pref)", count: skills.missingPreferred.length },
    {
      id: "soft",
      label: "Soft Skills",
      count: skills.softMatched.length + skills.softMissing.length,
    },
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const matchQuery = (item: string) =>
    !normalizedQuery || item.toLowerCase().includes(normalizedQuery);

  const visibleGroups = useMemo(() => {
    const groups: {
      key: string;
      title: string;
      subtitle: string;
      tone: "success" | "warning" | "danger" | "neutral" | "teal";
      icon: "check" | "partial" | "miss";
      items: string[];
    }[] = [];

    if (filter === "all" || filter === "matched") {
      const items = skills.matched.filter(matchQuery);
      if (items.length > 0 || filter === "matched") {
        groups.push({
          key: "matched",
          title: "Matched Technical Skills",
          subtitle: "Full 1.0 credit (exact or canonical alias match)",
          tone: "success",
          icon: "check",
          items,
        });
      }
    }

    if (filter === "all" || filter === "partial") {
      const items = skills.partial.filter(matchQuery);
      if (items.length > 0 || filter === "partial") {
        groups.push({
          key: "partial",
          title: "Partial / Adjacent Matches",
          subtitle: "0.5 credit (related tool or overlapping concept found)",
          tone: "warning",
          icon: "partial",
          items,
        });
      }
    }

    if (filter === "all" || filter === "missingRequired") {
      const items = skills.missingRequired.filter(matchQuery);
      if (items.length > 0 || filter === "missingRequired") {
        groups.push({
          key: "missingRequired",
          title: "Missing Required Skills",
          subtitle: "Listed as must-haves in the job description",
          tone: "danger",
          icon: "miss",
          items,
        });
      }
    }

    if (filter === "all" || filter === "missingPreferred") {
      const items = skills.missingPreferred.filter(matchQuery);
      if (items.length > 0 || filter === "missingPreferred") {
        groups.push({
          key: "missingPreferred",
          title: "Missing Preferred Skills",
          subtitle: "Nice-to-have / bonus tools",
          tone: "neutral",
          icon: "miss",
          items,
        });
      }
    }

    if (filter === "all" || filter === "soft") {
      const matched = skills.softMatched.filter(matchQuery);
      const missing = skills.softMissing.filter(matchQuery);
      if (matched.length > 0 || filter === "soft") {
        groups.push({
          key: "softMatched",
          title: "Soft Skills Matched",
          subtitle: "Explicitly listed or demonstrated",
          tone: "teal",
          icon: "check",
          items: matched,
        });
      }
      if (missing.length > 0) {
        groups.push({
          key: "softMissing",
          title: "Soft Skills Not Detected",
          subtitle: "Not clearly highlighted in the resume",
          tone: "neutral",
          icon: "partial",
          items: missing,
        });
      }
    }

    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, normalizedQuery, skills]);

  return (
    <Card className="print-break-avoid">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Skills Alignment Matrix</CardTitle>
            <CardDescription>
              Filter and search required, preferred, partial, and soft skills extracted from the job description.
            </CardDescription>
          </div>
          <search className="no-print relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter skills…"
              aria-label="Filter skills"
              className="h-8 w-full rounded-lg border border-hairline-strong bg-subtle/40 pr-3 pl-8 text-xs text-ink placeholder:text-ink-muted focus:bg-card focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </search>
        </div>

        <div className="no-print mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Skill category filter">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                filter === tab.id
                  ? "border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950"
                  : "border-hairline bg-subtle/60 text-ink-secondary hover:border-hairline-strong hover:text-ink"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "font-mono text-[10px] tabular-nums",
                  filter === tab.id ? "opacity-90" : "text-ink-muted"
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {visibleGroups.length === 0 ? (
          <p className="py-4 text-center text-xs text-ink-muted">
            No skills match your current filter.
          </p>
        ) : (
          visibleGroups.map((group) => (
            <div key={group.key} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  {group.title}
                </h4>
                <span className="text-[11px] text-ink-muted">{group.subtitle}</span>
              </div>
              {group.items.length === 0 ? (
                <p className="text-xs italic text-ink-muted">None detected in this category.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {group.items.map((skill) => (
                    <Badge key={`${group.key}-${skill}`} tone={group.tone} className="px-2.5 py-1 text-xs">
                      {group.icon === "check" && <Check className="h-3 w-3" aria-hidden="true" />}
                      {group.icon === "partial" && (
                        <CircleDashed className="h-3 w-3" aria-hidden="true" />
                      )}
                      {group.icon === "miss" && <X className="h-3 w-3" aria-hidden="true" />}
                      <span>{skill}</span>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
