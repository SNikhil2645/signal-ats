import { describe, expect, it } from "vitest";
import { computeDeterministicScore } from "@/lib/scoring/engine";
import { normalizeToken } from "@/lib/scoring/normalize";
import { DEFAULT_SCORING_WEIGHTS, recalculateWithWeights } from "@/lib/scoring/weights";
import type { ExtractionResult } from "@/lib/validation/schemas";

function buildBaseExtraction(overrides?: {
  jd?: Partial<ExtractionResult["jobDescription"]>;
  resume?: Partial<ExtractionResult["resume"]>;
}): ExtractionResult {
  return {
    jobDescription: {
      roleTitle: "Full-Stack Engineer",
      seniorityLevel: "entry",
      requiredSkills: ["React", "TypeScript", "PostgreSQL", "Docker"],
      preferredSkills: ["Next.js", "AWS"],
      softSkills: ["Communication"],
      minYearsExperience: 1,
      educationRequirement: "Bachelor's degree in Computer Science",
      responsibilities: [
        "Build responsive web dashboards using React and TypeScript",
        "Design REST APIs backed by PostgreSQL",
      ],
      keywords: ["React", "TypeScript", "REST API", "PostgreSQL", "CI/CD"],
      ...overrides?.jd,
    },
    resume: {
      summary: "CS graduate focused on full-stack TypeScript web apps.",
      technicalSkills: ["React.js", "TS", "Postgres", "Docker", "NextJS", "Vercel"],
      softSkills: ["Communication"],
      experience: [
        {
          role: "Software Engineer Intern",
          company: "Acme Corp",
          durationMonths: 12,
          highlights: [
            "Built responsive web dashboards using React and TypeScript",
            "Designed REST APIs backed by PostgreSQL and automated CI/CD checks",
          ],
        },
      ],
      projects: [
        {
          name: "CloudNotes",
          technologies: ["Next.js", "TypeScript", "Vercel"],
          summary: "Full-stack note-taking web app deployed on Vercel.",
        },
      ],
      education: [
        {
          degree: "B.Tech",
          field: "Computer Science",
          institution: "NIT",
        },
      ],
      certifications: [],
      estimatedTotalYearsExperience: 1,
      parseConfidenceNote: null,
      ...overrides?.resume,
    },
  };
}

describe("normalizeToken", () => {
  it("normalizes common technology aliases consistently", () => {
    expect(normalizeToken("React.js")).toBe(normalizeToken("React"));
    expect(normalizeToken("ReactJS")).toBe("react");
    expect(normalizeToken("Postgres")).toBe(normalizeToken("PostgreSQL"));
    expect(normalizeToken("TS")).toBe("typescript");
    expect(normalizeToken("JS")).toBe("javascript");
    expect(normalizeToken("k8s")).toBe("kubernetes");
    expect(normalizeToken("Next.js")).toBe(normalizeToken("NextJS"));
    expect(normalizeToken("CI/CD")).toBe("cicd");
  });
});

describe("computeDeterministicScore", () => {
  it("scores a strong alias-matched candidate high with partial cloud credit", () => {
    const extraction = buildBaseExtraction();
    const rawText =
      "React.js TypeScript Postgres Docker NextJS Vercel REST API CI/CD B.Tech Computer Science dashboards";

    const result = computeDeterministicScore(extraction, rawText);
    expect(result.overallScore).toBeGreaterThanOrEqual(85);
    expect(result.matchBand).toBe("strong");
    expect(result.skills.matched).toContain("React");
    expect(result.skills.matched).toContain("TypeScript");
    expect(result.skills.matched).toContain("PostgreSQL");
    expect(result.skills.partial).toContain("AWS"); // partial via Vercel cloud cluster
    expect(result.skills.missingRequired).toHaveLength(0);
  });

  it("scores a total mismatch very low", () => {
    const extraction = buildBaseExtraction({
      jd: {
        roleTitle: "Senior Rust Systems Engineer",
        seniorityLevel: "senior",
        requiredSkills: ["Rust", "Kubernetes", "gRPC", "Kafka"],
        preferredSkills: ["Terraform"],
        minYearsExperience: 6,
        educationRequirement: "Master's degree in Computer Science",
        responsibilities: ["Optimize distributed consensus queues"],
        keywords: ["Rust", "Kubernetes", "gRPC", "Kafka", "OpenTelemetry"],
      },
      resume: {
        summary: "Graphic designer experienced in Photoshop and Illustrator.",
        technicalSkills: ["Photoshop", "Illustrator", "InDesign"],
        softSkills: ["Creativity"],
        experience: [],
        projects: [],
        education: [{ degree: "B.A.", field: "Graphic Design", institution: "Art School" }],
        estimatedTotalYearsExperience: 0,
      },
    });

    const result = computeDeterministicScore(extraction, "Photoshop Illustrator InDesign Art School");
    expect(result.overallScore).toBeLessThan(30);
    expect(result.matchBand).toBe("low");
    expect(result.skills.missingRequired).toEqual(["Rust", "Kubernetes", "gRPC", "Kafka"]);
  });

  it("redistributes weights cleanly without NaN when preferred skills & education are omitted", () => {
    const extraction = buildBaseExtraction({
      jd: {
        preferredSkills: [],
        educationRequirement: null,
        keywords: [],
      },
    });

    const result = computeDeterministicScore(
      extraction,
      "React TypeScript PostgreSQL Docker B.Tech Computer Science"
    );
    expect(Number.isNaN(result.overallScore)).toBe(false);
    expect(result.categories.every((c) => !Number.isNaN(c.rawScore))).toBe(true);
    const edu = result.categories.find((c) => c.id === "education");
    expect(edu?.rawScore).toBe(100);
  });

  it("does not unfairly penalize entry/intern candidates with 0 professional years if they have projects", () => {
    const extraction = buildBaseExtraction({
      jd: { seniorityLevel: "intern", minYearsExperience: null },
      resume: { experience: [], estimatedTotalYearsExperience: 0 },
    });

    const result = computeDeterministicScore(
      extraction,
      "React TypeScript PostgreSQL Docker Next.js dashboards REST API"
    );
    const exp = result.categories.find((c) => c.id === "experience");
    expect(exp).toBeDefined();
    expect(exp!.rawScore).toBeGreaterThanOrEqual(70);
  });

  it("recalculates deterministically when rubric weights are customized", () => {
    const extraction = buildBaseExtraction();
    const base = computeDeterministicScore(extraction, "React TypeScript PostgreSQL Docker");

    const eduHeavy = recalculateWithWeights(base.categories, {
      skills: 0,
      experience: 0,
      keywords: 0,
      education: 1,
    });
    expect(eduHeavy.overallScore).toBe(100);

    const reset = recalculateWithWeights(base.categories, DEFAULT_SCORING_WEIGHTS);
    expect(reset.overallScore).toBe(base.overallScore);
  });
});
