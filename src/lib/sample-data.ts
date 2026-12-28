import { computeDeterministicScore } from "@/lib/scoring/engine";
import { applyTailorSelections, computeTailorScoreComparison } from "@/lib/scoring/tailor-score";
import type {
  AnalysisResult,
  ExtractionResult,
  TailorChange,
  TailorResponse,
} from "@/lib/validation/schemas";

export interface SampleScenario {
  id: string;
  label: string;
  role: string;
  company: string;
  seniorityLabel: string;
  score: number;
  bandLabel: string;
  summary: string;
  jobDescription: string;
  resumeText: string;
  result: AnalysisResult;
  extraction: ExtractionResult;
  sampleTailor: TailorResponse;
}

export const SAMPLE_JOB_DESCRIPTION = `Full-Stack Software Engineer (Next.js & AI)
Company: LinearScale Labs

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
Full-Stack Developer | Bengaluru, India | aarav.mehta@example.com | +91 98765 43210
github.com/aaravmehta | linkedin.com/in/aaravmehta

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

function buildSampleScenario({
  id,
  label,
  company,
  seniorityLabel,
  summary,
  fileName,
  wordCount,
  processingMs,
  jobDescription,
  resumeText,
  extraction,
  feedback,
  changes,
  safeToIntegrate,
  missingRequiresConfirmation,
}: {
  id: string;
  label: string;
  company: string;
  seniorityLabel: string;
  summary: string;
  fileName: string;
  wordCount: number;
  processingMs: number;
  jobDescription: string;
  resumeText: string;
  extraction: ExtractionResult;
  feedback: AnalysisResult["feedback"];
  changes: TailorChange[];
  safeToIntegrate: string[];
  missingRequiresConfirmation: string[];
}): SampleScenario {
  const computed = computeDeterministicScore(extraction, resumeText);

  const acceptedAll = new Set(changes.map((c) => c.id));
  const tailoredResume = applyTailorSelections({
    baseResume: extraction.resume,
    changes,
    acceptedIds: acceptedAll,
    editedTextById: {},
    confirmedKeywords: [],
  });

  const comparison = computeTailorScoreComparison({
    originalResume: extraction.resume,
    tailoredResume,
    requirements: extraction.jobDescription,
  });

  const result: AnalysisResult = {
    meta: {
      analyzedAt: "2026-12-28T10:30:00.000Z",
      provider: "sample",
      model: "deterministic-demo",
      processingMs,
      fileType: fileName.endsWith(".docx") ? "docx" : "pdf",
      fileName,
      wordCount,
      confidence: "high",
      confidenceNote: null,
    },
    overallScore: comparison.original.overallScore,
    matchBand: comparison.original.matchBand,
    categories: comparison.original.categories,
    skills: comparison.original.skills,
    keywords: comparison.original.keywords,
    candidate: {
      summary: extraction.resume.summary,
      experienceYearsEstimate: extraction.resume.estimatedTotalYearsExperience,
      educationSummary: computed.educationSummary,
      relevantHighlights: [
        ...extraction.resume.experience.slice(0, 3).map(
          (e) => `${e.role} at ${e.company}${e.durationMonths ? ` (${e.durationMonths} mo)` : ""}`
        ),
        ...extraction.resume.projects.slice(0, 2).map((p) => `Project: ${p.name}`),
      ].slice(0, 5),
      certifications: extraction.resume.certifications,
      projectCount: extraction.resume.projects.length,
    },
    jobSummary: {
      roleTitle: extraction.jobDescription.roleTitle,
      companyName: company,
      seniorityLevel: extraction.jobDescription.seniorityLevel,
      minYearsExperience: extraction.jobDescription.minYearsExperience,
      educationRequirement: extraction.jobDescription.educationRequirement,
      keyResponsibilities: extraction.jobDescription.responsibilities.slice(0, 8),
    },
    feedback,
    extraction,
  };

  const sampleTailor: TailorResponse = {
    meta: {
      provider: "sample",
      model: "deterministic-demo",
      processingMs: 840,
      generatedAt: "2026-12-28T10:31:00.000Z",
    },
    tailoredResume,
    changes,
    safeToIntegrate,
    missingRequiresConfirmation,
    originalScore: comparison.original.overallScore,
    tailoredScore: comparison.tailored.overallScore,
    scoreDelta: comparison.delta,
    originalCategories: comparison.original.categories,
    tailoredCategories: comparison.tailored.categories,
    matchedKeywordsAfter: comparison.tailored.keywords.matched,
    missingKeywordsAfter: comparison.tailored.keywords.missing,
  };

  return {
    id,
    label,
    role: extraction.jobDescription.roleTitle,
    company,
    seniorityLabel,
    score: result.overallScore,
    bandLabel:
      result.matchBand === "strong"
        ? "Strong Match"
        : result.matchBand === "good"
          ? "Good Match"
          : result.matchBand === "moderate"
            ? "Moderate Match"
            : "Needs Work",
    summary,
    jobDescription,
    resumeText,
    result,
    extraction,
    sampleTailor,
  };
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  buildSampleScenario({
    id: "fullstack-strong",
    label: "Full-Stack Engineer",
    company: "LinearScale Labs",
    seniorityLabel: "Entry · 1+ yr",
    summary:
      "Strong TypeScript, Next.js, PostgreSQL, and structured LLM alignment with minor cloud gaps.",
    fileName: "aarav-mehta-fullstack.pdf",
    wordCount: 412,
    processingMs: 380,
    jobDescription: SAMPLE_JOB_DESCRIPTION,
    resumeText: SAMPLE_RESUME_TEXT,
    extraction: {
      jobDescription: {
        roleTitle: "Full-Stack Software Engineer",
        companyName: "LinearScale Labs",
        seniorityLevel: "entry",
        requiredSkills: [
          "TypeScript",
          "JavaScript",
          "React",
          "Next.js",
          "Node.js",
          "REST APIs",
          "PostgreSQL",
          "Tailwind CSS",
          "Git",
          "Vitest",
          "CI/CD",
        ],
        preferredSkills: ["LLM APIs", "Docker", "Vercel", "Zod", "Redis", "AWS"],
        softSkills: ["Collaboration", "Problem Solving"],
        minYearsExperience: 1,
        educationRequirement: "Bachelor's degree in Computer Science",
        responsibilities: [
          "Design and ship full-stack TypeScript features with clean API contracts",
          "Build accessible, responsive SaaS dashboards and data visualizations",
          "Write reliable automated tests and maintain CI pipelines",
          "Optimize frontend responsiveness, bundle performance, and API latency",
        ],
        keywords: [
          "App Router",
          "TypeScript",
          "RESTful API",
          "PostgreSQL",
          "Tailwind CSS",
          "Accessibility",
          "Responsive Design",
          "Unit Testing",
          "CI/CD",
          "GitHub Actions",
          "Structured JSON",
          "Schema Validation",
          "Docker",
          "Redis Caching",
          "Core Web Vitals",
          "AWS",
        ],
      },
      resume: {
        candidateName: "Aarav Mehta",
        email: "aarav.mehta@example.com",
        phone: "+91 98765 43210",
        location: "Bengaluru, India",
        links: ["github.com/aaravmehta", "linkedin.com/in/aaravmehta"],
        summary:
          "Computer Science graduate focused on building type-safe full-stack web applications using Next.js, TypeScript, and PostgreSQL, with hands-on projects integrating structured LLM workflows.",
        technicalSkills: [
          "TypeScript",
          "JavaScript",
          "Python",
          "SQL",
          "React",
          "Next.js",
          "Tailwind CSS",
          "Recharts",
          "Node.js",
          "Express",
          "REST APIs",
          "Zod",
          "Prisma",
          "PostgreSQL",
          "Supabase",
          "Git",
          "GitHub Actions",
          "Vercel",
          "Vitest",
          "Docker",
        ],
        softSkills: ["Collaboration", "Problem Solving"],
        experience: [
          {
            role: "Software Engineering Intern",
            company: "FinStack Labs",
            duration: "Jan 2026 – Jun 2026",
            durationMonths: 6,
            highlights: [
              "Built interactive portfolio analytics dashboards using Next.js, React, Tailwind CSS, and Recharts.",
              "Designed REST API endpoints in Node.js with Zod request validation and PostgreSQL persistence via Prisma.",
              "Added automated unit tests in Vitest covering core calculation logic and reduced regressions during PR reviews.",
              "Improved page responsiveness by cleaning up client bundle imports and adding loading skeletons.",
            ],
          },
        ],
        projects: [
          {
            name: "SignalATS — AI Resume Analyzer",
            technologies: ["Next.js", "TypeScript", "Zod", "Ollama", "Gemini API"],
            summary:
              "Architected a provider-agnostic AI extraction pipeline returning validated JSON schemas with deterministic scoring and in-memory PDF/DOCX parsing.",
          },
          {
            name: "TaskFlow — Team Kanban Board",
            technologies: ["React", "Express", "PostgreSQL", "GitHub Actions"],
            summary:
              "Built sprint tracking views, role-scoped REST routes, and automated lint/test checks via GitHub Actions.",
          },
        ],
        education: [
          {
            degree: "B.Tech",
            field: "Computer Science and Engineering",
            institution: "National Institute of Technology",
            year: "2022 – 2026",
          },
        ],
        certifications: [],
        estimatedTotalYearsExperience: 0.5,
        parseConfidenceNote: null,
      },
    },
    feedback: {
      strengths: [
        {
          title: "Direct stack alignment across core requirements",
          evidence:
            "FinStack Labs internship and SignalATS directly use Next.js, TypeScript, Node.js, PostgreSQL, Tailwind CSS, Zod, and Vitest.",
        },
        {
          title: "Structured AI engineering maturity",
          evidence:
            "SignalATS implements provider-agnostic LLM extraction with Zod schema validation, magic-byte file guards, and deterministic scoring.",
        },
        {
          title: "Testing & CI discipline already visible",
          evidence:
            "TaskFlow integrates GitHub Actions checks and FinStack Labs includes automated Vitest unit tests.",
        },
      ],
      priorityGaps: [
        {
          skillOrRequirement: "Redis Caching",
          severity: "medium",
          honestNote:
            "Redis is listed as a preferred skill and does not appear in your resume or projects.",
          howToAddress:
            "Add a small rate-limiting or caching upgrade (e.g., Upstash Redis) to a project before claiming Redis experience.",
        },
        {
          skillOrRequirement: "AWS Infrastructure",
          severity: "low",
          honestNote:
            "You already ship via Vercel serverless hosting, though the JD mentions AWS as a bonus.",
          howToAddress:
            "Highlight your Vercel deployment accurately; only list AWS after deploying a service there.",
        },
      ],
      rewriteSuggestions: [
        {
          section: "Experience · FinStack Labs",
          currentFraming:
            "Designed REST API endpoints in Node.js with Zod request validation and PostgreSQL persistence via Prisma.",
          suggestedImprovement:
            "Architected type-safe RESTful API endpoints in Node.js with strict Zod schema validation and relational PostgreSQL persistence via Prisma.",
          rationale:
            "Surfaces exact high-signal keywords (RESTful API, schema validation) grounded strictly in your stated work.",
          targetKeywords: ["RESTful API", "Schema Validation"],
        },
        {
          section: "Projects · TaskFlow",
          currentFraming:
            "Built sprint tracking views, role-scoped REST routes, and automated lint/test checks via GitHub Actions.",
          suggestedImprovement:
            "Engineered responsive sprint tracking views, role-scoped RESTful API routes, and automated CI/CD lint and unit testing pipelines via GitHub Actions.",
          rationale:
            "Connects your GitHub Actions checks truthfully to CI/CD and unit testing terminology.",
          targetKeywords: ["CI/CD", "Responsive Design", "Unit Testing"],
        },
      ],
      truthfulActionPlan: [
        "Lead with your SignalATS structured-LLM architecture in your summary for instant role alignment.",
        "Clarify existing FinStack Labs bullets with accurate RESTful API, Accessibility, and schema validation phrasing.",
        "Leave Redis and AWS off your skills list until you ship a hands-on project using them.",
      ],
    },
    changes: [
      {
        id: "chg-summary-1",
        section: "Summary",
        targetLabel: "Professional Summary",
        entryIndex: null,
        bulletIndex: null,
        original:
          "Computer Science graduate focused on building type-safe full-stack web applications using Next.js, TypeScript, and PostgreSQL, with hands-on projects integrating structured LLM workflows.",
        suggested:
          "Computer Science graduate building accessible, type-safe full-stack SaaS applications with Next.js (App Router), TypeScript, Node.js, and PostgreSQL, backed by automated unit testing, CI/CD workflows, and structured JSON LLM pipelines.",
        keywordsAdded: ["App Router", "Accessibility", "Unit Testing", "CI/CD", "Structured JSON"],
        reason:
          "Aligns your summary with exact target JD terminology strictly backed by your FinStack Labs, SignalATS, and TaskFlow work.",
      },
      {
        id: "chg-exp-1",
        section: "Experience",
        targetLabel: "FinStack Labs · API Bullet",
        entryIndex: 0,
        bulletIndex: 1,
        original:
          "Designed REST API endpoints in Node.js with Zod request validation and PostgreSQL persistence via Prisma.",
        suggested:
          "Architected type-safe RESTful API endpoints in Node.js with Zod schema validation and relational PostgreSQL persistence via Prisma.",
        keywordsAdded: ["RESTful API", "Schema Validation"],
        reason:
          "Matches the JD's API contract wording without inventing any unverified tools or metrics.",
      },
      {
        id: "chg-exp-2",
        section: "Experience",
        targetLabel: "FinStack Labs · Performance Bullet",
        entryIndex: 0,
        bulletIndex: 3,
        original:
          "Improved page responsiveness by cleaning up client bundle imports and adding loading skeletons.",
        suggested:
          "Improved frontend responsiveness, bundle performance, and accessibility by pruning client imports and adding route-level loading skeletons.",
        keywordsAdded: ["Accessibility"],
        reason:
          "Clarifies the exact engineering work performed while aligning naturally with the role's frontend quality responsibilities.",
      },
      {
        id: "chg-proj-1",
        section: "Projects",
        targetLabel: "TaskFlow · Summary",
        entryIndex: 1,
        bulletIndex: null,
        original:
          "Built sprint tracking views, role-scoped REST routes, and automated lint/test checks via GitHub Actions.",
        suggested:
          "Engineered responsive sprint tracking dashboards, role-scoped RESTful API routes, and automated CI/CD lint and unit testing pipelines via GitHub Actions.",
        keywordsAdded: ["Responsive Design", "CI/CD", "Unit Testing"],
        reason:
          "Connects your existing GitHub Actions automation directly to CI/CD and responsive UI phrasing.",
      },
    ],
    safeToIntegrate: [
      "App Router",
      "RESTful API",
      "Schema Validation",
      "CI/CD",
      "Responsive Design",
      "Accessibility",
      "Unit Testing",
      "Structured JSON",
    ],
    missingRequiresConfirmation: ["Redis Caching", "AWS", "Core Web Vitals"],
  }),
  buildSampleScenario({
    id: "aiml-moderate",
    label: "GenAI / ML Intern",
    company: "VectorForge AI",
    seniorityLabel: "Intern · 0 yrs",
    summary: "Solid Python and structured LLM integration basics, with clear gaps in RAG evals and PyTorch.",
    fileName: "genai-intern-draft.docx",
    wordCount: 338,
    processingMs: 420,
    jobDescription: `Applied GenAI & NLP Engineering Intern — VectorForge AI
Build LLM API prototypes, document retrieval (RAG) pipelines, and offline evaluation benchmarks using Python, FastAPI, PyTorch, Hugging Face, and Docker. Pursuing a B.S./B.Tech in Computer Science or Data Science.`,
    resumeText: `Meera Nair
meera.nair@example.com | Hyderabad, India
Undergraduate developer with Python, FastAPI, Git, and Gemini API experience building structured JSON document Q&A prototypes.
Skills: Python, FastAPI, Git, Prompt Engineering, LLM APIs, JSON Schema
Projects: Document Q&A Prototype (FastAPI, Gemini API) — Built an AI app answering questions from PDFs.
Education: B.Tech in Computer Science, IIIT (2023 – 2027)`,
    extraction: {
      jobDescription: {
        roleTitle: "Applied GenAI & NLP Intern",
        companyName: "VectorForge AI",
        seniorityLevel: "intern",
        requiredSkills: ["Python", "LLM APIs", "FastAPI", "PyTorch", "Hugging Face", "RAG Evaluation"],
        preferredSkills: ["LangChain", "Docker", "Prompt Engineering", "Git"],
        softSkills: ["Communication"],
        minYearsExperience: 0,
        educationRequirement: "B.S./B.Tech in Computer Science or Data Science",
        responsibilities: [
          "Integrate LLM APIs into internal web prototypes",
          "Build retrieval pipelines over technical documents",
          "Run offline evaluation benchmarks for recall and grounding",
        ],
        keywords: [
          "Python",
          "FastAPI",
          "LLM APIs",
          "Prompt Engineering",
          "Structured Outputs",
          "JSON Schema",
          "Embeddings",
          "RAG",
          "PyTorch",
          "Hugging Face",
          "Docker",
        ],
      },
      resume: {
        candidateName: "Meera Nair",
        email: "meera.nair@example.com",
        phone: null,
        location: "Hyderabad, India",
        links: ["github.com/meeranair"],
        summary:
          "Undergraduate CS student building Python FastAPI prototypes with structured LLM API integrations.",
        technicalSkills: ["Python", "FastAPI", "Git", "Prompt Engineering", "LLM APIs", "JSON Schema"],
        softSkills: ["Communication"],
        experience: [],
        projects: [
          {
            name: "Document Q&A Prototype",
            technologies: ["Python", "FastAPI", "Gemini API"],
            summary:
              "Built an AI app using FastAPI and Gemini API to answer questions from uploaded PDFs.",
          },
        ],
        education: [
          {
            degree: "B.Tech",
            field: "Computer Science",
            institution: "IIIT Hyderabad",
            year: "2023 – 2027",
          },
        ],
        certifications: ["Prompt Engineering Short Course"],
        estimatedTotalYearsExperience: 0,
        parseConfidenceNote: null,
      },
    },
    feedback: {
      strengths: [
        {
          title: "FastAPI + structured LLM experience",
          evidence: "Your Document Q&A Prototype uses Python, FastAPI, Gemini API, and JSON Schema.",
        },
      ],
      priorityGaps: [
        {
          skillOrRequirement: "PyTorch & Hugging Face",
          severity: "high",
          honestNote: "Required core ML tools that are not present in your current project history.",
          howToAddress: "Build one small PyTorch embedding/classification notebook before applying to model-focused roles.",
        },
      ],
      rewriteSuggestions: [
        {
          section: "Projects · Document Q&A Prototype",
          currentFraming:
            "Built an AI app using FastAPI and Gemini API to answer questions from uploaded PDFs.",
          suggestedImprovement:
            "Built a Python FastAPI service integrating LLM APIs with JSON Schema structured outputs to answer grounded questions from uploaded PDFs.",
          rationale: "Highlights structured output reliability using only your stated project stack.",
          targetKeywords: ["Structured Outputs", "JSON Schema", "LLM APIs"],
        },
      ],
      truthfulActionPlan: [
        "Add a 20-question offline evaluation script to your Document Q&A Prototype.",
        "Start exploring PyTorch and Hugging Face embeddings honestly before adding them.",
      ],
    },
    changes: [
      {
        id: "chg-ml-proj-1",
        section: "Projects",
        targetLabel: "Document Q&A Prototype",
        entryIndex: 0,
        bulletIndex: null,
        original:
          "Built an AI app using FastAPI and Gemini API to answer questions from uploaded PDFs.",
        suggested:
          "Built a Python FastAPI service integrating LLM APIs with JSON Schema structured outputs and prompt engineering to answer grounded questions from uploaded PDFs.",
        keywordsAdded: ["Structured Outputs", "Prompt Engineering"],
        reason: "Clarifies backend reliability using verified tools already in your prototype.",
      },
    ],
    safeToIntegrate: ["Structured Outputs", "Prompt Engineering", "JSON Schema"],
    missingRequiresConfirmation: ["PyTorch", "Hugging Face", "RAG Evaluation", "Embeddings", "Docker"],
  }),
  buildSampleScenario({
    id: "backend-low",
    label: "Mismatched Role",
    company: "CoreMesh Systems",
    seniorityLabel: "Senior · 5+ yrs",
    summary: "Shows how the engine honestly surfaces major stack and seniority gaps.",
    fileName: "frontend-focused-resume.pdf",
    wordCount: 280,
    processingMs: 310,
    jobDescription: `Senior Distributed Systems Engineer (Go/Rust) — CoreMesh Systems
5+ years building multi-region distributed queues, gRPC microservices, Kubernetes orchestration, Kafka pipelines, and OpenTelemetry tracing. B.S. in Computer Science required.`,
    resumeText: `Rohan Kulkarni
rohan@example.com | Pune, India
Early-career web developer focused on React, TypeScript, SQL, Git, and Docker basics.
Experience: Frontend Intern (6 months) building React dashboards and simple REST APIs.
Education: B.Tech in Computer Science (2025).`,
    extraction: {
      jobDescription: {
        roleTitle: "Senior Distributed Systems Engineer",
        companyName: "CoreMesh Systems",
        seniorityLevel: "senior",
        requiredSkills: ["Go", "Rust", "Kubernetes", "gRPC", "Kafka"],
        preferredSkills: ["Terraform", "OpenTelemetry", "Docker"],
        softSkills: ["Technical Leadership"],
        minYearsExperience: 5,
        educationRequirement: "B.S. in Computer Science",
        responsibilities: [
          "Design multi-region distributed queues",
          "Optimize gRPC microservice latency",
          "Lead on-call reliability reviews",
        ],
        keywords: ["Go", "Rust", "Kubernetes", "gRPC", "Kafka", "OpenTelemetry", "Terraform", "Docker", "SQL", "Git"],
      },
      resume: {
        candidateName: "Rohan Kulkarni",
        email: "rohan@example.com",
        phone: null,
        location: "Pune, India",
        links: [],
        summary:
          "Early-career web developer specializing in React/TypeScript frontend interfaces with SQL and Docker basics.",
        technicalSkills: ["React", "TypeScript", "SQL", "Git", "Docker"],
        softSkills: ["Collaboration"],
        experience: [
          {
            role: "Frontend Developer Intern",
            company: "PixelFlow",
            duration: "6 months",
            durationMonths: 6,
            highlights: ["Built React analytics views and collaborated on REST API payloads."],
          },
        ],
        projects: [],
        education: [
          {
            degree: "B.Tech",
            field: "Computer Science",
            institution: "Pune University",
            year: "2025",
          },
        ],
        certifications: [],
        estimatedTotalYearsExperience: 0.5,
        parseConfidenceNote: null,
      },
    },
    feedback: {
      strengths: [
        {
          title: "Relevant CS degree & container basics",
          evidence: "B.Tech in Computer Science with Git, SQL, and Docker fundamentals.",
        },
      ],
      priorityGaps: [
        {
          skillOrRequirement: "Go, Rust, Kubernetes, gRPC, Kafka",
          severity: "high",
          honestNote: "Core systems stack and 5+ year seniority requirement are not currently met.",
          howToAddress: "Target Entry/Junior Frontend or Full-Stack roles where your existing skills align.",
        },
      ],
      rewriteSuggestions: [],
      truthfulActionPlan: [
        "Focus applications on roles aligned with React, TypeScript, and SQL rather than senior systems positions.",
      ],
    },
    changes: [],
    safeToIntegrate: ["SQL", "Docker", "Git"],
    missingRequiresConfirmation: ["Go", "Rust", "Kubernetes", "gRPC", "Kafka", "OpenTelemetry", "Terraform"],
  }),
];
