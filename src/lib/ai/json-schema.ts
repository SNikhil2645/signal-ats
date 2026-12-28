import { z } from "zod";

/**
 * Generates a clean JSON Schema from a Zod v4 schema so runtime validation
 * and provider-native structured output schemas never drift apart.
 */
export function buildJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  // Remove top-level $schema to avoid strict schema parser rejections on some providers
  const copy = { ...raw };
  delete copy.$schema;
  return copy;
}

/**
 * Extracts a JSON object from an LLM response string, tolerating markdown fences.
 */
export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}
