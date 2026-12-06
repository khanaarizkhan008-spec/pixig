import { HowItWorksSection } from "@/components/how-it-works-section"
import WorkWallHero from "@/components/ui/work-wall-hero"

export default function HomePage() {
  return (
    <main className="flex-1 bg-[#090a10] text-[#f4f4f6]">
      <WorkWallHero
        brand="Pixig"
        eyebrow="PIXIG • 100-BIT PIXEL PROVENANCE ENGINE"
        title={["Pixig: Every pixel", "carries its true origin."]}
        body="Embed an imperceptible 100-bit binary signature directly into AI-generated images so provenance survives WhatsApp compression, re-uploads, and mobile screenshots."
        prompts={[
          "Sign in to unlock your unique Pixig endpoint…",
          "Embed a 100-bit signature into Flux output…",
          "Verify a compressed WhatsApp screenshot…",
        ]}
        ctaHref="/engine"
        registerHref="/register"
        howItWorksHref="#how-it-works"
        background="#090a10"
        ink="#f4f4f6"
        accent="#6366f1"
        height="100svh"
      />
      <HowItWorksSection />
    </main>
  )
}
