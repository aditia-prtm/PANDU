import { MotionProvider } from "@/components/landing/motion-provider";
import { LandingHeader } from "@/components/landing/landing-header";
import { HeroSection } from "@/components/landing/hero-section";
import { OverviewSection } from "@/components/landing/overview-section";
import { ChecklistSection } from "@/components/landing/checklist-section";
import { LandingFooter } from "@/components/landing/landing-footer";

export default function HomePage() {
  return (
    <MotionProvider>
      <div
        className="relative flex min-h-screen flex-col text-[#EEF1F6]"
        style={{
          backgroundColor: "#050B16",
          backgroundImage: [
            "radial-gradient(ellipse 85% 55% at 50% -10%, rgba(143, 180, 227, 0.22), rgba(22, 41, 74, 0.35) 45%, transparent 78%)",
            "radial-gradient(ellipse 60% 45% at 85% 65%, rgba(22, 41, 74, 0.48), transparent 72%)",
            "radial-gradient(ellipse 55% 40% at 15% 85%, rgba(12, 27, 51, 0.65), transparent 75%)",
            "linear-gradient(180deg, #0C1B33 0%, #071122 52%, #040812 100%)",
          ].join(", "),
        }}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#8FB4E3] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-[#0C1B33] focus:outline-none focus:ring-2 focus:ring-[#EEF1F6]"
        >
          Langsung ke konten utama
        </a>

        <LandingHeader />

        <main id="main-content" className="flex-1 overflow-x-clip">
          <HeroSection />
          <OverviewSection />
          <ChecklistSection />
        </main>

        <LandingFooter />
      </div>
    </MotionProvider>
  );
}
