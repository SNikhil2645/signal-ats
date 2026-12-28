import { ArchitectureGrid } from "@/components/landing/architecture-grid";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { SampleShowcase } from "@/components/landing/sample-showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <SampleShowcase />
      <ArchitectureGrid />
    </>
  );
}
