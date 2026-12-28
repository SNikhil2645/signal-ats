# SignalATS — Explainable AI-Powered ATS Resume Analyzer

> **Core Principle:** Use LLMs for *language understanding and grounded coaching*, never for inventing match percentages. Every ATS score is computed deterministically in tested TypeScript.

SignalATS is a production-ready, full-stack Next.js application that parses PDF, DOCX, or pasted resumes in memory, extracts structured job requirements and resume evidence via a **provider-agnostic AI layer** (Ollama locally, Google Gemini in production), computes a **transparent weighted match score (0–100)**, and delivers **truthful, zero-fabrication improvement recommendations**.

---

## Features

- **Versatile Resume Input:** Upload `.pdf` / `.docx` files (drag-and-drop with magic-byte validation) or paste raw resume text directly.
- **Deterministic Weighted ATS Engine (`src/lib/scoring/`):**
  - **Skills Alignment (45%):** Required (75%) + Preferred (25%) with canonical alias matching (`React.js` → `react`, `Postgres` → `postgresql`, `k8s` → `kubernetes`, etc.) and transparent partial credit (`0.5`).
  - **Relevant Experience (25%):** Years alignment + responsibility keyword overlap (entry/intern roles are not unfairly penalized when projects are present).
  - **Keyword Coverage (20%):** High-signal JD keyword coverage across the full resume.
  - **Education & Qualifications (10%):** Degree level & field relevance with neutral fallback when unspecified.
- **Interactive Rubric Weight Tuner:** Drag sliders on both the landing preview and the results dashboard to test how re-weighting categories recalculates the exact deterministic score in real time.
- **Truthful, Grounded Feedback:**
  - Evidence-backed strengths anchored to real resume sections
  - Honest priority gaps (never telling candidates to claim unlearned skills)
  - Side-by-side bullet rewrite suggestions with one-click copy
  - Ordered truthful action plan
- **Multi-Scenario Sample Demo:** Explore **Full-Stack Engineer (84)**, **GenAI Intern (59)**, and **Mismatched Role (31)** reports in one click without uploading any file.
- **Export & Share:** Copy report as **Markdown**, download structured **JSON**, or **Print / Save as PDF** with print-optimized styles.
- **Provider-Agnostic AI:** Switch between **Ollama** (local/private) and **Google Gemini** (`@google/genai`, production cloud) solely via environment variables.
- **Modern Accessible UI/UX:** Responsive light/dark themes respecting system `color-scheme` with zero FOUC, WCAG AA contrast, keyboard navigation, and Recharts visualizations.

---

## Architecture

```text
Browser (Next.js App Router + React 19 + Tailwind CSS v4 + Recharts)
        │
        │  POST /api/analyze (multipart/form-data)
        ▼
Next.js Node.js Route Handler
  1. Rate limiter & input validation (Zod v4)
  2. File security guard (extension, MIME, 4 MB cap, magic bytes)
  3. In-memory document parser (pdfjs-dist legacy | mammoth)
  4. Prompt-injection sanitization & XML delimiters
  5. LLM Call #1 → Structured Extraction (JSON Schema enforced)
  6. Pure TypeScript Scoring Engine → Deterministic 0–100 score + evidence
  7. LLM Call #2 → Grounded, truthful feedback & rewrites
        │
        ├── AI_PROVIDER=ollama   → Local Ollama HTTP API (/api/chat)
        └── AI_PROVIDER=gemini   → Google Gemini API (@google/genai)
```

---

## Quick Start (Local with Ollama)

### 1. Prerequisites
- **Node.js 20+**
- **Ollama** installed and running locally (`ollama serve`)

### 2. Install & configure
```bash
npm install
cp .env.example .env.local
```

Ensure you have a local model pulled (for example):
```bash
ollama pull llama3.2:1b     # Fast, lightweight (good for smoke tests)
# or for higher extraction quality:
ollama pull llama3.1:8b
```

Update `OLLAMA_MODEL` in `.env.local` if you use a different model.

### 3. Run the dev server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Visit **`/analyze?demo=fullstack-strong`** to preview the dashboard immediately.

---

## Switching to Google Gemini (Production / Vercel)

No code changes are required. Set these environment variables in `.env.local` or your Vercel project settings:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_server_side_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Deploy to **Vercel**:
1. Push this repository to GitHub (`.env.local` is gitignored).
2. Import the repo into Vercel.
3. Configure the three environment variables above.
4. Deploy and check `GET /api/health` to confirm `provider: "gemini"`.

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `AI_PROVIDER` | `ollama` | `"ollama"` or `"gemini"` |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Local Ollama server URL |
| `OLLAMA_MODEL` | `llama3.2:1b` | Local Ollama model name |
| `GEMINI_API_KEY` | — | Server-only Google Gemini API key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model ID |
| `MAX_FILE_SIZE_BYTES` | `4194304` | Max upload size (4 MB) |
| `REQUEST_TIMEOUT_MS` | `60000` | Upstream LLM timeout (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `10` | Per-IP request limit per window |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window (ms) |

---

## Security & Privacy Highlights

- **Server-only secrets:** `src/lib/env.ts` imports `server-only`; keys are never prefixed with `NEXT_PUBLIC_`.
- **Untrusted file validation:** Verifies extension, MIME type, size limit, and binary magic bytes (`%PDF-`, `PK\x03\x04`).
- **Zero persistent storage:** Uploaded resumes are parsed in memory and discarded when the request completes.
- **Prompt-injection mitigation:** Strips control characters and quarantines user input inside XML delimiters while keeping scoring strictly deterministic in TypeScript.
- **XSS safety:** All extracted text and AI output are rendered as plain React text nodes (no `dangerouslySetInnerHTML`).
- **MVP Rate Limiter Note:** Uses a lightweight in-memory sliding window per IP; cold starts on serverless reset state. For high-traffic public deployments, upgrade `src/lib/security/rate-limit.ts` to Upstash Redis.

---

## Scripts & Quality Checks

```bash
npm run dev        # Start local dev server
npm run test       # Run Vitest unit tests (scoring, file validation, schemas)
npm run typecheck  # Strict TypeScript check
npm run lint       # ESLint check
npm run build      # Production build verification
```

---

## Known Limitations & Phase 2 Roadmap

- Scanned image-only PDFs return a friendly `422` error advising text-based PDF/DOCX upload or pasted text (OCR is intentionally out of scope for MVP).
- Optional Phase 2 upgrades: Supabase Auth & saved history, side-by-side resume comparison, distributed Upstash Redis rate limiting, and SSE progress streaming.
