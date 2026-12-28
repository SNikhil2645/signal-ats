import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalyzerWorkspace } from "@/components/analyzer/analyzer-workspace";

export const metadata: Metadata = {
  title: "Analyze Resume",
  description:
    "Upload your PDF or DOCX resume and compare it against a target job description with explainable deterministic scoring.",
};

function AnalyzerFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-subtle" />
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl border border-hairline bg-card" />
        <div className="h-80 animate-pulse rounded-2xl border border-hairline bg-card" />
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense fallback={<AnalyzerFallback />}>
      <AnalyzerWorkspace />
    </Suspense>
  );
}
