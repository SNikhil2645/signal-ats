"use client";

import { cn } from "@/lib/utils";
import type { TailoredResume } from "@/lib/validation/schemas";

interface ResumeSheetPreviewProps {
  resume: TailoredResume;
  compact?: boolean;
  mini?: boolean;
  className?: string;
}

/**
 * Clean single-column white ATS resume sheet matching AtsPdfDocument output.
 * Powers both the miniature thumbnail on Overview and the live sheet in /tailor.
 */
export function ResumeSheetPreview({
  resume,
  compact = true,
  mini = false,
  className,
}: ResumeSheetPreviewProps) {
  const contactItems = [
    resume.location,
    resume.email,
    resume.phone,
    ...(resume.links ?? []).slice(0, mini ? 1 : 3),
  ].filter(Boolean);

  if (mini) {
    return (
      <div
        aria-label="Miniature ATS resume preview"
        className={cn(
          "aspect-[8.5/11] w-full overflow-hidden rounded-lg border border-black/10 bg-white p-3 text-slate-900 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.55)] select-none",
          className
        )}
      >
        <div className="border-b border-slate-300 pb-1.5">
          <p className="truncate font-sans text-[8.5px] font-bold tracking-tight text-slate-900">
            {resume.candidateName || "Candidate Name"}
          </p>
          <p className="truncate text-[5px] text-slate-500">
            {contactItems.join(" · ") || "contact@example.com"}
          </p>
        </div>

        <div className="mt-1.5 space-y-1.5">
          <div>
            <p className="border-b border-slate-200 text-[5px] font-bold tracking-wider text-slate-800 uppercase">
              Summary
            </p>
            <p className="mt-0.5 line-clamp-3 text-[4.8px] leading-[1.35] text-slate-600">
              {resume.summary}
            </p>
          </div>

          <div>
            <p className="border-b border-slate-200 text-[5px] font-bold tracking-wider text-slate-800 uppercase">
              Skills
            </p>
            <p className="mt-0.5 line-clamp-2 text-[4.6px] leading-[1.3] text-slate-600">
              {resume.technicalSkills.slice(0, 14).join(", ")}
            </p>
          </div>

          {resume.experience.length > 0 && (
            <div>
              <p className="border-b border-slate-200 text-[5px] font-bold tracking-wider text-slate-800 uppercase">
                Experience
              </p>
              <div className="mt-0.5">
                <p className="truncate text-[5px] font-semibold text-slate-900">
                  {resume.experience[0]?.role} · {resume.experience[0]?.company}
                </p>
                <ul className="mt-0.5 space-y-0.5 text-[4.5px] leading-[1.28] text-slate-600">
                  {resume.experience[0]?.highlights.slice(0, 3).map((b, i) => (
                    <li key={i} className="line-clamp-2">
                      • {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {resume.projects.length > 0 && (
            <div>
              <p className="border-b border-slate-200 text-[5px] font-bold tracking-wider text-slate-800 uppercase">
                Projects
              </p>
              <p className="mt-0.5 truncate text-[4.8px] font-semibold text-slate-800">
                {resume.projects[0]?.name}
              </p>
              <p className="line-clamp-2 text-[4.4px] leading-[1.25] text-slate-600">
                {resume.projects[0]?.summary}
              </p>
            </div>
          )}

          {resume.education.length > 0 && (
            <div>
              <p className="border-b border-slate-200 text-[5px] font-bold tracking-wider text-slate-800 uppercase">
                Education
              </p>
              <p className="mt-0.5 truncate text-[4.8px] text-slate-700">
                {resume.education[0]?.degree}
                {resume.education[0]?.field ? ` in ${resume.education[0].field}` : ""}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <article
      aria-label="Live ATS resume preview"
      className={cn(
        "mx-auto w-full max-w-[720px] rounded-xl border border-slate-200 bg-white text-slate-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] print:max-w-none print:rounded-none print:border-0 print:shadow-none",
        compact ? "p-7 text-[11px] leading-[1.38]" : "p-10 text-[12.5px] leading-[1.48]",
        className
      )}
    >
      {/* Header */}
      <header className={cn("border-b border-slate-300", compact ? "pb-3 mb-3.5" : "pb-4 mb-5")}>
        <h1 className={cn("font-bold tracking-tight text-slate-950", compact ? "text-xl" : "text-2xl")}>
          {resume.candidateName || "Candidate Name"}
        </h1>
        {contactItems.length > 0 && (
          <p className={cn("mt-1 text-slate-600", compact ? "text-[10.5px]" : "text-xs")}>
            {contactItems.join("  |  ")}
          </p>
        )}
      </header>

      {/* Summary */}
      {resume.summary && (
        <section className={compact ? "mb-3.5" : "mb-5"}>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Summary
          </h2>
          <p className="text-slate-800">{resume.summary}</p>
        </section>
      )}

      {/* Skills */}
      {(resume.technicalSkills.length > 0 || (resume.softSkills?.length ?? 0) > 0) && (
        <section className={compact ? "mb-3.5" : "mb-5"}>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Skills
          </h2>
          {resume.technicalSkills.length > 0 && (
            <p className="text-slate-800">
              <strong className="font-semibold text-slate-950">Technical: </strong>
              {resume.technicalSkills.join(", ")}
            </p>
          )}
          {(resume.softSkills?.length ?? 0) > 0 && (
            <p className="mt-1 text-slate-800">
              <strong className="font-semibold text-slate-950">Core Strengths: </strong>
              {resume.softSkills.join(", ")}
            </p>
          )}
        </section>
      )}

      {/* Experience */}
      {resume.experience.length > 0 && (
        <section className={compact ? "mb-3.5" : "mb-5"}>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Experience
          </h2>
          <div className={compact ? "space-y-2.5" : "space-y-3.5"}>
            {resume.experience.map((exp, idx) => (
              <div key={`${exp.company}-${idx}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-bold text-slate-950">{exp.role}</h3>
                  <span className="text-[10px] text-slate-600 shrink-0">
                    {exp.duration || (exp.durationMonths ? `${exp.durationMonths} months` : "")}
                  </span>
                </div>
                <p className="text-[10.5px] italic text-slate-700">{exp.company}</p>
                <ul className={cn("mt-1 list-disc pl-4 text-slate-800", compact ? "space-y-0.5" : "space-y-1")}>
                  {exp.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {resume.projects.length > 0 && (
        <section className={compact ? "mb-3.5" : "mb-5"}>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Projects
          </h2>
          <div className={compact ? "space-y-2" : "space-y-3"}>
            {resume.projects.map((proj, idx) => (
              <div key={`${proj.name}-${idx}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-bold text-slate-950">{proj.name}</h3>
                  {proj.technologies.length > 0 && (
                    <span className="text-[10px] text-slate-600">
                      {proj.technologies.join(", ")}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-slate-800">{proj.summary}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Education */}
      {resume.education.length > 0 && (
        <section className={compact ? "mb-3" : "mb-4"}>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Education
          </h2>
          <div className="space-y-1.5">
            {resume.education.map((edu, idx) => (
              <div key={`${edu.degree}-${idx}`} className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-950">
                    {edu.degree}
                    {edu.field ? ` in ${edu.field}` : ""}
                  </span>
                  {edu.institution && (
                    <span className="text-slate-700"> — {edu.institution}</span>
                  )}
                </div>
                {edu.year && <span className="text-[10px] text-slate-600 shrink-0">{edu.year}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certifications */}
      {(resume.certifications?.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 text-[10.5px] font-bold tracking-[0.09em] text-slate-900 uppercase">
            Certifications
          </h2>
          <p className="text-slate-800">{resume.certifications.join("  •  ")}</p>
        </section>
      )}
    </article>
  );
}
