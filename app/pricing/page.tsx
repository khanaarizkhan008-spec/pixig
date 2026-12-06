"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Mail, MessageCircle } from "lucide-react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import InkOrbitPricing, {
  PIXIG_PLANS,
} from "@/components/ui/ink-orbit-pricing"
import {
  DirectContactModal,
  YoupiPaymentModal,
} from "@/components/youpi-checkout-modal"
import {
  RegisteredApp,
  YoupiPaymentOrder,
  createYoupiPaymentOrder,
  fetchUsdInrRate,
  getActiveApp,
  normalizePlanTier,
} from "@/lib/pixig-session"
import {
  PIXIG_CONTACT_EMAIL,
  PIXIG_CONTACT_WHATSAPP,
  buildEmailContactUrl,
  buildWhatsAppContactUrl,
} from "@/lib/youpi-qr"

const FAQ_ITEMS = [
  {
    q: "How does UPI payment work for Free & Starter plans?",
    a: "Free activates immediately at ₹0 with 20 images/day. Starter supports direct UPI checkout (8148050925@ptyes) with zero extra fees—scan the dynamic INR QR or pay via GPay/PhonePe/Paytm and enter your UTR to unlock 5,000 images/month.",
  },
  {
    q: "How do we activate Growth or Scale packages?",
    a: "Growth and Scale tiers are provisioned directly by our team for custom compliance and volume onboarding. Contact us via WhatsApp (8148050925) or email khanaarizkhan008@gmail.com.",
  },
  {
    q: "Is the Checker (/verify) free to use?",
    a: "Yes. Public verification in the Checker tab and POST /api/v1/verify is free (subject to a 60 req/min IP anti-scraping guard) so anyone on WhatsApp or social media can verify origin.",
  },
  {
    q: "Will Pixig's binary signature survive WhatsApp compression and phone screenshots?",
    a: "Yes. Pixig embeds its 100-bit BCH-protected signature across redundant 8×8 spatial luminance blocks, recovering ~94.8%+ of bits across JPEG Q=62 and 4% edge-cropped screenshots.",
  },
  {
    q: "How does Pixig help with India IT Rules 2026 & EU AI Act Article 50?",
    a: "Both regulations mandate synthetic media generators attach a persistent, machine-readable unique identifier alongside public detection. Pixig embeds the permanent 100-bit lookup ID and pairs it with a hosted Checker.",
  },
]

export default function PricingPage() {
  const router = useRouter()
  const [fxRate, setFxRate] = useState<number>(84.5)
  const [activeApp, setActiveApp] = useState<RegisteredApp | null>(null)
  const [paymentOrder, setPaymentOrder] = useState<YoupiPaymentOrder | null>(
    null
  )
  const [contactInquiry, setContactInquiry] = useState<{
    planName: string
    billing: "monthly" | "yearly"
    usdMonthly?: number
  } | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setActiveApp(getActiveApp())
      void fetchUsdInrRate().then(({ rate }) => setFxRate(rate))
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const handleSelectPlan = async (
    planName: string,
    billing: "monthly" | "yearly"
  ) => {
    const tier = normalizePlanTier(planName)

    if (tier === "growth" || tier === "scale") {
      setContactInquiry({
        planName,
        billing,
        usdMonthly: tier === "growth" ? 79 : undefined,
      })
      return
    }

    if (!activeApp) {
      router.push(`/register?plan=${encodeURIComponent(tier)}&billing=${billing}`)
      return
    }

    const order = await createYoupiPaymentOrder(
      activeApp.app_slug,
      tier,
      billing,
      fxRate
    )
    if (order.status === "PAID") {
      router.push("/endpoint?revealed=true")
    } else {
      setPaymentOrder(order)
    }
  }

  return (
    <main className="flex-1 bg-[#090a10] text-[#f4f4f6]">
      <InkOrbitPricing
        theme="dark"
        tag="Pricing • INR & USD"
        title={"Simple, *Transparent*\nPricing"}
        subtitle="Free & Starter activate directly via UPI (8148050925@ptyes). Contact us directly for Growth & Scale."
        yearlyDiscount={0.2}
        currency="$"
        defaultCurrencyMode="INR"
        fxRate={fxRate}
        showInrConverter={true}
        plans={PIXIG_PLANS}
        onSelectPlan={handleSelectPlan}
      />

      <section
        id="faq"
        className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-8"
      >
        <div className="space-y-2">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-zinc-400">
            INR conversion, UPI checkout, and direct enterprise onboarding.
          </p>
        </div>

        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] px-6 py-2">
          <Accordion className="w-full divide-y divide-white/[0.06]">
            {FAQ_ITEMS.map((item, idx) => (
              <AccordionItem
                key={item.q}
                value={`faq-${idx}`}
                className="border-white/[0.06]"
              >
                <AccordionTrigger className="py-4 text-left text-sm font-medium text-white hover:no-underline hover:text-zinc-300">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-xs sm:text-sm text-zinc-400 leading-relaxed pb-4">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-white">
              Need Growth (30k/mo) or Scale (150k+/mo)?
            </h3>
            <p className="text-xs text-zinc-400">
              Contact directly via WhatsApp (+91 {PIXIG_CONTACT_WHATSAPP}) or{" "}
              {PIXIG_CONTACT_EMAIL}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={buildWhatsAppContactUrl(
                "Growth / Scale",
                "monthly",
                activeApp?.app_name
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp {PIXIG_CONTACT_WHATSAPP}
            </a>
            <a
              href={buildEmailContactUrl(
                "Growth / Scale",
                "monthly",
                activeApp?.app_name
              )}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-xs font-medium text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              Email Us
            </a>
            <Link
              href="/compliance"
              className="inline-flex items-center h-9 px-3 rounded-[8px] border border-white/[0.08] bg-[#1a1a1c] hover:bg-[#232328] text-xs font-medium text-zinc-200 transition-colors"
            >
              Compliance
            </Link>
          </div>
        </div>
      </section>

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
        appName={activeApp?.app_name}
        usdMonthly={contactInquiry?.usdMonthly}
        fxRate={fxRate}
        onClose={() => setContactInquiry(null)}
      />
    </main>
  )
}
