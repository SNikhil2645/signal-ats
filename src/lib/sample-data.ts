import type { AnalysisResult } from "@/lib/validation/schemas";

export interface SampleScenario {
  id: string;
  label: string;
  role: string;
  score: number;
  bandLabel: string;
  summary: string;
  result: AnalysisResult;
}

export const SAMPLE_JOB_DESCRIPTION = `Full-Stack Software Engineer (Next.js & AI)

About the Role:
We are looking for a Full-Stack Software Engineer to build fast, reliable, customer-facing web applications and AI-powered developer tools. You will own features end-to-end across our React/Next.js frontend, Node.js API layer, and PostgreSQL database.

Required Skills:
- TypeScript, JavaScript (ES6+), React, and Next.js (App Router)
- Node.js and RESTful API design
- PostgreSQL or relational SQL database modeling
- Tailwind CSS and accessible, responsive UI development
- Git, automated unit testing (Vitest or Jest), and CI/CD workflows

Preferred Skills:
- Experience integrating LLM APIs (Gemini, OpenAI, or Ollama) with structured JSON outputs
- Docker containerization and cloud deployment (Vercel or AWS)
- Zod schema validation and Redis caching

Responsibilities:
- Design and ship full-stack TypeScript features with clean API contracts
- Build accessible, responsive SaaS dashboards and interactive data visualizations
- Write reliable automated tests and maintain CI pipelines
- Collaborate closely with product designers and backend engineers
- Optimize Core Web Vitals, bundle performance, and API latency

Qualifications:
- Bachelor's degree in Computer Science, Software Engineering, or equivalent practical experience
- 1+ years of experience building production web applications or strong portfolio projects`;

export const SAMPLE_RESUME_TEXT = `Aarav Mehta
Full-Stack Developer | Bengaluru, India | aarav.mehta@example.com

Summary
Computer Science graduate focused on building type-safe full-stack web applications using Next.js, TypeScript, and PostgreSQL, with hands-on projects integrating structured LLM workflows.

Technical Skills
Languages: TypeScript, JavaScript, Python, SQL, HTML5, CSS3
Frontend: React, Next.js (App Router), Tailwind CSS, Recharts, Responsive Design, Accessibility
Backend: Node.js, Express, REST APIs, Zod, Prisma
Databases: PostgreSQL, Supabase, SQLite
Tools & Cloud: Git, GitHub Actions, Vercel, Vitest, Docker (Basics)

Experience
Software Engineering Intern — FinStack Labs (Jan 2026 – Jun 2026, 6 months)
- Built interactive portfolio analytics dashboards using Next.js, React, Tailwind CSS, and Recharts.
- Designed REST API endpoints in Node.js with Zod request validation and PostgreSQL persistence via Prisma.
- Added automated unit tests in Vitest covering core calculation logic and reduced regressions during PR reviews.
- Improved page responsiveness by cleaning up client bundle imports and adding loading skeletons.

Projects
SignalATS — AI Resume Analyzer (Next.js, TypeScript, Zod, Ollama, Gemini API)
- Architected a provider-agnostic AI extraction pipeline returning validated JSON schemas with deterministic scoring.
- Implemented in-memory PDF and DOCX parsing with magic-byte validation and prompt-injection delimiters.

TaskFlow — Team Kanban Board (React, Express, PostgreSQL, GitHub Actions)
- Built real-time sprint tracking views, role-scoped REST routes, and CI lint/test checks via GitHub Actions.

Education
B.Tech in Computer Science and Engineering — National Institute of Technology (2022 – 2026)`;

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "fullstack-strong",
    label: "Full-Stack Engineer",
    role: "Full-Stack Software Engineer (Next.js & AI)",
    score: 84,
    bandLabel: "Strong Match",
    summary: "Strong TypeScript, Next.js, PostgreSQL, and structured LLM alignment with minor cloud gaps.",
    result: {
      meta: {
        analyzedAt: "2026-12-28T10:30:00.000Z",
        provider: "sample",
        model: "deterministic-demo",
        processingMs: 1420,
        fileType: "pdf",
        fileName: "aarav-mehta-fullstack.pdf",
        wordCount: 412,
        confidence: "high",
        confidenceNote: null,
      },
      overallScore: 84,
      matchBand: "strong",
      categories: [
        {
          id: "skills",
          label: "Skills Alignment",
          rawScore: 86,
          weight: 0.45,
          weightedScore: 38.7,
          matchedItems: [
            "TypeScript",
            "React",
            "Next.js",
            "Node.js",
            "REST APIs",
            "PostgreSQL",
            "Tailwind CSS",
            "Git",
            "Vitest",
            "Zod",
            "LLM APIs",
            "Vercel",
          ],
          partialItems: ["Docker", "CI/CD"],
          missingItems: ["AWS", "Redis"],
          rationale:
            "Required skills (92/100 × 75%) + Preferred skills (68/100 × 25%). Exact matches earn 1.0 credit, adjacent partial matches earn 0.5.",
        },
        {
          id: "experience",
          label: "Relevant Experience",
          rawScore: 81,
          weight: 0.25,
          weightedScore: 20.3,
          matchedItems: [
            "Ship full-stack TypeScript features with clean API contracts",
            "Build accessible, responsive SaaS dashboards",
            "Write automated tests and maintain CI pipelines",
          ],
          partialItems: ["Optimize Core Web Vitals and API latency"],
          missingItems: ["Production AWS infrastructure ownership"],
          rationale:
            "Estimated 0.5 yrs is close to the 1 yr requirement, offset by strong relevant internship and project work. Responsibility overlap contributed 82/100.",
        },
        {
          id: "keywords",
          label: "Keyword Coverage",
          rawScore: 79,
          weight: 0.2,
          weightedScore: 15.8,
          matchedItems: [
            "App Router",
            "Structured JSON",
            "RESTful API",
            "Responsive UI",
            "Unit Testing",
            "Accessibility",
            "Schema Validation",
            "Tailwind CSS",
            "PostgreSQL",
            "GitHub Actions",
            "TypeScript",
          ],
          partialItems: ["Cloud Deployment"],
          missingItems: ["Redis Caching", "Core Web Vitals", "AWS"],
          rationale:
            "Found 11 exact and 1 partial matches out of 15 high-signal job keywords.",
        },
        {
          id: "education",
          label: "Education & Qualifications",
          rawScore: 100,
          weight: 0.1,
          weightedScore: 10,
          matchedItems: ["Bachelor's degree in Computer Science"],
          partialItems: [],
          missingItems: [],
          rationale:
            "Candidate education aligns with the stated requirement (\"Bachelor's degree in Computer Science or equivalent\").",
        },
      ],
      skills: {
        matched: [
          "TypeScript",
          "React",
          "Next.js",
          "Node.js",
          "REST APIs",
          "PostgreSQL",
          "Tailwind CSS",
          "Git",
          "Vitest",
          "Zod",
          "LLM APIs",
          "Vercel",
        ],
        partial: ["Docker", "CI/CD"],
        missingRequired: [],
        missingPreferred: ["AWS", "Redis"],
        softMatched: ["Collaboration", "Problem Solving"],
        softMissing: ["Technical Mentoring"],
      },
      keywords: {
        matched: [
          "App Router",
          "Structured JSON",
          "RESTful API",
          "Responsive UI",
          "Unit Testing",
          "Accessibility",
          "Schema Validation",
          "Tailwind CSS",
          "PostgreSQL",
          "GitHub Actions",
          "TypeScript",
          "Cloud Deployment",
        ],
        missing: ["Redis Caching", "Core Web Vitals", "AWS"],
        coveragePercent: 79,
      },
      candidate: {
        summary:
          "Final-year Computer Science graduate with a 6-month full-stack internship and production-style projects spanning Next.js, TypeScript, PostgreSQL, and validated LLM pipelines.",
        experienceYearsEstimate: 0.5,
        educationSummary: "B.Tech in Computer Science and Engineering — NIT",
        relevantHighlights: [
          "Software Engineering Intern at FinStack Labs (6 mo)",
          "Project: SignalATS — AI Resume Analyzer",
          "Project: TaskFlow — Team Kanban Board",
        ],
        certifications: [],
        projectCount: 2,
      },
      jobSummary: {
        roleTitle: "Full-Stack Software Engineer (Next.js & AI)",
        seniorityLevel: "entry",
        minYearsExperience: 1,
        educationRequirement: "Bachelor's degree in Computer Science or equivalent",
        keyResponsibilities: [
          "Design and ship full-stack TypeScript features with clean API contracts",
          "Build accessible, responsive SaaS dashboards and interactive data visualizations",
          "Write reliable automated tests and maintain CI pipelines",
          "Optimize Core Web Vitals, bundle performance, and API latency",
        ],
      },
      feedback: {
        strengths: [
          {
            title: "Direct stack alignment across core requirements",
            evidence:
              "FinStack Labs internship and SignalATS directly use Next.js (App Router), TypeScript, Node.js, PostgreSQL, Tailwind CSS, Zod, and Vitest.",
          },
          {
            title: "Rare structured-AI engineering maturity",
            evidence:
              "SignalATS implements provider-agnostic LLM extraction with Zod schema validation, magic-byte file guards, and deterministic scoring.",
          },
          {
            title: "Quality & testing habits already visible",
            evidence:
              "TaskFlow integrates GitHub Actions CI checks and FinStack Labs includes automated Vitest unit tests.",
          },
        ],
        priorityGaps: [
          {
            skillOrRequirement: "Redis Caching",
            severity: "medium",
            honestNote:
              "Redis is listed as a preferred skill and does not currently appear in your resume or projects.",
            howToAddress:
              "Build a small rate-limiting or response-caching upgrade (e.g., Upstash Redis on your API route) before claiming Redis experience.",
          },
          {
            skillOrRequirement: "AWS / Production Cloud Infrastructure",
            severity: "low",
            honestNote:
              "You already deploy to Vercel, which covers serverless frontend hosting, but the JD mentions AWS as a preferred bonus.",
            howToAddress:
              "Frame your Vercel deployment accurately and, if interested, explore containerizing one backend service on AWS App Runner or ECS.",
          },
          {
            skillOrRequirement: "Core Web Vitals & latency framing",
            severity: "low",
            honestNote:
              "Your resume mentions improving page responsiveness, which relates directly to performance optimization, without naming specific browser metrics.",
            howToAddress:
              "Only if you actually measured them during your internship, clarify what bottleneck you removed (bundle size, lazy loading, or memoization).",
          },
        ],
        rewriteSuggestions: [
          {
            section: "Experience · FinStack Labs",
            currentFraming:
              "Improved page responsiveness by cleaning up client bundle imports and adding loading skeletons.",
            suggestedImprovement:
              "Improved frontend responsiveness and perceived load performance by pruning client bundle imports and introducing route-level loading skeletons across analytics dashboards.",
            rationale:
              "Clarifies the exact technical lever used while naturally aligning with the JD's performance focus without inventing unverified metrics.",
            targetKeywords: ["frontend", "load performance", "analytics dashboards"],
          },
          {
            section: "Experience · FinStack Labs",
            currentFraming:
              "Designed REST API endpoints in Node.js with Zod request validation and PostgreSQL persistence via Prisma.",
            suggestedImprovement:
              "Architected type-safe RESTful API endpoints in Node.js with strict Zod schema validation and relational PostgreSQL persistence via Prisma ORM.",
            rationale:
              "Surfaces exact high-signal keywords (RESTful API, schema validation, relational PostgreSQL) grounded strictly in your stated work.",
            targetKeywords: ["RESTful API", "schema validation", "PostgreSQL"],
          },
          {
            section: "Projects · TaskFlow",
            currentFraming:
              "Built real-time sprint tracking views, role-scoped REST routes, and CI lint/test checks via GitHub Actions.",
            suggestedImprovement:
              "Engineered responsive sprint tracking views, role-scoped REST API routes, and automated CI/CD lint and test pipelines using GitHub Actions.",
            rationale:
              "Connects your GitHub Actions workflow directly to the JD's CI/CD terminology truthfully.",
            targetKeywords: ["CI/CD", "REST API", "responsive"],
          },
        ],
        truthfulActionPlan: [
          "Move your strongest SignalATS technical bullets into the top third of your resume so recruiters see LLM + TypeScript alignment immediately.",
          "Refine existing FinStack Labs bullets to explicitly name RESTful API contracts and schema validation (only where actually used).",
          "Keep AWS and Redis off your skills list until you ship a hands-on project or tutorial using them.",
          "Run a quick Lighthouse check on your live portfolio apps so you have honest, verified performance notes ready for interviews.",
        ],
      },
    },
  },
  {
    id: "aiml-moderate",
    label: "GenAI / ML Intern",
    role: "Applied GenAI & NLP Engineering Intern",
    score: 59,
    bandLabel: "Moderate Match",
    summary: "Solid Python and LLM integration basics, with clear gaps in RAG evaluation and PyTorch.",
    result: {
      meta: {
        analyzedAt: "2026-12-28T11:00:00.000Z",
        provider: "sample",
        model: "deterministic-demo",
        processingMs: 1680,
        fileType: "docx",
        fileName: "genai-intern-draft.docx",
        wordCount: 338,
        confidence: "high",
        confidenceNote: null,
      },
      overallScore: 59,
      matchBand: "moderate",
      categories: [
        {
          id: "skills",
          label: "Skills Alignment",
          rawScore: 54,
          weight: 0.45,
          weightedScore: 24.3,
          matchedItems: ["Python", "LLM APIs", "Prompt Engineering", "FastAPI", "Git"],
          partialItems: ["Vector Databases", "NLP"],
          missingItems: ["PyTorch", "RAG Evaluation", "LangChain", "Docker", "Hugging Face"],
          rationale:
            "Required skills (56/100 × 75%) + Preferred skills (48/100 × 25%). Exact matches earn 1.0 credit, adjacent partial matches earn 0.5.",
        },
        {
          id: "experience",
          label: "Relevant Experience",
          rawScore: 62,
          weight: 0.25,
          weightedScore: 15.5,
          matchedItems: ["Integrate LLM APIs into web prototypes"],
          partialItems: [
            "Build retrieval pipelines over technical documents",
            "Design prompt templates with structured outputs",
          ],
          missingItems: ["Run offline evaluation benchmarks for hallucination & recall"],
          rationale:
            "Entry/intern role (no strict minimum years): project and practical experience credited fairly. Responsibility overlap contributed 55/100.",
        },
        {
          id: "keywords",
          label: "Keyword Coverage",
          rawScore: 50,
          weight: 0.2,
          weightedScore: 10,
          matchedItems: ["Python", "FastAPI", "Structured Outputs", "Prompt Engineering", "JSON Schema"],
          partialItems: ["Semantic Search"],
          missingItems: [
            "Embeddings",
            "Chunking",
            "Reranking",
            "RAGAS",
            "PyTorch",
            "Fine-tuning",
          ],
          rationale:
            "Found 5 exact and 1 partial matches out of 12 high-signal job keywords.",
        },
        {
          id: "education",
          label: "Education & Qualifications",
          rawScore: 92,
          weight: 0.1,
          weightedScore: 9.2,
          matchedItems: ["Pursuing B.S./B.Tech in CS or Data Science"],
          partialItems: [],
          missingItems: [],
          rationale:
            "Candidate education aligns with the stated requirement (\"Pursuing B.S./B.Tech in CS or Data Science\").",
        },
      ],
      skills: {
        matched: ["Python", "LLM APIs", "Prompt Engineering", "FastAPI", "Git"],
        partial: ["Vector Databases", "NLP"],
        missingRequired: ["PyTorch", "RAG Evaluation", "Hugging Face"],
        missingPreferred: ["LangChain", "Docker"],
        softMatched: ["Communication"],
        softMissing: ["Research Documentation"],
      },
      keywords: {
        matched: [
          "Python",
          "FastAPI",
          "Structured Outputs",
          "Prompt Engineering",
          "JSON Schema",
          "Semantic Search",
        ],
        missing: ["Embeddings", "Chunking", "Reranking", "RAGAS", "PyTorch", "Fine-tuning"],
        coveragePercent: 50,
      },
      candidate: {
        summary:
          "Undergraduate developer with strong Python API skills and one applied LLM project focused on structured JSON extraction.",
        experienceYearsEstimate: 0,
        educationSummary: "B.Tech in Computer Science (Expected 2027)",
        relevantHighlights: [
          "Project: Document Q&A Prototype (FastAPI + Gemini)",
          "Project: Campus Event Assistant",
        ],
        certifications: ["DeepLearning.AI Prompt Engineering Short Course"],
        projectCount: 2,
      },
      jobSummary: {
        roleTitle: "Applied GenAI & NLP Engineering Intern",
        seniorityLevel: "intern",
        minYearsExperience: 0,
        educationRequirement: "Pursuing B.S./B.Tech in CS or Data Science",
        keyResponsibilities: [
          "Integrate LLM APIs into internal prototypes",
          "Build retrieval pipelines over technical documents",
          "Run offline evaluation benchmarks for hallucination & recall",
        ],
      },
      feedback: {
        strengths: [
          {
            title: "Hands-on FastAPI + structured LLM experience",
            evidence:
              "Your Document Q&A Prototype directly demonstrates Python API delivery with structured LLM outputs.",
          },
          {
            title: "Clear academic fit for an internship",
            evidence:
              "B.Tech in Computer Science satisfies the degree requirement without needing prior full-time years.",
          },
        ],
        priorityGaps: [
          {
            skillOrRequirement: "RAG Evaluation (offline benchmarks)",
            severity: "high",
            honestNote:
              "The role emphasizes measuring hallucination and retrieval recall, which isn't documented in your resume yet.",
            howToAddress:
              "Add a small 20-question eval set to your Document Q&A Prototype tracking citation accuracy and failure cases honestly.",
          },
          {
            skillOrRequirement: "PyTorch & Hugging Face fundamentals",
            severity: "high",
            honestNote:
              "Required for model-level experimentation; missing from your current project history.",
            howToAddress:
              "Complete one small open-source embedding or classification notebook in PyTorch before applying to model-heavy roles.",
          },
          {
            skillOrRequirement: "Embeddings & chunking documentation",
            severity: "medium",
            honestNote:
              "Your resume mentions semantic search concepts generally without describing how documents were split or indexed.",
            howToAddress:
              "Describe the exact text-splitting or prompt-grounding design already used in your prototype—skip any techniques you didn't implement.",
          },
        ],
        rewriteSuggestions: [
          {
            section: "Projects · Document Q&A Prototype",
            currentFraming: "Built an AI app using FastAPI and Gemini API to answer questions from PDFs.",
            suggestedImprovement:
              "Built a Python FastAPI service integrating the Gemini API with schema-constrained JSON outputs to answer grounded questions from uploaded PDF documents.",
            rationale:
              "Highlights structured output reliability and backend clarity using only facts already present in your project.",
            targetKeywords: ["FastAPI", "structured outputs", "JSON"],
          },
        ],
        truthfulActionPlan: [
          "Extend your existing Document Q&A project with a reproducible evaluation script so you can honestly discuss recall and hallucination trade-offs.",
          "Publish a concise GitHub README explaining prompt design decisions and edge-case failures you observed.",
          "Prioritize internship roles focused on LLM application engineering while building PyTorch depth.",
        ],
      },
    },
  },
  {
    id: "backend-low",
    label: "Mismatched Role",
    role: "Senior Distributed Systems Engineer (Go/Rust)",
    score: 31,
    bandLabel: "Low Match",
    summary: "Illustrates how the engine honestly flags major domain and seniority gaps.",
    result: {
      meta: {
        analyzedAt: "2026-12-28T11:20:00.000Z",
        provider: "sample",
        model: "deterministic-demo",
        processingMs: 1210,
        fileType: "pdf",
        fileName: "frontend-focused-resume.pdf",
        wordCount: 280,
        confidence: "high",
        confidenceNote: null,
      },
      overallScore: 31,
      matchBand: "low",
      categories: [
        {
          id: "skills",
          label: "Skills Alignment",
          rawScore: 22,
          weight: 0.45,
          weightedScore: 9.9,
          matchedItems: ["Git", "SQL", "Docker"],
          partialItems: ["REST APIs"],
          missingItems: ["Go", "Rust", "Kubernetes", "gRPC", "Kafka", "Terraform", "Distributed Tracing"],
          rationale:
            "Required skills (20/100 × 75%) + Preferred skills (28/100 × 25%). Only 3 core matches found.",
        },
        {
          id: "experience",
          label: "Relevant Experience",
          rawScore: 24,
          weight: 0.25,
          weightedScore: 6,
          matchedItems: [],
          partialItems: ["Collaborate on API specifications"],
          missingItems: [
            "Design multi-region distributed queues",
            "Lead on-call reliability reviews",
            "Optimize gRPC microservice latency",
          ],
          rationale:
            "Estimated 0.5 yrs is well below the 5 yr minimum. Responsibility overlap contributed 20/100.",
        },
        {
          id: "keywords",
          label: "Keyword Coverage",
          rawScore: 26,
          weight: 0.2,
          weightedScore: 5.2,
          matchedItems: ["Docker", "SQL", "Git"],
          partialItems: ["API Design"],
          missingItems: [
            "Consensus Protocols",
            "Kubernetes",
            "Kafka",
            "gRPC",
            "OpenTelemetry",
            "Rust",
            "Go",
            "Terraform",
          ],
          rationale:
            "Found 3 exact and 1 partial matches out of 12 high-signal job keywords.",
        },
        {
          id: "education",
          label: "Education & Qualifications",
          rawScore: 100,
          weight: 0.1,
          weightedScore: 10,
          matchedItems: ["B.S. in Computer Science or related field"],
          partialItems: [],
          missingItems: [],
          rationale:
            "Candidate education aligns with the stated requirement (\"B.S. in Computer Science or related field\").",
        },
      ],
      skills: {
        matched: ["Git", "SQL", "Docker"],
        partial: ["REST APIs"],
        missingRequired: ["Go", "Rust", "Kubernetes", "gRPC", "Kafka"],
        missingPreferred: ["Terraform", "Distributed Tracing"],
        softMatched: ["Team Collaboration"],
        softMissing: ["Cross-Org Technical Leadership"],
      },
      keywords: {
        matched: ["Docker", "SQL", "Git", "API Design"],
        missing: [
          "Consensus Protocols",
          "Kubernetes",
          "Kafka",
          "gRPC",
          "OpenTelemetry",
          "Rust",
          "Go",
          "Terraform",
        ],
        coveragePercent: 26,
      },
      candidate: {
        summary:
          "Early-career web developer specializing in React/TypeScript frontend interfaces and lightweight SQL-backed REST endpoints.",
        experienceYearsEstimate: 0.5,
        educationSummary: "B.Tech in Computer Science",
        relevantHighlights: ["Frontend Developer Intern (6 mo)", "Project: SaaS Analytics UI"],
        certifications: [],
        projectCount: 1,
      },
      jobSummary: {
        roleTitle: "Senior Distributed Systems Engineer (Go/Rust)",
        seniorityLevel: "senior",
        minYearsExperience: 5,
        educationRequirement: "B.S. in Computer Science or related field",
        keyResponsibilities: [
          "Design multi-region distributed queues",
          "Lead on-call reliability reviews",
          "Optimize gRPC microservice latency",
        ],
      },
      feedback: {
        strengths: [
          {
            title: "Relevant CS degree & container basics",
            evidence:
              "B.Tech in Computer Science plus baseline familiarity with Git, SQL, and Docker.",
          },
        ],
        priorityGaps: [
          {
            skillOrRequirement: "Seniority & years mismatch (0.5 vs. 5 yrs)",
            severity: "high",
            honestNote:
              "This posting targets a senior systems engineer with 5+ years of production reliability ownership.",
            howToAddress:
              "Rather than tailoring a frontend resume for a senior systems role, focus applications on Junior/Entry Full-Stack or Frontend positions where your strengths convert into interviews.",
          },
          {
            skillOrRequirement: "Go, Rust, gRPC, and Kafka stack",
            severity: "high",
            honestNote:
              "None of the core systems languages or messaging tools appear in your resume.",
            howToAddress:
              "If you want to pivot toward backend systems over time, start with one Go REST/gRPC microservice and Docker Compose project before targeting mid-level roles.",
          },
        ],
        rewriteSuggestions: [],
        truthfulActionPlan: [
          "Save tailoring effort—this role has a fundamental stack and seniority mismatch.",
          "Target roles matching your existing React, TypeScript, and SQL foundation for much higher response rates.",
          "Re-run SignalATS with a Junior Full-Stack or Frontend job description to get targeted phrasing improvements.",
        ],
      },
    },
  },
];
