"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { BitChangerStudio } from "@/components/bit-changer-studio"
import {
  ForensicChecker,
  IncomingCheckerAsset,
} from "@/components/forensic-checker"
import { LedgerDatabase } from "@/components/ledger-database"
import {
  API_BASE_URL,
  RegisteredApp,
  formatRemainingQuota,
  getActiveApp,
  getStoredApps,
  refreshSessionFromBackend,
  setActiveAppSlug,
} from "@/lib/pixig-session"
import {
  DEFAULT_SAMPLE_IMAGE,
  LedgerRecord,
  OriginType,
  SEEDED_LEDGER_RECORDS,
  embed100BitWatermark,
  simulateWhatsAppForward,
} from "@/lib/watermark-engine"

export type EngineTab = "changer" | "checker" | "ledger"

const LEDGER_STORAGE_KEY = "pixig_ledger_v1"

interface TraceBitWorkbenchProps {
  initialTab?: EngineTab
}

function mapBackendOrigin(origin: string): OriginType {
  const lower = origin.toLowerCase()
  if (lower.includes("edit")) return "ai_edited"
  if (lower.includes("camera") || lower.includes("verified")) {
    return "verified_camera"
  }
  return "ai_generated"
}

export function TraceBitWorkbench({
  initialTab = "changer",
}: TraceBitWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<EngineTab>(initialTab)
  const [ledger, setLedger] = useState<LedgerRecord[]>(SEEDED_LEDGER_RECORDS)
  const [registeredApps, setRegisteredApps] = useState<RegisteredApp[]>([])
  const [activeApp, setActiveApp] = useState<RegisteredApp | null>(null)
  const [incomingAsset, setIncomingAsset] =
    useState<IncomingCheckerAsset | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => setActiveTab(initialTab), 0)
    return () => window.clearTimeout(t)
  }, [initialTab])

  const mergeLedgers = (
    incoming: LedgerRecord[],
    existing: LedgerRecord[]
  ): LedgerRecord[] => {
    const map = new Map<string, LedgerRecord>()
    for (const r of existing) {
      map.set(r.softBindingKey.toLowerCase(), r)
    }
    for (const r of incoming) {
      map.set(r.softBindingKey.toLowerCase(), r)
    }
    return Array.from(map.values())
  }

  const fetchBackendLedger = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE_URL}/api/v1/ledger`)
      if (!resp.ok) return
      const data = await resp.json()
      if (!Array.isArray(data.items) || data.items.length === 0) return
      const mapped: LedgerRecord[] = data.items.map(
        (item: {
          hex_key: string
          origin_type: string
          model_name: string
          partner_account: string
          tenant_code: number
          created_at: string
          compliance_stamps: string[]
          dhash_hex: string
          psnr_db: number
        }) => ({
          softBindingKey: item.hex_key,
          origin: mapBackendOrigin(item.origin_type),
          model: item.model_name,
          tenantId: item.partner_account,
          tenantCode: item.tenant_code,
          timestampUtc:
            new Date(item.created_at).toLocaleString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
              timeZone: "UTC",
            }) + " UTC",
          regulatoryStamp: `Compliant with ${(
            item.compliance_stamps || ["India IT Rules 2026", "EU AI Act Art 50"]
          ).join(" & ")}`,
          dHash: item.dhash_hex,
          psnrDb: item.psnr_db,
        })
      )
      setLedger((prev) => mergeLedgers(mapped, prev))
    } catch {
      // Backend offline
    }
  }, [])

  useEffect(() => {
    const syncSession = () => {
      setRegisteredApps(getStoredApps())
      setActiveApp(getActiveApp())
    }
    const timer = window.setTimeout(() => {
      syncSession()
      void refreshSessionFromBackend().then(syncSession)
      try {
        const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as LedgerRecord[]
          if (Array.isArray(parsed) && parsed.length > 0) {
            setLedger((prev) => mergeLedgers(parsed, prev))
          }
        }
      } catch {
        // ignore corrupted localStorage
      }
      void fetchBackendLedger()
    }, 0)

    window.addEventListener("pixig-session-updated", syncSession)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pixig-session-updated", syncSession)
    }
  }, [fetchBackendLedger])

  const handleSelectApp = useCallback((slug: string) => {
    setActiveAppSlug(slug)
    setRegisteredApps(getStoredApps())
    setActiveApp(getActiveApp())
  }, [])

  const handleRegisterLedger = useCallback((record: LedgerRecord) => {
    setLedger((prev) => {
      const filtered = prev.filter(
        (r) =>
          r.softBindingKey.toLowerCase() !==
          record.softBindingKey.toLowerCase()
      )
      const next = [record, ...filtered]
      try {
        window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore quota errors
      }
      return next
    })
  }, [])

  const handleTestInChecker = useCallback(
    (payload: {
      imageSrc: string
      fileName: string
      approxKb: number
      wasCompressed: boolean
    }) => {
      setIncomingAsset({
        id: Date.now(),
        ...payload,
      })
      setActiveTab("checker")
    },
    []
  )

  const handleInspectLedgerRecord = useCallback(
    async (record: LedgerRecord) => {
      const source = record.sampleImageUrl || DEFAULT_SAMPLE_IMAGE
      const assetKeyHex12 = record.softBindingKey
        .replace(/^0x/i, "")
        .slice(0, 12)
      const embedded = await embed100BitWatermark(source, {
        origin: record.origin,
        model: record.model,
        tenantCode: record.tenantCode || 2159,
        tenantLabel: record.tenantId,
        strength: 55,
        assetKeyHex: assetKeyHex12,
      })
      const { compressedDataUrl, approxKb } = await simulateWhatsAppForward(
        embedded.watermarkedDataUrl
      )
      setIncomingAsset({
        id: Date.now(),
        imageSrc: compressedDataUrl,
        fileName: record.fileName || `WhatsApp-${record.softBindingKey}.jpg`,
        approxKb,
        wasCompressed: true,
      })
      setActiveTab("checker")
    },
    []
  )

  return (
    <div className="flex-1 bg-[#090a10] text-[#f4f4f6]">
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-14 flex flex-col">
        {/* Clean Editorial Studio Header */}
        <div className="pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08]">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-white">
              Provenance Studio
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Inject 100-bit pixel watermarks or verify compressed forwards and
              screenshots.
            </p>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            {activeApp ? (
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#141417] border border-white/[0.08]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-zinc-200 font-medium">
                  {activeApp.app_name}
                </span>
                <span className="font-mono text-zinc-400">
                  {formatRemainingQuota(activeApp)}
                </span>
              </div>
            ) : (
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#141417] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors"
              >
                Webapp preview · Register for API endpoint →
              </Link>
            )}
          </div>
        </div>

        {/* Clean Underline Mode Tabs */}
        <div
          role="tablist"
          aria-label="Pixig Studio Tabs"
          className="flex items-center gap-6 border-b border-white/[0.08] overflow-x-auto"
        >
          {(
            [
              ["changer", "AI Bit Changer"],
              ["checker", "Checker"],
              ["ledger", `Ledger (${ledger.length})`],
            ] as const
          ).map(([id, label]) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`relative py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  active ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#6366f1]" />
                )}
              </button>
            )
          })}
        </div>

        <div className={activeTab === "changer" ? "block" : "hidden"}>
          <BitChangerStudio
            registeredApps={registeredApps}
            activeApp={activeApp}
            onSelectApp={handleSelectApp}
            onRegisterLedger={handleRegisterLedger}
            onTestInChecker={handleTestInChecker}
          />
        </div>

        <div className={activeTab === "checker" ? "block" : "hidden"}>
          <ForensicChecker ledger={ledger} incomingAsset={incomingAsset} />
        </div>

        <div className={activeTab === "ledger" ? "block" : "hidden"}>
          <LedgerDatabase
            records={ledger}
            onInspectRecord={handleInspectLedgerRecord}
          />
        </div>
      </section>
    </div>
  )
}
