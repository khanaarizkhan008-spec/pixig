"use client"

// The pricing section from ink-orbit-saas-template, standalone: a hatched
// page, a monthly/yearly toggle with a sliding pill and a discount chip, and
// plan cards whose prices count to the new number when the period changes.
// The featured plan is inverted and bracketed; a plan can be picked.

import React from "react"
import { ArrowRight, Check } from "lucide-react"

export type InkPlan = {
  name: string
  description: string
  /** Monthly price. `null` shows "Custom". */
  price: number | null
  features: string[]
  cta: string
  featured?: boolean
  badge?: string
}

export type InkOrbitPricingProps = {
  /** `auto` follows prefers-color-scheme. */
  theme?: "light" | "dark" | "auto"
  tag?: string
  /** `*word*` is muted, `\n` breaks the line. */
  title?: string
  subtitle?: string
  plans?: InkPlan[]
  /** 0.2 = 20% off when billed yearly. 0 hides the discount chip. */
  yearlyDiscount?: number
  currency?: string
  defaultCurrencyMode?: "USD" | "INR"
  fxRate?: number
  showInrConverter?: boolean
  defaultBilling?: "monthly" | "yearly"
  onSelectPlan?: (plan: string, billing: "monthly" | "yearly") => void
  className?: string
  style?: React.CSSProperties
}

/* ------------------------------------------------------------------ logic */

function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v))
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return 1 - Math.pow(1 - c, 3)
}

function parseTitle(s: string): { text: string; muted: boolean }[][] {
  return s.split(/\r?\n/).map((line) => {
    const out: { text: string; muted: boolean }[] = []
    line.split("*").forEach((text, i) => {
      if (text) out.push({ text, muted: i % 2 === 1 })
    })
    return out
  })
}

function planPrice(
  monthly: number | null,
  billing: "monthly" | "yearly",
  discount: number
): number | null {
  if (monthly === null) return null
  if (billing === "monthly") return monthly
  return Math.round(monthly * (1 - clamp(discount, 0, 0.95)))
}

function yearlySaving(monthly: number | null, discount: number): number {
  if (monthly === null) return 0
  return monthly * 12 - (planPrice(monthly, "yearly", discount) ?? 0) * 12
}

/* --------------------------------------------------------------- defaults */

export const PIXIG_PLANS: InkPlan[] = [
  {
    name: "Free",
    description:
      "For solo builders testing Pixig SDKs, ComfyUI nodes, and Sample Pixig AI.",
    price: 0,
    features: [
      "20 watermarked images / day (resets every 24h)",
      "Unlimited public Checker verifications",
      "100-bit BCH-protected pixel signature",
      "1 registered AI app endpoint (Instant Sandbox)",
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
      "Unlimited public Checker verifications",
      "3 registered AI app endpoints",
      "India IT Rules 2026 & EU AI Act Art 50 stamps",
      "Direct UPI Checkout (0% transaction fee)",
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
      "10 registered AI app endpoints",
      "Priority <45ms edge encoding + audit export",
      "Provisioned via WhatsApp (8148050925) or Email",
    ],
    cta: "Contact via WhatsApp / Email",
  },
  {
    name: "Scale",
    description:
      "For high-volume UGC networks, newsrooms, and enterprise media pipelines.",
    price: null,
    features: [
      "150,000+ watermarked images / month",
      "Unlimited AI app endpoints & team seats",
      "Dedicated signing keys & webhook events",
      "Custom SLA & on-prem / VPC deployment",
      "Direct onboarding via WhatsApp or Email",
    ],
    cta: "Contact via WhatsApp / Email",
  },
]

/* -------------------------------------------------------------- component */

export default function InkOrbitPricing({
  theme = "dark",
  tag = "Pricing",
  title = "Simple, *Transparent*\nPricing",
  subtitle = "Start free with 20 watermarked images every day. No credit card required.",
  plans = PIXIG_PLANS,
  yearlyDiscount = 0.2,
  currency = "$",
  defaultCurrencyMode = "INR",
  fxRate = 84.5,
  showInrConverter = true,
  defaultBilling = "monthly",
  onSelectPlan,
  className = "",
  style,
}: InkOrbitPricingProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const [dark, setDark] = React.useState(theme === "dark")
  const [reduced, setReduced] = React.useState(false)

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return
    }
    const scheme = window.matchMedia("(prefers-color-scheme: dark)")
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => {
      setDark(theme === "auto" ? scheme.matches : theme === "dark")
      setReduced(motion.matches)
    }
    const timer = window.setTimeout(sync, 0)
    scheme.addEventListener?.("change", sync)
    motion.addEventListener?.("change", sync)
    return () => {
      window.clearTimeout(timer)
      scheme.removeEventListener?.("change", sync)
      motion.removeEventListener?.("change", sync)
    }
  }, [theme])

  const revealRef = React.useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = React.useState(false)

  React.useEffect(() => {
    const el = revealRef.current
    if (!el || inView) return
    if (typeof IntersectionObserver !== "function") {
      const t = window.setTimeout(() => setInView(true), 0)
      return () => window.clearTimeout(t)
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.1 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [inView])

  const [billing, setBilling] = React.useState<"monthly" | "yearly">(
    defaultBilling
  )
  const [currencyMode, setCurrencyMode] = React.useState<"USD" | "INR">(
    defaultCurrencyMode
  )
  const [converterUsd, setConverterUsd] = React.useState<string>("19")
  const [picked, setPicked] = React.useState("")
  const pickPlan = (name: string) => {
    setPicked(name)
    onSelectPlan?.(name, billing)
  }

  const activeCurrencySymbol = currencyMode === "INR" ? "₹" : currency
  const multiplier = currencyMode === "INR" ? fxRate : 1
  const parsedConvUsd = Math.max(0, Number(converterUsd) || 0)
  const convertedInr = Math.round(parsedConvUsd * fxRate)

  return (
    <div
      className={"ip-root " + className}
      data-theme={dark ? "dark" : "light"}
      style={style}
    >
      <style>{IP_CSS}</style>
      <div className="ip-shell">
        <section className="ip-sec" aria-labelledby={uid + "price"}>
          <div className="ip-reveal" ref={revealRef} data-in={inView}>
            <div className="ip-head" id={uid + "price"}>
              {tag && <span className="ip-tag">{tag}</span>}
              <h2 className="ip-h2">
                {parseTitle(title).map((line, i) => (
                  <span key={i}>
                    {line.map((run, j) =>
                      run.muted ? (
                        <span
                          key={j}
                          className="ip-muted"
                          style={{ display: "inline" }}
                        >
                          {run.text}
                        </span>
                      ) : (
                        <React.Fragment key={j}>{run.text}</React.Fragment>
                      )
                    )}
                  </span>
                ))}
              </h2>
              {subtitle && <p className="ip-sub">{subtitle}</p>}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="ip-toggle" role="group" aria-label="Billing period">
                  <span
                    className="ip-toggle-pill"
                    style={{
                      transform:
                        billing === "yearly" ? "translateX(100%)" : "none",
                    }}
                  />
                  <button
                    type="button"
                    aria-pressed={billing === "monthly"}
                    onClick={() => setBilling("monthly")}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    aria-pressed={billing === "yearly"}
                    onClick={() => setBilling("yearly")}
                  >
                    Yearly
                    {yearlyDiscount > 0 && (
                      <span className="ip-save">
                        -{Math.round(yearlyDiscount * 100)}%
                      </span>
                    )}
                  </button>
                </div>

                {showInrConverter && (
                  <div className="ip-toggle" role="group" aria-label="Currency display">
                    <span
                      className="ip-toggle-pill"
                      style={{
                        transform:
                          currencyMode === "USD" ? "translateX(100%)" : "none",
                      }}
                    />
                    <button
                      type="button"
                      aria-pressed={currencyMode === "INR"}
                      onClick={() => setCurrencyMode("INR")}
                    >
                      INR (₹)
                    </button>
                    <button
                      type="button"
                      aria-pressed={currencyMode === "USD"}
                      onClick={() => setCurrencyMode("USD")}
                    >
                      USD ($)
                    </button>
                  </div>
                )}
              </div>

              {showInrConverter && (
                <div className="ip-conv">
                  <span className="ip-conv-label">USD → INR Converter</span>
                  <label className="ip-conv-input-wrap">
                    <span>$</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={converterUsd}
                      onChange={(e) => setConverterUsd(e.target.value)}
                      aria-label="USD amount to convert to INR"
                    />
                  </label>
                  <span className="ip-conv-eq">=</span>
                  <span className="ip-conv-out">
                    ₹{convertedInr.toLocaleString("en-IN")} INR
                  </span>
                  <span className="ip-conv-rate">
                    @ ₹{fxRate.toFixed(2)}/USD
                  </span>
                </div>
              )}
            </div>
            <div
              className="ip-plans"
              style={{
                ["--ip-cols" as string]: String(clamp(plans.length, 1, 4)),
              }}
            >
              {plans.map((plan) => {
                const usdPrice = planPrice(plan.price, billing, yearlyDiscount)
                const price =
                  usdPrice === null ? null : Math.round(usdPrice * multiplier)
                const usdSaving =
                  billing === "yearly"
                    ? yearlySaving(plan.price, yearlyDiscount)
                    : 0
                const saving = Math.round(usdSaving * multiplier)
                const chosen = picked === plan.name
                return (
                  <div key={plan.name} className="ip-frame">
                    {plan.featured && (
                      <>
                        <span className="ip-c ip-c-tl" aria-hidden="true" />
                        <span className="ip-c ip-c-tr" aria-hidden="true" />
                        <span className="ip-c ip-c-bl" aria-hidden="true" />
                        <span className="ip-c ip-c-br" aria-hidden="true" />
                      </>
                    )}
                    <article
                      className={
                        "ip-plan" + (plan.featured ? " ip-plan-hot" : "")
                      }
                    >
                      <div className="ip-plan-name">
                        {plan.name}
                        {plan.badge && (
                          <span className="ip-badge">{plan.badge}</span>
                        )}
                      </div>
                      <p className="ip-plan-desc">{plan.description}</p>
                      <div className="ip-price">
                        <PriceTicker
                          currency={activeCurrencySymbol}
                          reduced={reduced}
                          value={price}
                        />
                        {price !== null && (
                          <span className="ip-per">/ month</span>
                        )}
                      </div>
                      <div className="ip-saving">
                        {price === null
                          ? "Direct onboarding via WhatsApp / Email"
                          : price === 0
                            ? "Free forever • 20 images/day cap"
                            : saving > 0
                              ? "Billed yearly — save " +
                                activeCurrencySymbol +
                                saving.toLocaleString("en-IN") +
                                " a year"
                              : plan.name.toLowerCase() === "growth"
                                ? currencyMode === "INR" && usdPrice !== null
                                  ? `≈ $${usdPrice}/mo USD · Concierge onboarding`
                                  : `≈ ₹${Math.round((usdPrice || 0) * fxRate).toLocaleString("en-IN")}/mo INR · Concierge`
                                : currencyMode === "INR" && usdPrice !== null
                                  ? `≈ $${usdPrice}/mo USD · Direct UPI`
                                  : `≈ ₹${Math.round((usdPrice || 0) * fxRate).toLocaleString("en-IN")}/mo INR`}
                      </div>
                      <ul className="ip-feats">
                        {plan.features.map((f) => (
                          <li key={f}>
                            <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className={
                          "ip-btn " +
                          (plan.featured ? "ip-btn-dark" : "ip-btn-ghost")
                        }
                        onClick={() => pickPlan(plan.name)}
                        aria-pressed={chosen}
                      >
                        {chosen ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Selected
                          </>
                        ) : (
                          <>
                            {plan.cta}
                            <ArrowRight className="ip-arr w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </article>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function PriceTicker({
  value,
  currency,
  reduced,
}: {
  value: number | null
  currency: string
  reduced: boolean
}) {
  const [shown, setShown] = React.useState(value ?? 0)
  const from = React.useRef(value ?? 0)
  React.useEffect(() => {
    if (value === null) return
    if (reduced) {
      const id = requestAnimationFrame(() => {
        setShown(value)
        from.current = value
      })
      return () => cancelAnimationFrame(id)
    }
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 500)
      const v = start + (value - start) * easeOutCubic(t)
      setShown(v)
      from.current = v
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, reduced])
  if (value === null) return <>Custom</>
  return (
    <>
      {currency}
      {Math.round(shown).toLocaleString("en-IN")}
    </>
  )
}

const IP_CSS = `
.ip-root{--ip-page:#090a10;--ip-hatch:transparent;--ip-paper:#0f1015;--ip-card:#14151b;--ip-raise:#1b1c24;--ip-ink:#f4f4f6;--ip-soft:#d4d4d8;--ip-muted:#a1a1aa;--ip-faint:#71717a;--ip-line:rgba(255,255,255,.08);--ip-line-strong:rgba(255,255,255,.16);--ip-bracket:#6366f1;--ip-inv:#f4f4f6;--ip-inv-ink:#090a10;--ip-inv-muted:#52525b;--ip-shadow:0 1px 2px rgba(0,0,0,.4),0 14px 36px -14px rgba(0,0,0,.75);--ip-sans:var(--font-sans),Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;position:relative;width:100%;box-sizing:border-box;background-color:var(--ip-page);color:var(--ip-ink);font-family:var(--ip-sans);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased;padding:28px clamp(10px,2.4vw,28px)}
.ip-root[data-theme="light"]{--ip-page:#efefef;--ip-hatch:rgba(0,0,0,.06);--ip-paper:#fbfbfb;--ip-card:#f4f4f4;--ip-raise:#ffffff;--ip-ink:#151515;--ip-soft:#3d3d3d;--ip-muted:#7b7b7b;--ip-faint:#a8a8a8;--ip-line:#e2e2e2;--ip-line-strong:#cfcfcf;--ip-bracket:#c9c9c9;--ip-inv:#161616;--ip-inv-ink:#f5f5f5;--ip-inv-muted:#9a9a9a;--ip-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 24px -12px rgba(0,0,0,.12)}
.ip-root :where(*){box-sizing:border-box}
.ip-root :focus-visible{outline:2px solid var(--ip-ink);outline-offset:2px}
.ip-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit;letter-spacing:inherit}
.ip-root :where(svg){display:block;max-width:none;flex:none}
.ip-root :where(h2,p,ul,li){margin:0;padding:0;font-size:inherit;font-weight:inherit;list-style:none}
.ip-shell{width:100%;max-width:1240px;margin:0 auto;container-type:inline-size}
.ip-sec{position:relative;background:var(--ip-paper);border:1px solid var(--ip-line);border-radius:16px;padding:clamp(36px,6cqw,68px) clamp(16px,3.5cqw,40px)}
.ip-reveal{opacity:0;transform:translateY(18px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.ip-reveal[data-in="true"]{opacity:1;transform:none}
.ip-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;margin-bottom:clamp(28px,4.5cqw,52px)}
.ip-tag{display:inline-block;padding:4px 12px;font-family:var(--font-mono),monospace;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#a5b4fc;background:rgba(99,102,241,.1);border:1px solid rgba(99,102,241,.3);border-radius:9999px}
.ip-h2{font-family:var(--font-serif),Newsreader,Georgia,serif;font-size:clamp(32px,4.8cqw,52px);line-height:1.05;letter-spacing:-.025em;font-weight:400}
.ip-h2>span{display:block}
.ip-muted{color:var(--ip-faint)}
.ip-sub{color:var(--ip-muted);font-size:15px;max-width:54ch}
.ip-toggle{position:relative;display:inline-grid;grid-template-columns:1fr 1fr;padding:3px;background:var(--ip-card);border:1px solid var(--ip-line);border-radius:10px}
.ip-toggle button{position:relative;z-index:1;padding:8px 16px;font-size:13px;color:var(--ip-muted);transition:color .3s;white-space:nowrap;text-align:center}
.ip-toggle button[aria-pressed="true"]{color:var(--ip-inv-ink)}
.ip-toggle-pill{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);background:var(--ip-inv);border-radius:7px;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.ip-save{display:inline-block;margin-left:6px;padding:1px 5px;font-size:10.5px;border:1px solid currentColor;opacity:.85;border-radius:4px}
.ip-conv{display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:6px 12px;border-radius:10px;background:var(--ip-card);border:1px solid var(--ip-line);font-size:12px;color:var(--ip-muted)}
.ip-conv-label{font-family:var(--font-mono),monospace;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#a5b4fc}
.ip-conv-input-wrap{display:inline-flex;align-items:center;gap:4px;background:var(--ip-paper);border:1px solid var(--ip-line-strong);border-radius:6px;padding:2px 8px;color:var(--ip-ink);font-family:var(--font-mono),monospace}
.ip-conv-input-wrap input{width:56px;background:transparent;border:0;outline:0;color:var(--ip-ink);font:inherit}
.ip-conv-out{font-family:var(--font-mono),monospace;color:var(--ip-ink);font-weight:600}
.ip-conv-rate{font-family:var(--font-mono),monospace;font-size:11px;color:var(--ip-faint)}
.ip-plans{display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(14px,2cqw,20px);align-items:stretch}
@container (min-width:640px){.ip-plans{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (min-width:1020px){.ip-plans{grid-template-columns:repeat(var(--ip-cols,4),minmax(0,1fr))}}
.ip-frame{position:relative;display:flex;min-width:0}
.ip-c{position:absolute;width:12px;height:12px;border-color:var(--ip-bracket);border-style:solid;border-width:0;pointer-events:none}
.ip-c-tl{top:-6px;left:-6px;border-top-width:1.5px;border-left-width:1.5px}
.ip-c-tr{top:-6px;right:-6px;border-top-width:1.5px;border-right-width:1.5px}
.ip-c-bl{bottom:-6px;left:-6px;border-bottom-width:1.5px;border-left-width:1.5px}
.ip-c-br{bottom:-6px;right:-6px;border-bottom-width:1.5px;border-right-width:1.5px}
.ip-plan{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:16px;padding:24px 18px 20px;background:var(--ip-card);border:1px solid var(--ip-line);border-radius:14px;transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s,border-color .3s}
.ip-plan:hover{transform:translateY(-4px);box-shadow:var(--ip-shadow);border-color:var(--ip-line-strong)}
.ip-plan-hot{background:var(--ip-inv);color:var(--ip-inv-ink);border-color:var(--ip-inv)}
.ip-plan-hot:hover{border-color:var(--ip-inv)}
.ip-plan-hot .ip-plan-desc,.ip-plan-hot .ip-per{color:var(--ip-inv-muted)}
.ip-plan-name{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:15px;font-weight:600}
.ip-badge{font-size:10.5px;font-weight:500;padding:3px 8px;border:1px solid currentColor;opacity:.9;border-radius:999px;white-space:nowrap}
.ip-plan-desc{font-size:13px;line-height:1.5;color:var(--ip-muted);min-height:3.2em}
.ip-price{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;font-size:clamp(28px,3.2cqw,38px);font-weight:500;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.ip-per{font-size:12.5px;letter-spacing:0;color:var(--ip-muted);font-weight:400;white-space:nowrap}
.ip-saving{font-size:11.5px;color:var(--ip-muted);min-height:1.3em;margin-top:-8px}
.ip-plan-hot .ip-saving{color:var(--ip-inv-muted)}
.ip-feats{display:grid;gap:10px;font-size:12.5px;padding-top:16px;border-top:1px dashed var(--ip-line-strong)}
.ip-plan-hot .ip-feats{border-top-color:color-mix(in srgb,var(--ip-inv-ink) 25%,transparent)}
.ip-feats li{display:flex;align-items:flex-start;gap:8px}
.ip-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:auto;width:100%;padding:11px 12px;font-size:12.5px;font-weight:500;line-height:1.25;text-align:center;border-radius:10px;transition:background-color .2s,color .2s,box-shadow .25s,transform .2s cubic-bezier(.2,.8,.2,1)}
.ip-btn-dark{background:var(--ip-inv);color:var(--ip-inv-ink);box-shadow:0 0 0 3px var(--ip-paper),0 0 0 4px var(--ip-line-strong),0 6px 16px -8px rgba(0,0,0,.5)}
.ip-btn-dark:hover{box-shadow:0 0 0 3px var(--ip-paper),0 0 0 4px var(--ip-ink),0 10px 22px -10px rgba(0,0,0,.6);transform:translateY(-1px)}
.ip-plan-hot .ip-btn-dark{background:var(--ip-inv-ink);color:var(--ip-inv);box-shadow:none}
.ip-plan-hot .ip-btn-dark:hover{box-shadow:0 0 0 3px var(--ip-inv),0 0 0 4px var(--ip-inv-muted)}
.ip-btn-ghost{background:var(--ip-raise);color:var(--ip-ink);border:1px solid var(--ip-line-strong)}
.ip-btn-ghost:hover{border-color:var(--ip-ink)}
.ip-btn:active{transform:translateY(0) scale(.98)}
.ip-btn .ip-arr{transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.ip-btn:hover .ip-arr{transform:translateX(3px)}
@media (prefers-reduced-motion:reduce){
.ip-reveal{opacity:1;transform:none;transition:none}
.ip-toggle-pill,.ip-toggle button,.ip-plan,.ip-btn,.ip-btn .ip-arr{transition:none}
}
`
