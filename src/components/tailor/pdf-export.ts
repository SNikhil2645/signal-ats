"use client";

import type { TailoredResume } from "@/lib/validation/schemas";

function sanitizeSegment(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 36);
}

export function buildPdfFileName(
  candidateName: string | null | undefined,
  targetRole: string | null | undefined
): string {
  const namePart = candidateName ? sanitizeSegment(candidateName) : "";
  const rolePart = targetRole ? sanitizeSegment(targetRole) : "";
  if (namePart && rolePart) {
    return `${namePart}_${rolePart}_Resume.pdf`;
  }
  if (namePart) {
    return `${namePart}_Tailored_Resume.pdf`;
  }
  if (rolePart) {
    return `SignalATS_${rolePart}_Resume.pdf`;
  }
  return "SignalATS_Tailored_Resume.pdf";
}

/**
 * Generates and downloads a real, selectable, ATS-compliant vector PDF purely
 * on the client side using @react-pdf/renderer (dynamic import keeps SSR clean).
 */
export async function downloadTailoredResumePdf({
  resume,
  targetRole,
  singlePage = true,
}: {
  resume: TailoredResume;
  targetRole?: string | null;
  singlePage?: boolean;
}): Promise<string> {
  const [{ pdf }, { AtsPdfDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./ats-pdf-document"),
  ]);

  const doc = AtsPdfDocument({ resume, singlePage });
  const blob = await pdf(doc).toBlob();
  const fileName = buildPdfFileName(resume.candidateName, targetRole);

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return fileName;
}
