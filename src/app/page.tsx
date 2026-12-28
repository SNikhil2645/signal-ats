import { IntakeColumn } from "@/components/overview/intake-column";
import { ScoreMatrixHub } from "@/components/overview/score-matrix-hub";
import { TailoringStudioCard } from "@/components/overview/tailoring-studio-card";
import { WeightMixer } from "@/components/overview/weight-mixer";

export default function HomePage() {
  return (
    <section className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5 sm:py-8">
      <div className="grid items-start gap-5 lg:grid-cols-2 xl:grid-cols-[0.95fr_1.15fr_0.9fr]">
        {/* Left Column — Hero & Document Intake */}
        <IntakeColumn />

        {/* Center Column — Score Matrix Hub + Tailoring Studio */}
        <div className="flex flex-col gap-5">
          <ScoreMatrixHub />
          <TailoringStudioCard />
        </div>

        {/* Right Column — Live Weight & Rubric Mixer */}
        <div className="lg:col-span-2 xl:col-span-1">
          <WeightMixer />
        </div>
      </div>
    </section>
  );
}
