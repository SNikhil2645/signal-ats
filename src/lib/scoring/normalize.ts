import { RELATED_SKILL_GROUPS, SKILL_ALIASES } from "./aliases";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "will", "have", "has", "had", "our", "your", "their", "using", "use", "used",
  "into", "across", "within", "ability", "strong", "experience", "knowledge",
  "skills", "years", "year", "work", "working", "team", "teams", "role",
  "build", "building", "design", "develop", "developing", "good", "great",
  "plus", "preferred", "required", "must", "etc", "including",
]);

/**
 * Normalizes a skill or keyword into a compact punctuation-tolerant token.
 */
export function normalizeToken(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/['"`’]/g, "")
    .replace(/[()[\]{},;:!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  const directAlias = SKILL_ALIASES[cleaned];
  if (directAlias) return directAlias;

  // Handle common suffixes like "react.js" vs "reactjs" or "ci/cd"
  const compact = cleaned.replace(/[.\-\/\s_]+/g, "");
  const compactAlias = SKILL_ALIASES[compact];
  if (compactAlias) return compactAlias;

  return compact;
}

export function normalizePhraseWords(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export function deduplicateDisplayItems(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = normalizeToken(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }

  return out;
}

export type MatchKind = "exact" | "partial" | "missing";

export function matchItemAgainstPool(
  targetItem: string,
  candidateTokenSet: Set<string>,
  candidateNormalizedText: string,
  candidateRawLower: string
): MatchKind {
  const targetToken = normalizeToken(targetItem);
  if (!targetToken) return "missing";

  // 1. Exact canonical / alias match in structured skill pool
  if (candidateTokenSet.has(targetToken)) {
    return "exact";
  }

  // 2. Direct phrase match in raw lowercased resume text (word-boundary safe for short tokens)
  const targetLower = targetItem.toLowerCase().trim();
  if (targetLower.length >= 4 && candidateRawLower.includes(targetLower)) {
    return "exact";
  }
  if (targetLower.length >= 2 && targetLower.length < 4) {
    const escaped = targetLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const boundaryRegex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
    if (boundaryRegex.test(candidateRawLower)) {
      return "exact";
    }
  }

  // 3. Multi-word token overlap check (exact if all key tokens exist, partial if >= 50%)
  const targetWords = normalizePhraseWords(targetItem);
  if (targetWords.length >= 2) {
    let matchedCount = 0;
    for (const word of targetWords) {
      const wordNorm = normalizeToken(word);
      if (
        (wordNorm && candidateTokenSet.has(wordNorm)) ||
        (word.length >= 3 && candidateRawLower.includes(word)) ||
        (wordNorm.length >= 3 && candidateNormalizedText.includes(wordNorm))
      ) {
        matchedCount++;
      }
    }
    if (matchedCount === targetWords.length) return "exact";
    if (matchedCount >= Math.ceil(targetWords.length * 0.5)) return "partial";
  }

  // 4. Special handling for broad cloud/deployment phrases
  if (
    targetLower.includes("cloud") &&
    ["aws", "gcp", "azure", "vercel", "netlify"].some((p) => candidateTokenSet.has(p))
  ) {
    return "partial";
  }

  // 5. Related concept cluster check (transparent partial credit = 0.5)
  for (const group of RELATED_SKILL_GROUPS) {
    if (group.includes(targetToken)) {
      const hasRelated = group.some((member) => member !== targetToken && candidateTokenSet.has(member));
      if (hasRelated) return "partial";
    }
  }

  // 6. Reverse alias check inside candidate token set (e.g., target "node.js api" vs "nodejs")
  if (targetToken.length >= 4) {
    for (const token of candidateTokenSet) {
      if (token.length >= 4 && (targetToken.includes(token) || token.includes(targetToken))) {
        return "partial";
      }
    }
  }

  return "missing";
}

export function computeWordOverlapRatio(targetPhrases: string[], candidateCorpus: string): number {
  const targetWords = new Set<string>();
  for (const phrase of targetPhrases) {
    for (const w of normalizePhraseWords(phrase)) {
      targetWords.add(normalizeToken(w) || w);
    }
  }

  if (targetWords.size === 0) return 1;

  const corpusWords = new Set<string>();
  for (const w of normalizePhraseWords(candidateCorpus)) {
    corpusWords.add(normalizeToken(w) || w);
  }

  const corpusLower = candidateCorpus.toLowerCase();
  let hits = 0;
  for (const tw of targetWords) {
    if (corpusWords.has(tw) || (tw.length >= 4 && corpusLower.includes(tw))) {
      hits++;
    }
  }

  return Math.min(1, hits / targetWords.size);
}
