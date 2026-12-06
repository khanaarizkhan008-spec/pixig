import Link from "next/link"
import { ArrowRight } from "lucide-react"

export default function TermsPage() {
  return (
    <main className="flex-1 bg-[#090a10] text-[#f4f4f6] py-14 px-4 sm:px-6">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-white/[0.08] pb-6">
          <p className="text-xs font-mono text-zinc-500">
            Effective: December 06, 2026
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
            Terms of Service
          </h1>
          <p className="text-sm text-zinc-400">
            API authentication, plan quotas, and acceptable use.
          </p>
        </header>

        <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-[12px] bg-[#111216]">
          <section className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              1. Authenticated API Access
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Encoding endpoints require a registered account and valid{" "}
              <code className="font-mono text-zinc-200">
                Authorization: Bearer
              </code>{" "}
              secret key. You are responsible for securing your API keys.
            </p>
          </section>

          <section className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              2. Quotas &amp; Rate Limits
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Free accounts include 20 watermarked images per 24-hour window (5
              MB max, 5 req/min). Paid plans reset every 30 days (Starter
              5,000/mo, Growth 30,000/mo, Scale 150,000+/mo). Requests exceeding
              quota return HTTP 429 until reset or upgrade.
            </p>
          </section>

          <section className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              3. Prohibited Conduct
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              You may not strip provenance signatures to deceive viewers,
              mislabel synthetic outputs as verified hardware captures, or
              impersonate third-party publishers.
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/pricing"
            className="inline-flex items-center h-9 px-4 rounded-[8px] border border-white/[0.08] bg-[#1a1a1c] text-xs font-medium text-zinc-200 hover:bg-[#232328]"
          >
            Pricing &amp; Quotas
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-xs font-medium text-white"
          >
            Get API Endpoint <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </article>
    </main>
  )
}
