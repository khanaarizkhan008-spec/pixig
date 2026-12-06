"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  ShieldCheck,
} from "lucide-react"
import { OnboardingStepper } from "@/components/onboarding-stepper"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  PLAN_LIMITS,
  RegisteredApp,
  fetchAppCredentials,
  formatRemainingQuota,
  getActiveApp,
  getPixigSession,
  logoutPixigSession,
  normalizePlanTier,
} from "@/lib/pixig-session"

function EndpointPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isNewlyRevealed = searchParams.get("revealed") === "true"

  const [activeApp, setActiveApp] = useState<RegisteredApp | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [urlEnv, setUrlEnv] = useState<"local" | "prod">("local")
  const [showKey, setShowKey] = useState(true)
  const [codeTab, setCodeTab] = useState<"curl" | "python" | "node">("curl")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const t = window.setTimeout(async () => {
      const session = getPixigSession()
      const stored = getActiveApp()
      if (!session && !stored) {
        router.replace("/register")
        return
      }
      const initial = stored
      if (active && initial) {
        setActiveApp(initial)
        setIsReady(true)
      }
      const slug = session?.app_slug || stored?.app_slug
      if (slug) {
        const refreshed = await fetchAppCredentials(slug)
        if (!active) return
        if (!refreshed) {
          router.replace("/register")
          return
        }
        setActiveApp(refreshed)
        setIsReady(true)
      }
    }, 0)

    return () => {
      active = false
      window.clearTimeout(t)
    }
  }, [router])

  const copyToClipboard = (id: string, value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1600)
  }

  const handleSignOut = () => {
    logoutPixigSession()
    router.push("/register")
  }

  if (!isReady || !activeApp) {
    return (
      <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-16 px-4 grid place-items-center">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin text-[#6366f1]" />
          Provisioning your credentials vault...
        </div>
      </main>
    )
  }

  const tier = normalizePlanTier(activeApp.plan_tier)
  const planInfo = PLAN_LIMITS[tier]
  const activeEncodeUrl =
    urlEnv === "local" ? activeApp.endpoint_url : activeApp.prod_endpoint_url
  const tenantHex = `0x${activeApp.tenant_code
    .toString(16)
    .toUpperCase()
    .padStart(3, "0")}`
  const maskedKey = showKey
    ? activeApp.api_key
    : `${activeApp.api_key.slice(0, 14)}${"•".repeat(16)}`

  const limit = activeApp.quota_limit || planInfo.limit
  const used = activeApp.used_count || 0
  const usedPercent = Math.min(100, Math.round((used / Math.max(1, limit)) * 100))

  const codeSnippets = {
    curl: `curl -X POST ${activeEncodeUrl} \\\n  -H "Authorization: Bearer ${activeApp.api_key}" \\\n  -F "file=@generated.png" \\\n  -F "origin_type=AI-Generated"`,
    python: `import requests\n\nres = requests.post(\n    "${activeEncodeUrl}",\n    headers={"Authorization": "Bearer ${activeApp.api_key}"},\n    files={"file": open("generated.png", "rb")},\n    data={"origin_type": "AI-Generated"},\n)\nprint(res.json()["hex_key"])`,
    node: `const form = new FormData();\nform.append("file", imageBlob, "generated.png");\nform.append("origin_type", "AI-Generated");\n\nconst res = await fetch("${activeEncodeUrl}", {\n  method: "POST",\n  headers: { Authorization: "Bearer ${activeApp.api_key}" },\n  body: form,\n});`,
  }

  return (
    <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <OnboardingStepper
          currentStep={3}
          subtitle="Endpoint & Auth Code Active"
          hasSession={true}
        />

        {/* Activation Success Header */}
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-400 uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            ENDPOINT PROVISIONED • {tier.toUpperCase()} PLAN ACTIVE
            {isNewlyRevealed ? " • JUST ACTIVATED" : ""}
          </span>

          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
            Your Pixig API Endpoint &amp; Auth Code
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
            Pipe generated images from{" "}
            <span className="text-white font-medium">{activeApp.app_name}</span>{" "}
            to your dedicated endpoint below to embed a 100-bit provenance
            signature automatically.
          </p>
        </div>

        {/* Main Credentials Vault Card */}
        <div className="rounded-[14px] bg-[#13151f] border border-[#222536] p-6 sm:p-8 space-y-6">
          {/* 1. Dedicated Encode Endpoint Link */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">
                1. Dedicated Encode Endpoint Link
              </span>
              <div className="inline-flex p-0.5 rounded-md bg-[#0d0e14] border border-[#222536] text-[11px]">
                <button
                  type="button"
                  onClick={() => setUrlEnv("local")}
                  className={`px-2.5 py-0.5 rounded ${
                    urlEnv === "local"
                      ? "bg-[#6366f1] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Local Dev
                </button>
                <button
                  type="button"
                  onClick={() => setUrlEnv("prod")}
                  className={`px-2.5 py-0.5 rounded ${
                    urlEnv === "prod"
                      ? "bg-[#6366f1] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Production
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#0d0e14] border border-[#222536] px-3.5 py-2.5">
              <code className="flex-1 text-xs font-mono text-white truncate">
                {activeEncodeUrl}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard("encode-url", activeEncodeUrl)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1d2b] hover:bg-[#23273a] text-[11px] text-zinc-200 transition-colors shrink-0"
              >
                {copiedId === "encode-url" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. Auth Code (Bearer Key) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                2. Auth Code (Bearer API Key)
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                Authorization: Bearer &lt;auth_code&gt;
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#0d0e14] border border-[#222536] px-3.5 py-2.5">
              <code className="flex-1 text-xs font-mono text-[#a5b4fc] truncate">
                {maskedKey}
              </code>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label="Toggle Auth Code visibility"
                className="p-1.5 rounded text-zinc-400 hover:text-white transition-colors"
              >
                {showKey ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard("auth-code", activeApp.api_key)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1d2b] hover:bg-[#23273a] text-[11px] text-zinc-200 transition-colors shrink-0"
              >
                {copiedId === "auth-code" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 3. Tenant ID & Plan Quota Meter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#0d0e14] border border-[#222536] p-4">
            <div className="space-y-1">
              <p className="text-[11px] text-zinc-500">
                12-Bit Tenant Identifier
              </p>
              <p className="text-sm font-mono text-white">
                ID #{activeApp.tenant_code}{" "}
                <span className="text-zinc-500">({tenantHex})</span>
              </p>
              <p className="text-[11px] text-zinc-400">
                {activeApp.model_engine} · {activeApp.tool_category}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 capitalize">
                  {tier} Package Quota
                </span>
                <span className="font-mono text-emerald-400">
                  {formatRemainingQuota(activeApp)}
                </span>
              </div>
              <Progress
                value={usedPercent}
                className="h-1.5 bg-[#1a1d2b] [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-[#1a1d2b] [&_[data-slot=progress-indicator]]:bg-[#6366f1]"
              />
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {activeApp.compliance_frameworks?.join(" · ") ||
                    "India IT Rules 2026 · EU AI Act Art 50"}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Public Verify Endpoint */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300">
              3. Public Checker Verification Endpoint
            </span>
            <div className="flex items-center gap-2 rounded-lg bg-[#0d0e14] border border-[#222536] px-3.5 py-2.5">
              <code className="flex-1 text-xs font-mono text-zinc-300 truncate">
                {activeApp.verify_url}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard("verify-url", activeApp.verify_url)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1d2b] hover:bg-[#23273a] text-[11px] text-zinc-200 transition-colors shrink-0"
              >
                {copiedId === "verify-url" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 5. Quickstart Code Snippets */}
          <div className="space-y-2.5 pt-2 border-t border-[#222536]">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-md bg-[#0d0e14] border border-[#222536] text-[11px]">
                {(
                  [
                    ["curl", "cURL"],
                    ["python", "Python"],
                    ["node", "Node.js"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCodeTab(id)}
                    className={`px-3 py-1 rounded transition-colors ${
                      codeTab === id
                        ? "bg-[#23273a] text-white"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => copyToClipboard("snippet", codeSnippets[codeTab])}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                {copiedId === "snippet" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied snippet
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy snippet
                  </>
                )}
              </button>
            </div>

            <pre className="rounded-lg bg-[#0d0e14] border border-[#222536] p-4 text-[11px] leading-relaxed font-mono text-zinc-300 overflow-x-auto">
              <code>{codeSnippets[codeTab]}</code>
            </pre>
          </div>

          {/* 6. Action Footer */}
          <div className="pt-4 border-t border-[#222536] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/welcome"
                className="inline-flex items-center h-9 px-3.5 rounded-[8px] bg-[#1a1d2b] border border-[#2d324a] hover:bg-[#23273a] text-xs font-medium text-zinc-200 transition-colors"
              >
                Switch / Upgrade Package
              </Link>
              <Button
                type="button"
                variant="ghost"
                onClick={handleSignOut}
                className="h-9 px-3 text-xs text-zinc-400 hover:text-rose-300"
              >
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                Sign Out
              </Button>
            </div>

            <Link
              href="/engine"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-[8px] bg-[#6366f1] hover:bg-[#5457e5] text-white text-xs font-medium transition-colors"
            >
              Open AI Bit Changer
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}

export default function EndpointPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6" />
      }
    >
      <EndpointPageContent />
    </Suspense>
  )
}
