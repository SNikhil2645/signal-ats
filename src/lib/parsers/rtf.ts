/**
 * Lightweight pure-JS RTF-to-plain-text stripper running strictly in memory.
 * Handles groups, ignorable destinations (fonttbl/colortbl/stylesheet),
 * hex escapes (\'xx), unicode escapes (\uN?), and paragraph breaks.
 */
export function extractTextFromRtf(buffer: Uint8Array): string {
  const input = new TextDecoder("latin1").decode(buffer);
  const IGNORABLE_DESTINATIONS = new Set([
    "fonttbl",
    "colortbl",
    "stylesheet",
    "info",
    "pict",
    "object",
    "header",
    "footer",
    "xmlnstbl",
    "themedata",
    "datastore",
    "latentstyles",
  ]);

  let i = 0;
  let depth = 0;
  const skipStack: boolean[] = [false];
  const output: string[] = [];

  const isSkipping = () => skipStack[skipStack.length - 1] === true;

  while (i < input.length) {
    const ch = input[i];

    if (ch === "{") {
      depth++;
      skipStack.push(isSkipping());
      i++;
      continue;
    }

    if (ch === "}") {
      if (depth > 0) depth--;
      if (skipStack.length > 1) skipStack.pop();
      i++;
      continue;
    }

    if (ch === "\\") {
      i++;
      if (i >= input.length) break;
      const next = input[i]!;

      if (next === "\\" || next === "{" || next === "}") {
        if (!isSkipping()) output.push(next);
        i++;
        continue;
      }

      if (next === "*") {
        skipStack[skipStack.length - 1] = true;
        i++;
        continue;
      }

      if (next === "'") {
        const hex = input.slice(i + 1, i + 3);
        if (/^[0-9a-f]{2}$/i.test(hex)) {
          if (!isSkipping()) {
            const byte = parseInt(hex, 16);
            output.push(byte === 0x95 ? "•" : byte === 0x96 || byte === 0x97 ? "-" : String.fromCharCode(byte));
          }
          i += 3;
          continue;
        }
      }

      if (next === "~") {
        if (!isSkipping()) output.push(" ");
        i++;
        continue;
      }

      if (next === "\n" || next === "\r") {
        if (!isSkipping()) output.push("\n");
        i++;
        continue;
      }

      // Read control word + optional signed numeric param
      let word = "";
      while (i < input.length && /[a-z]/i.test(input[i]!)) {
        word += input[i]!;
        i++;
      }

      let numStr = "";
      if (i < input.length && (input[i] === "-" || /[0-9]/.test(input[i]!))) {
        numStr += input[i]!;
        i++;
        while (i < input.length && /[0-9]/.test(input[i]!)) {
          numStr += input[i]!;
          i++;
        }
      }

      if (i < input.length && input[i] === " ") i++;

      if (IGNORABLE_DESTINATIONS.has(word)) {
        skipStack[skipStack.length - 1] = true;
        continue;
      }

      if (isSkipping()) continue;

      if (word === "par" || word === "line") {
        output.push("\n");
      } else if (word === "tab") {
        output.push("\t");
      } else if (word === "u" && numStr) {
        let code = parseInt(numStr, 10);
        if (code < 0) code += 65536;
        output.push(String.fromCharCode(code));
        // Skip single fallback character
        if (i < input.length && input[i] !== "\\" && input[i] !== "{" && input[i] !== "}") {
          i++;
        }
      } else if (word === "bullet") {
        output.push("•");
      } else if (word === "endash" || word === "emdash") {
        output.push("-");
      }

      continue;
    }

    if (ch !== "\r" && ch !== "\n" && !isSkipping()) {
      output.push(ch!);
    }
    i++;
  }

  return output
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
