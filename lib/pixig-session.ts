export type PlanTier = "free" | "starter" | "growth" | "scale"

export interface RegisteredApp {
  id?: number
  email: string
  app_name: string
  app_slug: string
  tool_category: string
  model_engine: string
  tenant_code: number
  api_key: string
  compliance_frameworks: string[]
  plan_tier: PlanTier
  quota_limit: number
  quota_period: "daily" | "monthly"
  used_count: number
  remaining_quota: number
  cycle_reset_at?: string
  endpoint_url: string
  prod_endpoint_url: string
  verify_url: string
  created_at?: string
}

export const PLAN_LIMITS: Record<
  PlanTier,
  { limit: number; period: "daily" | "monthly"; label: string }
> = {
  free: { limit: 20, period: "daily", label: "Free (20 images / day)" },
  starter: {
    limit: 5000,
    period: "monthly",
    label: "Starter ($19/mo · 5,000/mo)",
  },
  growth: {
    limit: 30000,
    period: "monthly",
    label: "Growth ($79/mo · 30,000/mo)",
  },
  scale: {
    limit: 150000,
    period: "monthly",
    label: "Scale (Custom · 150,000+/mo)",
  },
}

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim()

if (!configuredApiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL must be set in the frontend environment.")
}

const RAW_API_URL = configuredApiUrl.replace(/\/+$/, "")

export const API_V1_URL = RAW_API_URL.endsWith("/api/v1")
  ? RAW_API_URL
  : `${RAW_API_URL}/api/v1`

export const API_BASE_URL = API_V1_URL.replace(/\/api\/v1$/, "")

const APPS_STORAGE_KEY = "pixig_auth_apps_v2"
const ACTIVE_SLUG_KEY = "pixig_auth_active_slug_v2"
const PIXIG_SESSION_KEY = "pixig_session"

export interface PixigSession {
  app_slug: string
  app_name: string
  email: string
  tool_category: string
  model_engine: string
  plan_tier: PlanTier
  billing_cycle?: "monthly" | "yearly"
  quota_limit: number
  quota_period: "daily" | "monthly"
  used_count: number
  remaining_quota: number
  tenant_code: number
  endpoint_url: string
  prod_endpoint_url: string
  verify_url: string
  api_key: string
  auth_code: string
}

export function normalizePlanTier(plan?: string | null): PlanTier {
  const p = (plan || "").toLowerCase().trim()
  if (p === "starter" || p === "growth" || p === "scale") return p
  return "free"
}

export function formatRemainingQuota(app: RegisteredApp): string {
  const limit = app.quota_limit ?? PLAN_LIMITS[app.plan_tier || "free"].limit
  const used = app.used_count ?? 0
  const remaining = Math.max(0, app.remaining_quota ?? limit - used)
  const suffix = app.quota_period === "daily" ? "today" : "this month"
  return `${remaining.toLocaleString()} / ${limit.toLocaleString()} images remaining ${suffix}`
}

export function slugifyAppName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "pixig-app"
}

export function getStoredApps(): RegisteredApp[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(APPS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as RegisteredApp[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function syncPixigSessionSnapshot(
  app: RegisteredApp | null,
  billingCycle: "monthly" | "yearly" = "monthly"
): void {
  if (typeof window === "undefined") return
  try {
    if (!app) {
      window.localStorage.removeItem(PIXIG_SESSION_KEY)
      return
    }
    const snapshot: PixigSession = {
      app_slug: app.app_slug,
      app_name: app.app_name,
      email: app.email,
      tool_category: app.tool_category,
      model_engine: app.model_engine,
      plan_tier: normalizePlanTier(app.plan_tier),
      billing_cycle: billingCycle,
      quota_limit: app.quota_limit,
      quota_period: app.quota_period,
      used_count: app.used_count,
      remaining_quota: app.remaining_quota,
      tenant_code: app.tenant_code,
      endpoint_url: app.endpoint_url,
      prod_endpoint_url: app.prod_endpoint_url,
      verify_url: app.verify_url,
      api_key: app.api_key,
      auth_code: app.api_key,
    }
    window.localStorage.setItem(PIXIG_SESSION_KEY, JSON.stringify(snapshot))
  } catch {
    // ignore quota errors
  }
}

export function getPixigSession(): PixigSession | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(PIXIG_SESSION_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PixigSession
      if (parsed && parsed.app_slug && parsed.api_key) return parsed
    }
  } catch {
    // ignore
  }
  const active = getActiveApp()
  if (!active) return null
  syncPixigSessionSnapshot(active)
  return {
    app_slug: active.app_slug,
    app_name: active.app_name,
    email: active.email,
    tool_category: active.tool_category,
    model_engine: active.model_engine,
    plan_tier: normalizePlanTier(active.plan_tier),
    billing_cycle: "monthly",
    quota_limit: active.quota_limit,
    quota_period: active.quota_period,
    used_count: active.used_count,
    remaining_quota: active.remaining_quota,
    tenant_code: active.tenant_code,
    endpoint_url: active.endpoint_url,
    prod_endpoint_url: active.prod_endpoint_url,
    verify_url: active.verify_url,
    api_key: active.api_key,
    auth_code: active.api_key,
  }
}

export function setStoredSession(
  apps: RegisteredApp[],
  activeSlug: string,
  billingCycle: "monthly" | "yearly" = "monthly"
): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(apps))
    window.localStorage.setItem(ACTIVE_SLUG_KEY, activeSlug)
    const active = apps.find((a) => a.app_slug === activeSlug) || apps[0] || null
    syncPixigSessionSnapshot(active, billingCycle)
    window.dispatchEvent(new Event("pixig-session-updated"))
  } catch {
    // ignore quota errors
  }
}

export function saveRegisteredAppLocally(
  app: RegisteredApp,
  allApps?: RegisteredApp[]
): RegisteredApp[] {
  const base = allApps && allApps.length > 0 ? allApps : getStoredApps()
  const current = base.filter((a) => a.app_slug !== app.app_slug)
  const next = [app, ...current]
  setStoredSession(next, app.app_slug)
  return next
}

export function getActiveApp(): RegisteredApp | null {
  if (typeof window === "undefined") return null
  const apps = getStoredApps()
  if (apps.length === 0) return null
  try {
    const slug = window.localStorage.getItem(ACTIVE_SLUG_KEY)
    if (slug) {
      const found = apps.find((a) => a.app_slug === slug)
      if (found) return found
    }
  } catch {
    // ignore
  }
  return apps[0] || null
}

export function setActiveAppSlug(slug: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(ACTIVE_SLUG_KEY, slug)
    const active = getStoredApps().find((a) => a.app_slug === slug) || null
    syncPixigSessionSnapshot(active)
    window.dispatchEvent(new Event("pixig-session-updated"))
  } catch {
    // ignore
  }
}

export function logoutPixigSession(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(ACTIVE_SLUG_KEY)
    window.localStorage.removeItem(APPS_STORAGE_KEY)
    window.localStorage.removeItem(PIXIG_SESSION_KEY)
    window.dispatchEvent(new Event("pixig-session-updated"))
  } catch {
    // ignore
  }
}

export async function selectPlanForApp(
  appSlug: string,
  planTier: PlanTier,
  billingCycle: "monthly" | "yearly" = "monthly"
): Promise<RegisteredApp | null> {
  const apps = getStoredApps()
  const current =
    apps.find((a) => a.app_slug === appSlug) || getActiveApp()
  if (!current) return null

  const tier = normalizePlanTier(planTier)
  const cfg = PLAN_LIMITS[tier]

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/apps/${encodeURIComponent(current.app_slug)}/select-plan`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${current.api_key}`,
        },
        body: JSON.stringify({ plan_tier: tier, billing_cycle: billingCycle }),
      }
    )
    if (res.ok) {
      const data = await res.json()
      const updated: RegisteredApp = {
        ...data.app,
        endpoint_url: data.endpoint_url,
        prod_endpoint_url: data.prod_endpoint_url,
        verify_url: data.verify_url,
      }
      const nextList: RegisteredApp[] =
        Array.isArray(data.apps) && data.apps.length > 0
          ? data.apps
          : [updated, ...apps.filter((a) => a.app_slug !== updated.app_slug)]
      setStoredSession(nextList, updated.app_slug, billingCycle)
      return updated
    }
  } catch {
    // Offline local fallback below
  }

  const localUpdated: RegisteredApp = {
    ...current,
    plan_tier: tier,
    quota_limit: cfg.limit,
    quota_period: cfg.period,
    remaining_quota: Math.max(0, cfg.limit - (current.used_count || 0)),
  }
  const nextList = [
    localUpdated,
    ...apps.filter((a) => a.app_slug !== localUpdated.app_slug),
  ]
  setStoredSession(nextList, localUpdated.app_slug, billingCycle)
  return localUpdated
}

export interface YoupiPaymentOrder {
  order_id: string
  app_slug: string
  plan_tier: PlanTier
  billing_cycle: "monthly" | "yearly"
  usd_amount: number
  inr_amount: number
  fx_rate: number
  payee_vpa: string
  payee_name: string
  upi_uri: string
  gpay_uri: string
  phonepe_uri: string
  paytm_uri: string
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED"
  gateway_provider: string
  checkout_url?: string | null
  expires_in_seconds: number
  utr?: string | null
}

export async function fetchUsdInrRate(): Promise<{
  rate: number
  source: string
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/payments/exchange-rate`)
    if (res.ok) {
      const data = await res.json()
      if (typeof data.rate === "number" && data.rate > 0) {
        return { rate: data.rate, source: data.source || "live" }
      }
    }
  } catch {
    // fallback below
  }
  return { rate: 84.5, source: "default" }
}

export async function createYoupiPaymentOrder(
  appSlug: string,
  planTier: "free" | "starter",
  billingCycle: "monthly" | "yearly",
  fxRate = 84.5
): Promise<YoupiPaymentOrder> {
  const apps = getStoredApps()
  const current = apps.find((a) => a.app_slug === appSlug) || getActiveApp()
  if (!current) {
    throw new Error("Sign in first to initiate payment.")
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/payments/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${current.api_key}`,
      },
      body: JSON.stringify({
        app_slug: current.app_slug,
        plan_tier: planTier,
        billing_cycle: billingCycle,
      }),
    })
    if (res.ok) {
      const order = (await res.json()) as YoupiPaymentOrder
      if (order.status === "PAID") {
        await selectPlanForApp(current.app_slug, planTier, billingCycle)
      }
      return order
    }
    const err = await res.json().catch(() => ({}))
    if (res.status === 400) {
      throw new Error(err.detail || "Unable to create payment order.")
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("contact")) {
      throw err
    }
  }

  // Offline local fallback matching YouPI-PG UPI URI specification
  const usdMonthly = planTier === "starter" ? 19 : 0
  const usdAmount =
    usdMonthly === 0
      ? 0
      : billingCycle === "yearly"
        ? Math.round(usdMonthly * 0.8) * 12
        : usdMonthly
  const inrAmount = Number((usdAmount * fxRate).toFixed(2))
  const orderId = `PXG-${Math.random().toString(16).slice(2, 10).toUpperCase()}`
  const vpa = "8148050925@ptyes"
  const qs = new URLSearchParams({
    pa: vpa,
    pn: "Pixig AI",
    am: inrAmount.toFixed(2),
    tn: orderId,
    cu: "INR",
  }).toString()

  if (inrAmount === 0) {
    await selectPlanForApp(current.app_slug, planTier, billingCycle)
  }

  return {
    order_id: orderId,
    app_slug: current.app_slug,
    plan_tier: planTier,
    billing_cycle: billingCycle,
    usd_amount: usdAmount,
    inr_amount: inrAmount,
    fx_rate: fxRate,
    payee_vpa: vpa,
    payee_name: "Pixig AI",
    upi_uri: `upi://pay?${qs}`,
    gpay_uri: `intent://pay?${qs}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
    phonepe_uri: `intent://pay?${qs}#Intent;scheme=upi;package=com.phonepe.app;end`,
    paytm_uri: `intent://pay?${qs}#Intent;scheme=upi;package=net.one97.paytm;end`,
    status: inrAmount === 0 ? "PAID" : "PENDING",
    gateway_provider: "pixig-upi",
    expires_in_seconds: 300,
  }
}

export async function confirmYoupiPaymentOrder(
  order: YoupiPaymentOrder,
  utr: string
): Promise<RegisteredApp | null> {
  const apps = getStoredApps()
  const current =
    apps.find((a) => a.app_slug === order.app_slug) || getActiveApp()
  if (!current) return null

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/payments/${encodeURIComponent(order.order_id)}/confirm`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${current.api_key}`,
        },
        body: JSON.stringify({ utr }),
      }
    )
    if (res.ok) {
      const data = await res.json()
      const prov = data.provisioned
      const updated: RegisteredApp = {
        ...prov.app,
        endpoint_url: prov.endpoint_url,
        prod_endpoint_url: prov.prod_endpoint_url,
        verify_url: prov.verify_url,
      }
      const nextList: RegisteredApp[] =
        Array.isArray(prov.apps) && prov.apps.length > 0
          ? prov.apps
          : [updated, ...apps.filter((a) => a.app_slug !== updated.app_slug)]
      setStoredSession(nextList, updated.app_slug, order.billing_cycle)
      return updated
    }
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "UTR confirmation failed.")
  } catch (err) {
    if (err instanceof Error && err.message.includes("UTR")) {
      throw err
    }
    return selectPlanForApp(
      current.app_slug,
      order.plan_tier,
      order.billing_cycle
    )
  }
}

export async function fetchAppCredentials(
  appSlug: string
): Promise<RegisteredApp | null> {
  const apps = getStoredApps()
  const current =
    apps.find((a) => a.app_slug === appSlug) || getActiveApp()
  if (!current) return null

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/apps/${encodeURIComponent(current.app_slug)}`,
      {
        headers: { Authorization: `Bearer ${current.api_key}` },
      }
    )
    if (res.status === 401) {
      logoutPixigSession()
      return null
    }
    if (!res.ok) return current
    const data = (await res.json()) as RegisteredApp
    const nextList = [
      data,
      ...apps.filter((a) => a.app_slug !== data.app_slug),
    ]
    setStoredSession(nextList, data.app_slug)
    return data
  } catch {
    return current
  }
}

export async function refreshSessionFromBackend(): Promise<RegisteredApp | null> {
  const current = getActiveApp()
  if (!current) return null
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${current.api_key}` },
    })
    if (res.status === 401) {
      logoutPixigSession()
      return null
    }
    if (!res.ok) return current
    const data = await res.json()
    const apps: RegisteredApp[] = data.apps || [data.active_app]
    const active: RegisteredApp = {
      ...data.active_app,
      endpoint_url: data.endpoint_url,
      prod_endpoint_url: data.prod_endpoint_url,
      verify_url: data.verify_url,
    }
    setStoredSession(apps, active.app_slug)
    return active
  } catch {
    return current
  }
}

export function createLocalProvisionedApp(input: {
  email: string
  app_name: string
  tool_category: string
  model_engine: string
  compliance_frameworks: string[]
  plan_tier?: PlanTier
}): RegisteredApp {
  const existing = getStoredApps()
  const baseSlug = slugifyAppName(input.app_name)
  const uniqueSuffix = Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("")
  let app_slug = `${baseSlug}-${uniqueSuffix}`
  while (existing.some((a) => a.app_slug === app_slug)) {
    app_slug = `${baseSlug}-${uniqueSuffix}-${Math.floor(Math.random() * 99)}`
  }

  let tenant_code = 1000 + Math.floor(Math.random() * 3095)
  while (existing.some((a) => a.tenant_code === tenant_code)) {
    tenant_code = 1000 + ((tenant_code + 7) % 3095)
  }

  const randHex = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("")
  const slugToken = app_slug.replace(/-/g, "_").slice(0, 16)
  const tier = normalizePlanTier(input.plan_tier)
  const cfg = PLAN_LIMITS[tier]

  return {
    email: input.email.trim().toLowerCase(),
    app_name: input.app_name.trim(),
    app_slug,
    tool_category: input.tool_category,
    model_engine: input.model_engine || "Sample Pixig AI (v1.0)",
    tenant_code,
    api_key: `pxg_live_${slugToken}_${randHex}`,
    compliance_frameworks:
      input.compliance_frameworks.length > 0
        ? input.compliance_frameworks
        : ["India IT Rules 2026", "EU AI Act Art 50"],
    plan_tier: tier,
    quota_limit: cfg.limit,
    quota_period: cfg.period,
    used_count: 0,
    remaining_quota: cfg.limit,
    endpoint_url: `${API_BASE_URL}/api/v1/apps/${app_slug}/encode`,
    prod_endpoint_url: `https://api.pixig.io/v1/apps/${app_slug}/encode`,
    verify_url: `${API_BASE_URL}/api/v1/verify`,
    created_at: new Date().toISOString(),
  }
}

export function createUniqueDemoApp(plan_tier: PlanTier = "free"): RegisteredApp {
  const tag = Array.from({ length: 6 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("")
  return createLocalProvisionedApp({
    email: `demo+${tag}@pixig.io`,
    app_name: `Sample Pixig AI (${tag})`,
    tool_category: "AI Image Generator (Flux / SDXL / Diffusion)",
    model_engine: "Sample Pixig AI (v1.0)",
    compliance_frameworks: ["India IT Rules 2026", "EU AI Act Art 50"],
    plan_tier,
  })
}
