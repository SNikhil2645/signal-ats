import { Award, Briefcase, GraduationCap, UserCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisResult } from "@/lib/validation/schemas";

interface AlignmentSummaryProps {
  candidate: AnalysisResult["candidate"];
  jobSummary: AnalysisResult["jobSummary"];
}

export function AlignmentSummary({ candidate, jobSummary }: AlignmentSummaryProps) {
  return (
    <Card className="print-break-avoid">
      <CardHeader>
        <CardTitle>Profile & Requirement Alignment</CardTitle>
        <CardDescription>
          Structured comparison of extracted resume credentials against role expectations.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-hairline bg-subtle/40 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            <UserCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Candidate Snapshot</span>
          </div>
          <p className="text-sm leading-relaxed text-ink">{candidate.summary}</p>
          <dl className="grid gap-3 pt-1 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Est. Experience</dt>
              <dd className="mt-0.5 font-mono font-medium text-ink">
                {candidate.experienceYearsEstimate !== null
                  ? `${candidate.experienceYearsEstimate} yrs`
                  : "Not specified"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Projects Extracted</dt>
              <dd className="mt-0.5 font-mono font-medium text-ink">{candidate.projectCount}</dd>
            </div>
          </dl>
          <div className="flex items-start gap-2 text-xs text-ink-secondary">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>{candidate.educationSummary}</span>
          </div>
          {candidate.relevantHighlights.length > 0 && (
            <ul className="space-y-1 border-t border-hairline pt-3 text-xs text-ink-secondary">
              {candidate.relevantHighlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
          {candidate.certifications.length > 0 && (
            <div className="flex items-start gap-2 border-t border-hairline pt-3 text-xs text-ink-secondary">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>{candidate.certifications.join(", ")}</span>
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-hairline bg-subtle/40 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            <Briefcase className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Target Role Expectations</span>
          </div>
          <p className="font-display text-base font-semibold text-ink">{jobSummary.roleTitle}</p>
          <dl className="grid gap-3 pt-1 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Seniority</dt>
              <dd className="mt-0.5 font-medium capitalize text-ink">
                {jobSummary.seniorityLevel}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Minimum Years</dt>
              <dd className="mt-0.5 font-mono font-medium text-ink">
                {jobSummary.minYearsExperience !== null
                  ? `${jobSummary.minYearsExperience}+ yrs`
                  : "Flexible / Unspecified"}
              </dd>
            </div>
          </dl>
          <div className="flex items-start gap-2 text-xs text-ink-secondary">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>{jobSummary.educationRequirement ?? "No strict degree requirement stated"}</span>
          </div>
          {jobSummary.keyResponsibilities.length > 0 && (
            <ul className="space-y-1 border-t border-hairline pt-3 text-xs text-ink-secondary">
              {jobSummary.keyResponsibilities.slice(0, 5).map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-muted" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
