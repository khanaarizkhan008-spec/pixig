"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Loader2, LogOut, Sparkles } from "lucide-react"
import { OnboardingStepper } from "@/components/onboarding-stepper"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  API_BASE_URL,
  PLAN_LIMITS,
  PlanTier,
  RegisteredApp,
  createLocalProvisionedApp,
  createUniqueDemoApp,
  getActiveApp,
  logoutPixigSession,
  normalizePlanTier,
  refreshSessionFromBackend,
  saveRegisteredAppLocally,
  setStoredSession,
  slugifyAppName,
} from "@/lib/pixig-session"

const TOOL_CATEGORIES = [
  "AI Image Generator (Flux / SDXL / Diffusion)",
  "AI Photo Editor / Inpainting / Face-Swap",
  "AI Headshot & Avatar Generator",
  "E-Commerce Product & Ad Creative Studio",
  "Hosted ComfyUI / Node Pipeline",
  "Verified Camera / Media Newsroom",
]

const MODEL_ENGINES = [
  "Sample Pixig AI (v1.0)",
  "Flux.1-dev",
  "SDXL 1.0",
  "Midjourney API",
  "Custom Weights",
]

function RegisterPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryPlan = searchParams.get("plan")
  const queryMode = searchParams.get("mode")

  const [authMode, setAuthMode] = useState<"register" | "signin">(() =>
    queryMode === "signin" ? "signin" : "register"
  )
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [appName, setAppName] = useState("")
  const [toolCategory, setToolCategory] = useState(TOOL_CATEGORIES[0])
  const [modelEngine, setModelEngine] = useState("Sample Pixig AI (v1.0)")
  const [customModel, setCustomModel] = useState("")
  const [planTier, setPlanTier] = useState<PlanTier>(() =>
    normalizePlanTier(queryPlan)
  )

  const [existingApp, setExistingApp] = useState<RegisteredApp | null>(null)
  const [signedInPromptApp, setSignedInPromptApp] =
    useState<RegisteredApp | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (queryMode === "signin") {
      const t = window.setTimeout(() => setAuthMode("signin"), 0)
      return () => window.clearTimeout(t)
    } else if (queryMode === "register" || queryPlan) {
      const t = window.setTimeout(() => setAuthMode("register"), 0)
      return () => window.clearTimeout(t)
    }
  }, [queryMode, queryPlan])

  useEffect(() => {
    if (queryPlan) {
      const normalized = normalizePlanTier(queryPlan)
      const timer = window.setTimeout(() => setPlanTier(normalized), 0)
      return () => window.clearTimeout(timer)
    }
  }, [queryPlan])

  useEffect(() => {
    const sync = () => setExistingApp(getActiveApp())
    const timer = window.setTimeout(() => {
      sync()
      void refreshSessionFromBackend().then(sync)
    }, 0)
    window.addEventListener("pixig-session-updated", sync)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pixig-session-updated", sync)
    }
  }, [])

  const liveSlugPreview = slugifyAppName(appName || "dreamflux-studio")
  const resolvedModelEngine =
    modelEngine === "Custom Weights" && customModel.trim()
      ? customModel.trim()
      : modelEngine

  const handleSampleBypass = async () => {
    setErrorMessage(null)
    setIsSubmitting(true)
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      })
      if (res.ok) {
        const data = await res.json()
        const app: RegisteredApp = {
          ...data.active_app,
          endpoint_url: data.endpoint_url,
          prod_endpoint_url: data.prod_endpoint_url,
          verify_url: data.verify_url,
        }
        saveRegisteredAppLocally(app, data.apps)
        router.push("/welcome?app=sample-pixig-ai")
        return
      }
    } catch {
      // Backend offline fallback
    } finally {
      setIsSubmitting(false)
    }

    const uniqueDemo = createUniqueDemoApp("free")
    saveRegisteredAppLocally(uniqueDemo)
    router.push("/welcome?app=sample-pixig-ai")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (authMode === "register") {
      if (!email.trim() || !password.trim() || !appName.trim()) {
        setErrorMessage(
          "Please fill in Work / Developer Email, Password, and AI Application Name."
        )
        return
      }

      setIsSubmitting(true)
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            password,
            app_name: appName.trim(),
            tool_category: toolCategory,
            model_engine: resolvedModelEngine,
            compliance_frameworks: [
              "India IT Rules 2026",
              "EU AI Act Art 50",
            ],
            plan_tier: planTier,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          const app: RegisteredApp = {
            ...data.app,
            endpoint_url: data.endpoint_url,
            prod_endpoint_url: data.prod_endpoint_url,
            verify_url: data.verify_url,
          }
          const allApps: RegisteredApp[] =
            Array.isArray(data.apps) && data.apps.length > 0
              ? data.apps
              : [app]
          setStoredSession(allApps, app.app_slug)
          router.push("/welcome")
          return
        } else {
          const errBody = await res.json().catch(() => ({}))
          setErrorMessage(
            errBody.detail || "Registration failed. Please check your details."
          )
          return
        }
      } catch {
        // Offline local provisioning fallback
      } finally {
        setIsSubmitting(false)
      }

      const localApp = createLocalProvisionedApp({
        email,
        app_name: appName,
        tool_category: toolCategory,
        model_engine: resolvedModelEngine,
        compliance_frameworks: ["India IT Rules 2026", "EU AI Act Art 50"],
        plan_tier: planTier,
      })
      saveRegisteredAppLocally(localApp)
      router.push("/welcome")
      return
    }

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter your email and password.")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      if (res.ok) {
        const data = await res.json()
        const app: RegisteredApp = {
          ...data.active_app,
          endpoint_url: data.endpoint_url,
          prod_endpoint_url: data.prod_endpoint_url,
          verify_url: data.verify_url,
        }
        const allApps: RegisteredApp[] =
          Array.isArray(data.apps) && data.apps.length > 0 ? data.apps : [app]
        setStoredSession(allApps, app.app_slug)
        if (app.plan_tier) {
          setSignedInPromptApp(app)
        } else {
          router.push("/welcome")
        }
        return
      } else {
        const errBody = await res.json().catch(() => ({}))
        setErrorMessage(errBody.detail || "Invalid email or password.")
        return
      }
    } catch {
      setErrorMessage(
        "Could not reach the Pixig backend on http://localhost:8000."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <OnboardingStepper
          currentStep={1}
          subtitle="Create Account & Register AI Tool"
          hasSession={Boolean(existingApp)}
        />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-[-0.025em] text-white">
              {authMode === "signin"
                ? "Sign in to Pixig."
                : "Register your AI application."}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 max-w-xl">
              Step 1 creates your developer account and registers your AI tool.
              Next, choose your package to reveal your endpoint and Auth Code.
            </p>
          </div>

          {existingApp && (
            <div className="flex items-center gap-2 text-xs">
              <Link
                href="/endpoint"
                className="px-3 py-1.5 rounded-lg bg-[#13151f] border border-[#222536] text-zinc-200 hover:border-[#6366f1]/60 transition-colors"
              >
                Open {existingApp.app_name} →
              </Link>
              <button
                type="button"
                onClick={() => {
                  logoutPixigSession()
                  setExistingApp(null)
                  setSignedInPromptApp(null)
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-rose-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>

        {/* One-Click Demo Bypass Card */}
        <div className="rounded-[12px] bg-[#13151f] border border-[#222536] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#6366f1]/15 border border-[#6366f1]/30 grid place-items-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-[#818cf8]" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">
                Want to skip setup and test immediately?
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Spin up a sandbox session with Sample Pixig AI and pick a package
                in seconds.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={handleSampleBypass}
            disabled={isSubmitting}
            variant="outline"
            className="h-9 px-4 rounded-lg bg-[#1a1d2b] border-[#2d324a] hover:bg-[#23273a] text-white text-xs shrink-0"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
            ) : null}
            Continue with Sample Pixig AI
          </Button>
        </div>

        {signedInPromptApp ? (
          <div className="rounded-[12px] bg-[#13151f] border border-emerald-500/30 p-6 space-y-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Signed in as {signedInPromptApp.email}
              </span>
              <h2 className="text-lg font-medium text-white">
                {signedInPromptApp.app_name} already has an active{" "}
                {PLAN_LIMITS[normalizePlanTier(signedInPromptApp.plan_tier)]
                  .label}{" "}
                package
              </h2>
              <p className="text-xs text-zinc-400">
                Go straight to your API Endpoint &amp; Auth Code, or switch your
                usage package first.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/endpoint"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[8px] bg-[#6366f1] hover:bg-[#5457e5] text-white text-xs font-medium transition-colors"
              >
                Go straight to Endpoint &amp; Auth Code
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/welcome"
                className="inline-flex items-center h-10 px-4 rounded-[8px] bg-[#1a1d2b] border border-[#2d324a] hover:bg-[#23273a] text-zinc-200 text-xs font-medium transition-colors"
              >
                Change Package on Step 2
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] bg-[#13151f] border border-[#222536] p-6 sm:p-8 space-y-6">
            {/* Auth Mode Switcher */}
            <div className="inline-flex p-1 rounded-lg bg-[#0d0e14] border border-[#222536] text-xs">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register")
                  setErrorMessage(null)
                }}
                className={`px-4 py-1.5 rounded-md font-medium transition-colors ${
                  authMode === "register"
                    ? "bg-[#6366f1] text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin")
                  setErrorMessage(null)
                }}
                className={`px-4 py-1.5 rounded-md font-medium transition-colors ${
                  authMode === "signin"
                    ? "bg-[#6366f1] text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-300">
                    Work / Developer Email
                  </Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@ai-app.com"
                    className="h-10 bg-[#0d0e14] border-[#222536] text-xs text-white rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-300">Password</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 bg-[#0d0e14] border-[#222536] text-xs text-white rounded-lg"
                  />
                </div>
              </div>

              {authMode === "register" && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs text-zinc-300">
                        AI Application Name
                      </Label>
                      <span className="text-[11px] font-mono text-zinc-400">
                        /apps/
                        <span className="text-[#818cf8]">{liveSlugPreview}</span>
                        /encode
                      </span>
                    </div>
                    <Input
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="e.g. DreamFlux Studio"
                      className="h-10 bg-[#0d0e14] border-[#222536] text-xs text-white rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-zinc-300">
                        AI Tool Category
                      </Label>
                      <Select
                        value={toolCategory}
                        onValueChange={(v) => v && setToolCategory(v)}
                      >
                        <SelectTrigger className="w-full h-10 bg-[#0d0e14] border-[#222536] text-xs text-zinc-100 rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#13151f] border-[#222536] text-zinc-100">
                          {TOOL_CATEGORIES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-zinc-300">
                        Primary Model Engine
                      </Label>
                      <Select
                        value={modelEngine}
                        onValueChange={(v) => v && setModelEngine(v)}
                      >
                        <SelectTrigger className="w-full h-10 bg-[#0d0e14] border-[#222536] text-xs text-zinc-100 rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#13151f] border-[#222536] text-zinc-100">
                          {MODEL_ENGINES.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {modelEngine === "Custom Weights" && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-zinc-300">
                        Custom Model Name
                      </Label>
                      <Input
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        placeholder="e.g. DreamFlux-SDXL-LoRA-v3"
                        className="h-10 bg-[#0d0e14] border-[#222536] text-xs text-white rounded-lg"
                      />
                    </div>
                  )}
                </>
              )}

              {errorMessage && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                  {errorMessage}
                </p>
              )}

              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-zinc-500">
                  Credentials &amp; Auth Code are unlocked after Step 2 package
                  activation.
                </p>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-[8px] bg-[#6366f1] hover:bg-[#5457e5] text-white text-xs font-medium shrink-0"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : authMode === "register" ? (
                    <>
                      Continue to Choose Package
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  )
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] py-10 px-4 sm:px-6" />
      }
    >
      <RegisterPageContent />
    </Suspense>
  )
}
