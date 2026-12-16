import { LandingNavbar } from "@/components/landing-seline/navbar"
import { HeroSection } from "@/components/landing-seline/hero"
import {
  AudienceBand,
  CtaSection,
  EvidenceSection,
  FaqSection,
  ProblemSection,
  SolutionSection,
} from "@/components/landing-seline/sections"
import { LandingFooter } from "@/components/landing-seline/footer"

export default function HomePage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <LandingNavbar />
      <main>
        <HeroSection />
        <ProblemSection />
        <SolutionSection />
        <AudienceBand />
        <EvidenceSection />
        <FaqSection />
        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  )
}
