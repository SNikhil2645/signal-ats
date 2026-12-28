/**
 * Sanitizes untrusted user text (resume or job description) before passing it
 * into an LLM prompt. Removes hidden/control characters and neutralizes
 * closing delimiter tags so embedded prompt injections stay trapped as data.
 */
export function stripControlChars(input: string): string {
  // Preserve \t (0x09), \n (0x0A), and \r (0x0D); strip other C0/C1 controls & zero-width chars
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export function sanitizeForPrompt(raw: string, maxChars: number): string {
  const cleaned = stripControlChars(raw)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]{3,}/g, "  ")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();

  if (cleaned.length <= maxChars) return cleaned;
  return cleaned.slice(0, maxChars).trimEnd() + "\n[truncated for length]";
}

export function wrapUntrustedBlock(tagName: string, content: string): string {
  const safeTag = tagName.replace(/[^a-z0-9_]/gi, "");
  // Prevent untrusted content from closing the XML delimiter block early
  const escaped = content.replace(
    new RegExp(`<\\s*\\/?\\s*${safeTag}\\s*>`, "gi"),
    (match) => `[escaped:${match.replace(/[<>]/g, "")}]`
  );
  return `<${safeTag}>\n${escaped}\n</${safeTag}>`;
}
