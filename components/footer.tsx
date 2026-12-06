import Link from "next/link"

export function Footer() {
  return (
    <footer className="bg-[#090a10] border-t border-white/[0.08] text-zinc-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="bg-[#6366f1] text-white font-semibold rounded-lg w-7 h-7 grid place-items-center text-xs">
                P
              </span>
              <span className="text-sm font-medium tracking-tight text-white">
                Pixig
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-zinc-500 max-w-xs">
              Visual provenance and 100-bit pixel-signature ledger for AI
              applications.
            </p>
            <p className="inline-flex items-center gap-2 text-[11px] font-mono text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              All Systems Operational · 99.98%
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-medium text-white">Product</h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link
                  href="/engine?tab=changer"
                  className="hover:text-white transition-colors"
                >
                  AI Bit Changer
                </Link>
              </li>
              <li>
                <Link
                  href="/engine?tab=checker"
                  className="hover:text-white transition-colors"
                >
                  Forensic Checker
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="hover:text-white transition-colors"
                >
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-medium text-white">Developers</h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link
                  href="/register"
                  className="hover:text-white transition-colors"
                >
                  Get API Endpoint
                </Link>
              </li>
              <li>
                <Link
                  href="/register?mode=signin"
                  className="hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing#faq"
                  className="hover:text-white transition-colors"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/compliance"
                  className="hover:text-white transition-colors"
                >
                  Regulatory Compliance
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-medium text-white">Legal</h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-white transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy#retention"
                  className="hover:text-white transition-colors"
                >
                  Data Retention
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
          <span>© 2026 Pixig. All rights reserved.</span>
          <span className="font-mono">
            India IT Rules 2026 · EU AI Act Art 50 · CA SB 942
          </span>
        </div>
      </div>
    </footer>
  )
}
