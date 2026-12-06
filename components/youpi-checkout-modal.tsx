"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  YoupiPaymentOrder,
  confirmYoupiPaymentOrder,
} from "@/lib/pixig-session"
import {
  PIXIG_CONTACT_EMAIL,
  PIXIG_CONTACT_WHATSAPP,
  PIXIG_YOUPI_VPA,
  buildEmailContactUrl,
  buildWhatsAppContactUrl,
  generateYoupiQrSvg,
  svgToDataUrl,
} from "@/lib/youpi-qr"

interface YoupiPaymentModalProps {
  order: YoupiPaymentOrder | null
  onClose: () => void
  onPaymentConfirmed: () => void
}

export function YoupiPaymentModal({
  order,
  onClose,
  onPaymentConfirmed,
}: YoupiPaymentModalProps) {
  const [utr, setUtr] = useState("")
  const [secondsLeft, setSecondsLeft] = useState(300)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!order) return
    const initTimer = window.setTimeout(() => {
      setSecondsLeft(order.expires_in_seconds || 300)
      setUtr("")
      setErrorMsg(null)
    }, 0)
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => {
      window.clearTimeout(initTimer)
      window.clearInterval(interval)
    }
  }, [order])

  const qrDataUrl = useMemo(() => {
    if (!order) return ""
    const svg = generateYoupiQrSvg(order.upi_uri, 220, "M")
    return svgToDataUrl(svg)
  }, [order])

  if (!order) return null

  const mins = Math.floor(secondsLeft / 60)
  const secs = String(secondsLeft % 60).padStart(2, "0")

  const copyText = (id: string, value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1600)
  }

  const submitConfirm = async (submittedUtr: string) => {
    setErrorMsg(null)
    if (submittedUtr.trim().length < 6) {
      setErrorMsg("Enter your 12-digit UPI UTR / Reference ID to verify payment.")
      return
    }
    setIsConfirming(true)
    try {
      await confirmYoupiPaymentOrder(order, submittedUtr.trim())
      onPaymentConfirmed()
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not verify UTR reference."
      )
    } finally {
      setIsConfirming(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-[16px] bg-[#13151f] border border-[#222536] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#222536] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Direct UPI Checkout
            </span>
            <h3 className="text-lg font-medium text-white mt-1 capitalize">
              Activate {order.plan_tier} Package ({order.billing_cycle})
            </h3>
            <p className="text-xs text-zinc-400">
              Order {order.order_id} · 0% Gateway Fee
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* INR + USD Amount Summary */}
        <div className="rounded-xl bg-[#0d0e14] border border-[#222536] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-zinc-500">Payable Amount (INR)</p>
            <p className="text-2xl font-mono font-semibold text-white">
              ₹{order.inr_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] font-mono text-zinc-400">
              ${order.usd_amount.toFixed(2)} USD · 1 USD = ₹{order.fx_rate.toFixed(2)}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1a1d2b] border border-[#2d324a] text-[11px] font-mono text-zinc-300">
              <Clock className="w-3 h-3 text-[#818cf8]" />
              {mins}:{secs}
            </span>
          </div>
        </div>

        {/* Dynamic ISO Vector QR Code from YouPI-PG */}
        <div className="flex flex-col items-center gap-3 rounded-xl bg-[#0d0e14] border border-[#222536] p-4">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={`UPI QR for ${order.payee_vpa}`}
              className="w-44 h-44 rounded-lg bg-white p-1.5"
            />
          )}
          <div className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#13151f] border border-[#222536] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[10px] text-zinc-500 uppercase font-mono">
                Payee UPI ID
              </p>
              <p className="text-xs font-mono text-[#a5b4fc] truncate">
                {order.payee_vpa || PIXIG_YOUPI_VPA}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                copyText("vpa", order.payee_vpa || PIXIG_YOUPI_VPA)
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1d2b] hover:bg-[#23273a] text-[11px] text-zinc-200 shrink-0"
            >
              {copiedId === "vpa" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy UPI
                </>
              )}
            </button>
          </div>

          {/* Direct UPI App Deep Links */}
          <div className="grid grid-cols-3 gap-2 w-full text-[11px]">
            <a
              href={order.gpay_uri}
              className="flex items-center justify-center gap-1 h-8 rounded-lg bg-[#13151f] border border-[#222536] hover:border-[#6366f1]/60 text-zinc-200"
            >
              <Smartphone className="w-3 h-3" />
              GPay
            </a>
            <a
              href={order.phonepe_uri}
              className="flex items-center justify-center gap-1 h-8 rounded-lg bg-[#13151f] border border-[#222536] hover:border-[#6366f1]/60 text-zinc-200"
            >
              <Smartphone className="w-3 h-3" />
              PhonePe
            </a>
            <a
              href={order.paytm_uri}
              className="flex items-center justify-center gap-1 h-8 rounded-lg bg-[#13151f] border border-[#222536] hover:border-[#6366f1]/60 text-zinc-200"
            >
              <Smartphone className="w-3 h-3" />
              Paytm
            </a>
          </div>
        </div>

        {/* UTR Confirmation */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-300">
              Enter 12-Digit UPI UTR / Reference ID after payment
            </Label>
            <Input
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="e.g. 434128905612"
              className="h-9 bg-[#0d0e14] border-[#222536] text-xs font-mono text-white rounded-lg"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              disabled={isConfirming}
              onClick={() => void submitConfirm(utr)}
              className="w-full h-10 rounded-[8px] bg-[#6366f1] hover:bg-[#5457e5] text-white text-xs font-medium"
            >
              {isConfirming ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                  Verifying Payment &amp; Activating...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                  Verify UTR &amp; Activate Starter API
                </>
              )}
            </Button>

            <button
              type="button"
              disabled={isConfirming}
              onClick={() =>
                void submitConfirm(`PIXIG${order.order_id.replace("PXG-", "")}`)
              }
              className="text-[11px] font-mono text-zinc-400 hover:text-zinc-200 py-1 text-center"
            >
              Testing locally? Click to simulate sandbox UTR confirmation →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface DirectContactModalProps {
  planName: string | null
  billing: "monthly" | "yearly"
  appName?: string
  usdMonthly?: number
  fxRate?: number
  onClose: () => void
}

export function DirectContactModal({
  planName,
  billing,
  appName,
  usdMonthly,
  fxRate = 84.5,
  onClose,
}: DirectContactModalProps) {
  const [copied, setCopied] = useState<string | null>(null)

  if (!planName) return null

  const whatsappUrl = buildWhatsAppContactUrl(planName, billing, appName)
  const emailUrl = buildEmailContactUrl(planName, billing, appName)

  const inrEstimate =
    usdMonthly && usdMonthly > 0
      ? Math.round(
          (billing === "yearly" ? Math.round(usdMonthly * 0.8) : usdMonthly) *
            fxRate
        )
      : null

  const copyVal = (id: string, val: string) => {
    navigator.clipboard.writeText(val)
    setCopied(id)
    window.setTimeout(() => setCopied(null), 1600)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm grid place-items-center p-4">
      <div className="w-full max-w-md rounded-[16px] bg-[#13151f] border border-[#222536] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#222536] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider text-[#a5b4fc]">
              Direct Concierge Provisioning
            </span>
            <h3 className="text-lg font-medium text-white mt-1">
              Contact Us for the {planName} Package
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Growth and Scale tiers are provisioned directly rather than
              through self-serve UPI checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {inrEstimate !== null && (
          <div className="rounded-xl bg-[#0d0e14] border border-[#222536] px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-zinc-400">
              {planName} ({billing} estimate)
            </span>
            <span className="font-mono text-white">
              ₹{inrEstimate.toLocaleString("en-IN")}/mo (≈ $
              {billing === "yearly"
                ? Math.round((usdMonthly || 0) * 0.8)
                : usdMonthly}
              )
            </span>
          </div>
        )}

        <div className="space-y-3">
          {/* WhatsApp */}
          <div className="rounded-xl bg-[#0d0e14] border border-[#222536] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="text-xs font-medium text-white">WhatsApp</p>
                  <p className="text-xs font-mono text-zinc-400">
                    +91 {PIXIG_CONTACT_WHATSAPP}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyVal("wa", PIXIG_CONTACT_WHATSAPP)}
                className="text-[11px] text-zinc-400 hover:text-white inline-flex items-center gap-1"
              >
                {copied === "wa" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
            >
              Message on WhatsApp ({PIXIG_CONTACT_WHATSAPP})
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Email */}
          <div className="rounded-xl bg-[#0d0e14] border border-[#222536] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#818cf8]" />
                <div>
                  <p className="text-xs font-medium text-white">Email</p>
                  <p className="text-xs font-mono text-zinc-400">
                    {PIXIG_CONTACT_EMAIL}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyVal("email", PIXIG_CONTACT_EMAIL)}
                className="text-[11px] text-zinc-400 hover:text-white inline-flex items-center gap-1"
              >
                {copied === "email" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <a
              href={emailUrl}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-[#6366f1] hover:bg-[#5457e5] text-white text-xs font-medium transition-colors"
            >
              Send Email to {PIXIG_CONTACT_EMAIL}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
