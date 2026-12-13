import type { Metadata } from "next";
import { MotionProvider } from "@/components/landing/motion-provider";
import { LandingHeader } from "@/components/landing/landing-header";
import { HeroSection } from "@/components/landing/hero-section";
import { OverviewSection } from "@/components/landing/overview-section";
import { ChecklistSection } from "@/components/landing/checklist-section";
import { LandingFooter } from "@/components/landing/landing-footer";

export const metadata: Metadata = {
  title: {
    absolute: "Pandu: Cari & Urus Beasiswa Mahasiswa Indonesia",
  },
  description:
    "Temukan beasiswa sesuai profil kuliahmu, rapikan berkas pendaftaran, dan pantau tenggat waktu dari satu tempat.",
};

export default function HomePage() {
  return (
    <MotionProvider>
      <div className="pandu-canvas relative flex min-h-screen flex-col text-[#EEF1F6]">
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
