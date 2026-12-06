"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Loader2 } from "lucide-react"
import { OnboardingStepper } from "@/components/onboarding-stepper"
import InkOrbitPricing, {
  InkPlan,
} from "@/components/ui/ink-orbit-pricing"
import {
  DirectContactModal,
  YoupiPaymentModal,
} from "@/components/youpi-checkout-modal"
import {
  PlanTier,
  RegisteredApp,
  YoupiPaymentOrder,
  createYoupiPaymentOrder,
  fetchUsdInrRate,
  getActiveApp,
  getPixigSession,
  normalizePlanTier,
} from "@/lib/pixig-session"

const ONBOARDING_PLANS: InkPlan[] = [
  {
    name: "Free",
    description:
      "For solo builders testing Pixig SDKs, ComfyUI nodes, and Sample Pixig AI.",
    price: 0,
    features: [
      "20 watermarked images / day (resets every 24h)",
      "Unlimited public Checker verifications",
      "100-bit BCH-protected pixel signature",
      "5 MB max image size • instant Free activation",
    ],
    cta: "Activate Free Plan",
  },
  {
    name: "Starter",
    description:
      "For indie Flux wrappers and early-stage AI apps paying via zero-fee UPI.",
    price: 19,
    features: [
      "5,000 watermarked images / month",
      "3 registered AI app endpoints",
      "India IT Rules 2026 & EU AI Act Art 50 stamps",
      "Pay via UPI (8148050925@ptyes)",
    ],
    cta: "Pay via UPI",
  },
  {
    name: "Growth",
    description:
      "For AI portrait studios, ad tools, and platforms needing direct concierge onboarding.",
    price: 79,
    featured: true,
    badge: "Most popular",
    features: [
      "30,000 watermarked images / month",
      "White-label Checker verification badge",
      "<45 ms priority encoding + audit export",
      "Contact via WhatsApp (8148050925) or Email",
    ],
    cta: "Contact via WhatsApp / Email",
  },
  {
    name: "Scale",
    description:
      "For high-volume UGC networks, newsrooms, and enterprise media pipelines.",
    price: null,
    features: [
      "150,000+ images / month",
      "Unlimited AI app endpoints & team seats",
      "Dedicated VPC deployment & custom SLA",
      "Contact via WhatsApp (8148050925) or Email",
    ],
    cta: "Contact via WhatsApp / Email",
  },
]

function WelcomePageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryAppSlug = searchParams.get("app")

  const [activeApp, setActiveApp] = useState<RegisteredApp | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [activatingPlan, setActivatingPlan] = useState<string | null>(null)
  const [fxRate, setFxRate] = useState<number>(84.5)
  const [paymentOrder, setPaymentOrder] = useState<YoupiPaymentOrder | null>(
    null
  )
  const [contactInquiry, setContactInquiry] = useState<{
    planName: string
    billing: "monthly" | "yearly"
    usdMonthly?: number
  } | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      const session = getPixigSession()
      const stored = getActiveApp()
      if (!session && !stored) {
        router.replace("/register")
        return
      }
      setActiveApp(stored)
      setIsReady(true)
      void fetchUsdInrRate().then(({ rate }) => setFxRate(rate))
    }, 0)
    return () => window.clearTimeout(t)
  }, [router])

  const handleSelectPlan = async (
    planName: string,
    billing: "monthly" | "yearly"
  ) => {
    if (!activeApp) return
    setErrorMessage(null)
    const tier: PlanTier = normalizePlanTier(planName)

    if (tier === "growth" || tier === "scale") {
      setContactInquiry({
        planName,
        billing,
        usdMonthly: tier === "growth" ? 79 : undefined,
      })
      return
    }

    setActivatingPlan(planName)
    try {
      const order = await createYoupiPaymentOrder(
        queryAppSlug || activeApp.app_slug,
        tier,
        billing,
        fxRate
      )
      if (order.status === "PAID") {
        router.push("/endpoint?revealed=true")
      } else {
        setPaymentOrder(order)
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not initiate payment."
      )
    } finally {
      setActivatingPlan(null)
    }
  }

  if (!isReady || !activeApp) {
    return (
      <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-16 px-4 grid place-items-center">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin text-[#6366f1]" />
          Loading your Pixig workspace...
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <OnboardingStepper
          currentStep={2}
          subtitle="Welcome & Package Selection"
          hasSession={true}
        />

        {/* Personalized Welcome Hero Banner */}
        <div className="rounded-[14px] bg-[#13151f] border border-[#222536] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#6366f1]/15 border border-[#6366f1]/40 text-[11px] font-mono text-[#a5b4fc] uppercase tracking-wider">
              ACCOUNT CREATED • STEP 2 OF 3
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
              Welcome to Pixig, {activeApp.app_name}.
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Your AI tool is registered as{" "}
              <span className="text-zinc-200">{activeApp.tool_category}</span> (
              <span className="text-zinc-200">{activeApp.model_engine}</span>).
              Activate <strong className="text-white">Free</strong> or pay for{" "}
              <strong className="text-white">Starter</strong> via UPI (INR
              converter included), or contact us directly for Growth &amp; Scale.
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <span className="text-[11px] font-mono text-zinc-500">
              Tenant ID #{activeApp.tenant_code} · /{activeApp.app_slug}
            </span>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Step 1
            </Link>
          </div>
        </div>

        {activatingPlan && (
          <div className="rounded-lg bg-[#6366f1]/15 border border-[#6366f1]/40 px-4 py-2.5 flex items-center gap-2 text-xs text-white">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#818cf8]" />
            Initiating UPI checkout session for {activatingPlan}...
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 px-4 py-2.5 text-xs text-rose-300">
            {errorMessage}
          </div>
        )}

        <InkOrbitPricing
          theme="dark"
          tag="Step 2 • Package & INR Pricing"
          title={"Choose your *encoding*\nquota"}
          subtitle="Free & Starter activate via direct UPI (8148050925@ptyes). Growth & Scale are provisioned directly via WhatsApp or Email."
          yearlyDiscount={0.2}
          currency="$"
          defaultCurrencyMode="INR"
          fxRate={fxRate}
          showInrConverter={true}
          plans={ONBOARDING_PLANS}
          onSelectPlan={handleSelectPlan}
        />
      </div>

      <YoupiPaymentModal
        order={paymentOrder}
        onClose={() => setPaymentOrder(null)}
        onPaymentConfirmed={() => {
          setPaymentOrder(null)
          router.push("/endpoint?revealed=true")
        }}
      />

      <DirectContactModal
        planName={contactInquiry?.planName || null}
        billing={contactInquiry?.billing || "monthly"}
        appName={activeApp.app_name}
        usdMonthly={contactInquiry?.usdMonthly}
        fxRate={fxRate}
        onClose={() => setContactInquiry(null)}
      />
    </main>
  )
}

export default function WelcomePage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6" />
      }
    >
      <WelcomePageContent />
    </Suspense>
  )
}
