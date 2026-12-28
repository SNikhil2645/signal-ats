"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { TailoredResume } from "@/lib/validation/schemas";

function buildStyles(compact: boolean) {
  return StyleSheet.create({
    page: {
      fontFamily: "Helvetica",
      backgroundColor: "#FFFFFF",
      color: "#111827",
      paddingTop: compact ? 28 : 42,
      paddingBottom: compact ? 26 : 40,
      paddingHorizontal: compact ? 32 : 44,
      fontSize: compact ? 8.8 : 9.8,
      lineHeight: compact ? 1.32 : 1.42,
    },
    header: {
      marginBottom: compact ? 9 : 13,
      borderBottomWidth: 1,
      borderBottomColor: "#CBD5E1",
      paddingBottom: compact ? 6 : 9,
    },
    name: {
      fontSize: compact ? 16 : 19,
      fontFamily: "Helvetica-Bold",
      color: "#0F172A",
      letterSpacing: 0.2,
      marginBottom: 3,
    },
    contactLine: {
      fontSize: compact ? 8 : 8.7,
      color: "#475569",
    },
    section: {
      marginBottom: compact ? 8 : 12,
    },
    sectionHeading: {
      fontSize: compact ? 8.4 : 9.2,
      fontFamily: "Helvetica-Bold",
      color: "#0F172A",
      letterSpacing: 0.9,
      textTransform: "uppercase",
      borderBottomWidth: 0.75,
      borderBottomColor: "#94A3B8",
      paddingBottom: 2,
      marginBottom: compact ? 4 : 6,
    },
    paragraph: {
      color: "#1F2937",
      fontSize: compact ? 8.6 : 9.5,
      lineHeight: compact ? 1.34 : 1.44,
    },
    entryHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      marginBottom: 1.5,
    },
    entryTitle: {
      fontFamily: "Helvetica-Bold",
      fontSize: compact ? 9 : 10,
      color: "#0F172A",
    },
    entryMeta: {
      fontSize: compact ? 8 : 8.8,
      color: "#475569",
    },
    entrySub: {
      fontSize: compact ? 8.2 : 9,
      fontFamily: "Helvetica-Oblique",
      color: "#334155",
      marginBottom: 2,
    },
    entryBlock: {
      marginBottom: compact ? 5 : 8,
    },
    bulletRow: {
      flexDirection: "row",
      marginBottom: compact ? 1.5 : 2.5,
      paddingLeft: 4,
    },
    bulletDot: {
      width: 9,
      fontSize: compact ? 8.5 : 9.2,
      color: "#334155",
    },
    bulletText: {
      flex: 1,
      color: "#1F2937",
      fontSize: compact ? 8.5 : 9.3,
      lineHeight: compact ? 1.3 : 1.4,
    },
    skillsText: {
      fontSize: compact ? 8.4 : 9.3,
      color: "#1F2937",
      lineHeight: compact ? 1.34 : 1.45,
    },
    skillsLabel: {
      fontFamily: "Helvetica-Bold",
      color: "#0F172A",
    },
  });
}

/**
 * Pure single-column, recruiter-approved ATS resume vector PDF template.
 * Uses standard Helvetica fonts, selectable text, no tables, no icons, no sidebars.
 */
export function AtsPdfDocument({
  resume,
  singlePage = true,
}: {
  resume: TailoredResume;
  singlePage?: boolean;
}) {
  const styles = buildStyles(singlePage);

  const contactItems = [
    resume.location,
    resume.email,
    resume.phone,
    ...(resume.links ?? []),
  ].filter(Boolean);

  return (
    <Document
      title={`${resume.candidateName || "Candidate"} Resume`}
      author={resume.candidateName || "SignalATS"}
      subject="ATS-Compliant Tailored Resume"
    >
      <Page size="LETTER" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.name}>{resume.candidateName || "Candidate Name"}</Text>
          {contactItems.length > 0 && (
            <Text style={styles.contactLine}>{contactItems.join("  |  ")}</Text>
          )}
        </View>

        {/* Summary */}
        {resume.summary && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>SUMMARY</Text>
            <Text style={styles.paragraph}>{resume.summary}</Text>
          </View>
        )}

        {/* Skills */}
        {(resume.technicalSkills.length > 0 || (resume.softSkills?.length ?? 0) > 0) && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>SKILLS</Text>
            {resume.technicalSkills.length > 0 && (
              <Text style={styles.skillsText}>
                <Text style={styles.skillsLabel}>Technical: </Text>
                {resume.technicalSkills.join(", ")}
              </Text>
            )}
            {(resume.softSkills?.length ?? 0) > 0 && (
              <Text style={styles.skillsText}>
                <Text style={styles.skillsLabel}>Core Strengths: </Text>
                {resume.softSkills.join(", ")}
              </Text>
            )}
          </View>
        )}

        {/* Experience */}
        {resume.experience.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>EXPERIENCE</Text>
            {resume.experience.map((exp, idx) => (
              <View key={`${exp.company}-${idx}`} style={styles.entryBlock}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryTitle}>{exp.role}</Text>
                  <Text style={styles.entryMeta}>
                    {exp.duration || (exp.durationMonths ? `${exp.durationMonths} months` : "")}
                  </Text>
                </View>
                <Text style={styles.entrySub}>{exp.company}</Text>
                {exp.highlights.map((bullet, bIdx) => (
                  <View key={bIdx} style={styles.bulletRow}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Projects */}
        {resume.projects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>PROJECTS</Text>
            {resume.projects.map((proj, idx) => (
              <View key={`${proj.name}-${idx}`} style={styles.entryBlock}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryTitle}>{proj.name}</Text>
                  {proj.technologies.length > 0 && (
                    <Text style={styles.entryMeta}>{proj.technologies.join(", ")}</Text>
                  )}
                </View>
                <Text style={styles.paragraph}>{proj.summary}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {resume.education.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>EDUCATION</Text>
            {resume.education.map((edu, idx) => (
              <View key={`${edu.degree}-${idx}`} style={styles.entryBlock}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryTitle}>
                    {edu.degree}
                    {edu.field ? ` in ${edu.field}` : ""}
                  </Text>
                  <Text style={styles.entryMeta}>{edu.year || ""}</Text>
                </View>
                {edu.institution && <Text style={styles.entrySub}>{edu.institution}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {(resume.certifications?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>CERTIFICATIONS</Text>
            <Text style={styles.paragraph}>{resume.certifications.join("  •  ")}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}
