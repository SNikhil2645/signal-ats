import type { SupportedFileKind } from "@/lib/security/file-validation";
import { extractTextFromDocx } from "./docx";
import { extractTextFromPdf } from "./pdf";
import { cleanAndValidateResumeText, type CleanedResumeText } from "./text-clean";

export async function parseResumeFile(
  buffer: Uint8Array,
  kind: SupportedFileKind
): Promise<CleanedResumeText> {
  const raw =
    kind === "pdf" ? await extractTextFromPdf(buffer) : await extractTextFromDocx(buffer);
  return cleanAndValidateResumeText(raw, kind);
}
