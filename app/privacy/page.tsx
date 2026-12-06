import Link from "next/link"
import { ArrowRight } from "lucide-react"

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-[#090a10] text-[#f4f4f6] py-14 px-4 sm:px-6">
      <article className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-white/[0.08] pb-6">
          <p className="text-xs font-mono text-zinc-500">
            Last updated: December 06, 2026
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-400">
            Aligned with India DPDP Act 2023 &amp; EU GDPR data minimization.
          </p>
        </header>

        <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-[12px] bg-[#111216]">
          <section id="retention" className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              1. Zero Raw-Image Retention
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Images submitted to AI Bit Changer (
              <code className="font-mono text-zinc-200">
                /api/v1/apps/&lt;slug&gt;/encode
              </code>
              ) or Checker (
              <code className="font-mono text-zinc-200">/api/v1/verify</code>)
              are processed in volatile memory and discarded immediately after
              encoding or extraction. Pixig never stores uploaded images on disk
              or trains models on your assets.
            </p>
          </section>

          <section className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              2. Provenance Ledger Storage
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Pixig persists only non-reversible lookup metadata in Neon
              PostgreSQL: the 48-bit soft-binding hex key, 64-bit perceptual
              difference hash (dHash), origin classification, registered model
              name, UTC timestamp, and tenant identifier.
            </p>
          </section>

          <section className="p-6 space-y-2">
            <h2 className="text-sm font-medium text-white">
              3. Developer Account Information
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              For registered apps, we store work email, salted PBKDF2-SHA256
              password hashes, plan tier, and rolling usage counters (
              <code className="font-mono text-zinc-200">used_count</code>,{" "}
              <code className="font-mono text-zinc-200">cycle_reset_at</code>).
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/terms"
            className="inline-flex items-center h-9 px-4 rounded-[8px] border border-white/[0.08] bg-[#1a1a1c] text-xs font-medium text-zinc-200 hover:bg-[#232328]"
          >
            Terms of Service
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
