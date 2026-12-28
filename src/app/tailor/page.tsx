import type { Metadata } from "next";
import { TailorStudio } from "@/components/tailor/tailor-studio";

export const metadata: Metadata = {
  title: "Tailor & Export Resume",
  description:
    "Review truthful before/after resume edits, confirm missing keywords explicitly, preview your single-page ATS sheet, and export a real selectable vector PDF.",
};

export default function TailorPage() {
  return <TailorStudio />;
}
