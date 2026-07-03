import Link from "next/link";
import { HomeBackground } from "@/components/home/HomeBackground";
import { HomeHero } from "@/components/home/HomeHero";
import { KbPickerPromo } from "@/components/home/KbPickerPromo";
import { SubjectCard } from "@/components/home/SubjectCard";

export default function HomePage() {
  return (
    <>
      <HomeBackground />
      <main className="relative mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-10 px-6 py-12 sm:px-8 sm:py-16">
        <HomeHero />

        <section className="space-y-4">
          <h2 className="home-enter home-enter-delay-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
            Choose a subject
          </h2>
          <div className="home-enter home-enter-delay-4 grid gap-4 sm:grid-cols-2">
            <SubjectCard
              mode="math"
              title="Math"
              description="Exemplar-driven generation from NCERT chapters"
              cta="Generate math questions"
              href="/teacher/generate"
            />
            <SubjectCard
              mode="physics"
              title="Physics"
              description="Multi-agent validated problems for JEE-style practice"
              cta="Generate physics questions"
              href="/teacher/physics/generate"
            />
          </div>
        </section>

        <KbPickerPromo />

        <footer className="home-enter home-enter-delay-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-slate-500">
          <Link
            href="/teacher/review"
            className="font-medium transition hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 rounded"
          >
            Math review
          </Link>
          <span aria-hidden className="text-slate-300">
            ·
          </span>
          <Link
            href="/teacher/physics/review"
            className="font-medium transition hover:text-physics focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-physics/40 focus-visible:ring-offset-2 rounded"
          >
            Physics review
          </Link>
        </footer>
      </main>
    </>
  );
}
