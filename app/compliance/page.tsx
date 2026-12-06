import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"

const FRAMEWORKS = [
  {
    name: "India IT Amendment Rules 2026",
    region: "India (MeitY)",
    summary:
      "Requires synthetic visual media platforms to attach a permanent, machine-readable unique identifier alongside public verification.",
    points: [
      "Encodes 12-bit Tenant ID + 48-bit lookup key directly into pixels.",
      "Public Checker recovers origin across WhatsApp JPEG Q=62 forwards.",
    ],
  },
  {
    name: "EU AI Act — Article 50",
    region: "European Union",
    summary:
      "Mandates generative AI providers mark synthetic outputs in a machine-readable format detectable as artificially generated.",
    points: [
      "Spatial luminance modulation persists when C2PA/EXIF headers are stripped.",
      "Neon PostgreSQL ledger stores model engine, origin flag, and UTC timestamp.",
    ],
  },
  {
    name: "California SB 942",
    region: "United States",
    summary:
      "Requires latent disclosures in generated images paired with a free, publicly accessible AI detection tool.",
    points: [
      "Imperceptible ~43.8 dB PSNR watermark satisfies latent marking requirements.",
      "Hosted Checker UI and /api/v1/verify provide free public verification.",
    ],
  },
]

export default function CompliancePage() {
  return (
    <main className="flex-1 bg-[#090a10] text-[#f4f4f6] py-14 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="max-w-2xl space-y-3">
          <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
            Regulatory Attestation
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
            Compliance built into the pixel matrix.
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Pixig pairs 100-bit pixel watermarking with free public verification
            so AI apps meet global synthetic-media rules even after metadata is
            stripped.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08] rounded-[12px] overflow-hidden">
          {FRAMEWORKS.map((fw) => (
            <section
              key={fw.name}
              className="bg-[#111216] p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <span className="text-[11px] font-mono text-zinc-500">
                  {fw.region}
                </span>
                <h2 className="font-serif text-2xl font-normal text-white">
                  {fw.name}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {fw.summary}
                </p>
              </div>

              <ul className="space-y-2 pt-4 border-t border-white/[0.06]">
                {fw.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2 text-xs text-zinc-300"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-xs sm:text-sm font-medium text-white"
          >
            Get API Endpoint <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/engine?tab=checker"
            className="inline-flex items-center h-10 px-5 rounded-[8px] border border-white/[0.08] bg-[#1a1a1c] hover:bg-[#232328] text-xs sm:text-sm font-medium text-zinc-200"
          >
            Test Checker
          </Link>
        </div>
      </div>
    </main>
  )
}
