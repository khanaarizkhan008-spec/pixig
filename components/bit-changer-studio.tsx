"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowRightLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Lock,
  Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import {
  API_BASE_URL,
  RegisteredApp,
  refreshSessionFromBackend,
} from "@/lib/pixig-session"
import {
  DEFAULT_SAMPLE_IMAGE,
  EmbedResult,
  LedgerRecord,
  OriginType,
  embed100BitWatermark,
  loadImageElement,
  originDisplayLabel,
  simulateWhatsAppForward,
} from "@/lib/watermark-engine"

interface BitChangerStudioProps {
  registeredApps: RegisteredApp[]
  activeApp: RegisteredApp | null
  onSelectApp: (slug: string) => void
  onRegisterLedger: (record: LedgerRecord) => void
  onTestInChecker: (payload: {
    imageSrc: string
    fileName: string
    approxKb: number
    wasCompressed: boolean
  }) => void
}

function groupBits(bits: string, size = 8): string {
  return bits.match(new RegExp(`.{1,${size}}`, "g"))?.join(" ") || bits
}

async function imageSrcToPngBlob(src: string): Promise<{
  blob: Blob
  originalDataUrl: string
  width: number
  height: number
}> {
  const img = await loadImageElement(src)
  let w = img.naturalWidth || img.width || 900
  let h = img.naturalHeight || img.height || 600
  if (Math.max(w, h) > 1080) {
    const scale = 1080 / Math.max(w, h)
    w = Math.round(w * scale)
    h = Math.round(h * scale)
  }
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  const originalDataUrl = canvas.toDataURL("image/png")
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
      "image/png"
    )
  })
  return { blob, originalDataUrl, width: w, height: h }
}

export function BitChangerStudio({
  registeredApps,
  activeApp,
  onSelectApp,
  onRegisterLedger,
  onTestInChecker,
}: BitChangerStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const splitContainerRef = useRef<HTMLDivElement | null>(null)

  const [sourceImage, setSourceImage] = useState<string>(DEFAULT_SAMPLE_IMAGE)
  const [fileName, setFileName] = useState<string>("sample-pixig-output.jpg")
  const [fileSizeLabel, setFileSizeLabel] = useState<string>("184 KB")
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({
    w: 900,
    h: 600,
  })

  const [origin, setOrigin] = useState<OriginType>("ai_generated")
  const [strength, setStrength] = useState<number>(50)

  const [isEncoding, setIsEncoding] = useState<boolean>(false)
  const [isCompressing, setIsCompressing] = useState<boolean>(false)
  const [embedResult, setEmbedResult] = useState<EmbedResult | null>(null)
  const [viewMode, setViewMode] = useState<"split" | "heatmap">("split")
  const [splitPercent, setSplitPercent] = useState<number>(52)
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false)
  const [isDragOver, setIsDragOver] = useState<boolean>(false)
  const [quotaError, setQuotaError] = useState<string | null>(null)
  const [settingsDirty, setSettingsDirty] = useState<boolean>(false)
  const [embedSourceTag, setEmbedSourceTag] = useState<"cloud" | "webapp">(
    "webapp"
  )

  const [sdkTab, setSdkTab] = useState<"http" | "python" | "node">("http")
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [rateLimitRemaining, setRateLimitRemaining] = useState<number | null>(
    null
  )

  const runEmbed = useCallback(
    async (
      imgSrc: string,
      opts: {
        origin: OriginType
        app: RegisteredApp | null
        strength: number
        fileName: string
        register?: boolean
        useCloudApi?: boolean
      }
    ) => {
      setIsEncoding(true)
      setQuotaError(null)
      const originApiVal =
        opts.origin === "ai_generated"
          ? "AI-Generated"
          : opts.origin === "ai_edited"
            ? "AI-Edited"
            : "Verified Camera Capture"

      try {
        if (opts.app && opts.useCloudApi !== false) {
          try {
            const { blob, originalDataUrl } = await imageSrcToPngBlob(imgSrc)
            const form = new FormData()
            form.append("file", blob, opts.fileName || "image.png")
            form.append("origin_type", originApiVal)
            form.append(
              "strength",
              (0.65 + (opts.strength / 100) * 0.7).toFixed(2)
            )
            form.append("response_mode", "json")

            const resp = await fetch(
              `${API_BASE_URL}/api/v1/apps/${opts.app.app_slug}/encode`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${opts.app.api_key}`,
                },
                body: form,
              }
            )

            if (resp.ok) {
              const remainingHdr = resp.headers.get("X-RateLimit-Remaining")
              if (remainingHdr !== null && !Number.isNaN(Number(remainingHdr))) {
                setRateLimitRemaining(Number(remainingHdr))
              }
              const data = await resp.json()
              const pb = data.packet_breakdown
              const metrics = data.metrics
              const mapped: EmbedResult = {
                watermarkedDataUrl: data.watermarked_image_base64,
                originalDataUrl,
                diffHeatmapDataUrl: data.diff_heatmap_base64,
                psnrDb: metrics.psnr_db,
                latencyMs: metrics.latency_ms,
                dHash: metrics.dhash_hex,
                width: metrics.width,
                height: metrics.height,
                packet: {
                  magicBits: pb.magic_bits,
                  magicHex: pb.magic_header,
                  originBits: pb.origin_bits,
                  originLabel: originDisplayLabel(opts.origin),
                  tenantBits: pb.tenant_bits,
                  tenantCode: pb.tenant_code,
                  tenantHex: `0x${pb.tenant_code.toString(16).toUpperCase().padStart(3, "0")}`,
                  assetKeyBits: pb.asset_key_bits,
                  parityBits: pb.parity_bits,
                  parityHex: pb.parity_hex,
                  full100Bits: data.bit_string,
                  softBindingKey: data.hex_key,
                },
              }
              setEmbedResult(mapped)
              setEmbedSourceTag("cloud")
              setSettingsDirty(false)
              setDimensions({ w: metrics.width, h: metrics.height })
              void refreshSessionFromBackend()

              if (opts.register !== false) {
                const nowUtc =
                  new Date().toLocaleString("en-US", {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: false,
                    timeZone: "UTC",
                  }) + " UTC"
                onRegisterLedger({
                  softBindingKey: data.hex_key,
                  origin: opts.origin,
                  model: opts.app.model_engine,
                  tenantId: `ID #${opts.app.tenant_code} (${opts.app.app_name})`,
                  tenantCode: opts.app.tenant_code,
                  timestampUtc: nowUtc,
                  regulatoryStamp: data.compliance_stamp,
                  dHash: metrics.dhash_hex,
                  psnrDb: metrics.psnr_db,
                  fileName: opts.fileName,
                })
              }
              return
            } else if (resp.status === 429 || resp.status === 413) {
              const errJson = await resp.json().catch(() => ({}))
              setQuotaError(
                errJson.detail ||
                  "Plan quota or file size limit reached. Upgrade on /pricing."
              )
              return
            }
          } catch {
            // Backend unreachable -> fall back to client-side studio encoding
          }
        }

        const fallbackModel = opts.app?.model_engine || "Sample Pixig AI (v1.0)"
        const fallbackCode = opts.app?.tenant_code || 2159
        const fallbackName = opts.app?.app_name || "Pixig Webapp Studio"
        const fallbackCompliance = opts.app?.compliance_frameworks || [
          "India IT Rules 2026",
          "EU AI Act Art 50",
        ]

        const res = await embed100BitWatermark(imgSrc, {
          origin: opts.origin,
          model: fallbackModel,
          tenantCode: fallbackCode,
          tenantLabel: fallbackName,
          strength: opts.strength,
        })
        setEmbedResult(res)
        setEmbedSourceTag("webapp")
        setSettingsDirty(false)
        setDimensions({ w: res.width, h: res.height })

        if (opts.register !== false) {
          const nowUtc =
            new Date().toLocaleString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
              timeZone: "UTC",
            }) + " UTC"

          onRegisterLedger({
            softBindingKey: res.packet.softBindingKey,
            origin: opts.origin,
            model: fallbackModel,
            tenantId: `ID #${fallbackCode} (${fallbackName})`,
            tenantCode: fallbackCode,
            timestampUtc: nowUtc,
            regulatoryStamp: `Compliant with ${fallbackCompliance.join(" & ")}`,
            dHash: res.dHash,
            psnrDb: res.psnrDb,
            fileName: opts.fileName,
          })
        }
      } catch (err) {
        console.error("Failed to embed 100-bit watermark:", err)
      } finally {
        setIsEncoding(false)
      }
    },
    [onRegisterLedger]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runEmbed(DEFAULT_SAMPLE_IMAGE, {
        origin: "ai_generated",
        app: activeApp,
        strength: 50,
        fileName: "sample-pixig-output.jpg",
        register: true,
        useCloudApi: false,
      })
    }, 0)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApp?.app_slug])

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith("image/")) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string
      if (!dataUrl) return
      setSourceImage(dataUrl)
      setFileName(file.name)
      setFileSizeLabel(`${Math.max(1, Math.round(file.size / 1024))} KB`)
      try {
        const img = await loadImageElement(dataUrl)
        setDimensions({
          w: img.naturalWidth || img.width,
          h: img.naturalHeight || img.height,
        })
      } catch {
        // ignore
      }
      await runEmbed(dataUrl, {
        origin,
        app: activeApp,
        strength,
        fileName: file.name,
        register: true,
      })
    }
    reader.readAsDataURL(file)
  }

  const handleLoadSample = async () => {
    setSourceImage(DEFAULT_SAMPLE_IMAGE)
    setFileName("sample-pixig-output.jpg")
    setFileSizeLabel("184 KB")
    await runEmbed(DEFAULT_SAMPLE_IMAGE, {
      origin,
      app: activeApp,
      strength,
      fileName: "sample-pixig-output.jpg",
      register: true,
    })
  }

  const handleDownloadSigned = () => {
    if (!embedResult) return
    const a = document.createElement("a")
    a.href = embedResult.watermarkedDataUrl
    a.download = `pixig-signed-${embedResult.packet.softBindingKey}.png`
    a.click()
  }

  const handleCompressAndTest = async () => {
    if (!embedResult) return
    setIsCompressing(true)
    try {
      const base = fileName.replace(/\.[^.]+$/, "")
      try {
        const imgResp = await fetch(embedResult.watermarkedDataUrl)
        const blob = await imgResp.blob()
        const form = new FormData()
        form.append("file", blob, `${base}.png`)

        const simResp = await fetch(`${API_BASE_URL}/api/v1/simulate-forward`, {
          method: "POST",
          body: form,
        })
        if (simResp.ok) {
          const simData = await simResp.json()
          onTestInChecker({
            imageSrc: simData.image_base64,
            fileName: simData.filename || `WhatsApp-${base}.jpg`,
            approxKb: simData.size_kb || 85,
            wasCompressed: true,
          })
          return
        }
      } catch {
        // Backend offline -> fall back to client-side simulation
      }

      const { compressedDataUrl, approxKb } = await simulateWhatsAppForward(
        embedResult.watermarkedDataUrl
      )
      onTestInChecker({
        imageSrc: compressedDataUrl,
        fileName: `WhatsApp-${base}.jpg`,
        approxKb,
        wasCompressed: true,
      })
    } finally {
      setIsCompressing(false)
    }
  }

  const updateSplitFromClientX = (clientX: number) => {
    const el = splitContainerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPercent(Math.max(5, Math.min(95, pct)))
  }

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(id)
    setTimeout(() => setCopiedKey(null), 1600)
  }

  const strengthLabel =
    strength < 30
      ? "Low (46 dB)"
      : strength <= 70
        ? "Balanced (43.8 dB)"
        : "High (40.5 dB)"

  const originApiValue =
    origin === "ai_generated"
      ? "AI-Generated"
      : origin === "ai_edited"
        ? "AI-Edited"
        : "Verified Camera Capture"

  const endpointSnippets = activeApp
    ? {
        http: `POST /api/v1/apps/${activeApp.app_slug}/encode\nAuthorization: Bearer ${activeApp.api_key}\n\nfile=@${fileName}\norigin_type="${originApiValue}"`,
        python: `resp = requests.post(\n    "${activeApp.endpoint_url}",\n    headers={"Authorization": "Bearer ${activeApp.api_key}"},\n    files={"file": open("${fileName}", "rb")},\n    data={"origin_type": "${originApiValue}"}\n)`,
        node: `const form = new FormData();\nform.append("file", imageBlob, "${fileName}");\nconst res = await fetch("${activeApp.endpoint_url}", {\n  method: "POST",\n  headers: { Authorization: "Bearer ${activeApp.api_key}" },\n  body: form,\n});`,
      }
    : null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
      {/* COLUMN 1: Controls */}
      <div className="lg:col-span-4 rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">Source Asset</h2>
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-xs text-zinc-400 hover:text-white transition-colors"
            >
              Reset sample
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragOver(false)
              const file = e.dataTransfer.files?.[0]
              if (file) void handleFileSelected(file)
            }}
            className={`cursor-pointer rounded-[10px] border border-dashed p-3 transition-colors bg-[#0b0c10] ${
              isDragOver
                ? "border-[#6366f1]"
                : "border-white/[0.12] hover:border-white/[0.24]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (file) void handleFileSelected(file)
              }}
            />
            <div className="flex items-center gap-3">
              <img
                src={sourceImage}
                alt="Source"
                className="w-14 h-12 rounded-md object-cover border border-white/[0.08] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span className="truncate">{fileName}</span>
                </p>
                <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                  {dimensions.w} × {dimensions.h} · {fileSizeLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">Origin App</Label>
              {activeApp ? (
                <Select
                  value={activeApp.app_slug}
                  onValueChange={(v) => v && onSelectApp(v)}
                >
                  <SelectTrigger className="w-full h-9 bg-[#0b0c10] border-white/[0.08] text-zinc-100 text-xs rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#141417] border-white/[0.1] text-zinc-100">
                    {registeredApps.map((app) => (
                      <SelectItem key={app.app_slug} value={app.app_slug}>
                        {app.app_name} (#{app.tenant_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="h-9 rounded-lg bg-[#0b0c10] border border-white/[0.08] px-3 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">Sample Pixig AI (Webapp)</span>
                  <Link
                    href="/register"
                    className="text-indigo-400 hover:text-indigo-300 text-[11px]"
                  >
                    Connect yours →
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">
                Origin Classification
              </Label>
              <Select
                value={origin}
                onValueChange={(v) => {
                  if (!v) return
                  setOrigin(v as OriginType)
                  setSettingsDirty(true)
                }}
              >
                <SelectTrigger className="w-full h-9 bg-[#0b0c10] border-white/[0.08] text-zinc-100 text-xs rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#141417] border-white/[0.1] text-zinc-100">
                  <SelectItem value="ai_generated">
                    AI-Generated (0001)
                  </SelectItem>
                  <SelectItem value="ai_edited">
                    AI-Edited / Inpainted (0010)
                  </SelectItem>
                  <SelectItem value="verified_camera">
                    Verified Camera Capture (0011)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <Label className="text-zinc-400">Signal Strength</Label>
                <span className="font-mono text-[11px] text-zinc-300">
                  {strengthLabel}
                </span>
              </div>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[strength]}
                onValueChange={(val) => {
                  setStrength(Array.isArray(val) ? val[0] : val)
                  setSettingsDirty(true)
                }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {quotaError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {quotaError}
            </p>
          )}
          {settingsDirty && !isEncoding && (
            <p className="text-[11px] text-amber-300/90">
              Controls updated — click Embed below before downloading.
            </p>
          )}
          <Button
            onClick={() =>
              runEmbed(sourceImage, {
                origin,
                app: activeApp,
                strength,
                fileName,
                register: true,
                useCloudApi: true,
              })
            }
            disabled={isEncoding}
            className="w-full h-10 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-white text-xs font-medium"
          >
            {isEncoding ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                Embedding 100-bit signature...
              </>
            ) : settingsDirty ? (
              "Apply & Re-Embed 100-Bit Signature"
            ) : (
              "Embed 100-Bit Binary Signature"
            )}
          </Button>
          {embedResult && (
            <p className="text-[10px] font-mono text-zinc-500 text-center">
              {embedSourceTag === "cloud"
                ? `Signed via ${activeApp?.app_slug} API`
                : "Signed locally in Webapp Studio"}
            </p>
          )}
        </div>
      </div>

      {/* COLUMN 2: Visual Diff & Export */}
      <div className="lg:col-span-4 rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Bit-Plane Diff</h2>
            <div className="inline-flex p-0.5 rounded-lg bg-[#0b0c10] border border-white/[0.08] text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === "split"
                    ? "bg-[#232329] text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Split
              </button>
              <button
                type="button"
                onClick={() => setViewMode("heatmap")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === "heatmap"
                    ? "bg-[#232329] text-white"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                20x Heatmap
              </button>
            </div>
          </div>

          <div
            ref={splitContainerRef}
            onPointerDown={(e) => {
              if (viewMode !== "split") return
              setIsDraggingSplit(true)
              e.currentTarget.setPointerCapture(e.pointerId)
              updateSplitFromClientX(e.clientX)
            }}
            onPointerMove={(e) => {
              if (!isDraggingSplit || viewMode !== "split") return
              updateSplitFromClientX(e.clientX)
            }}
            onPointerUp={() => setIsDraggingSplit(false)}
            onPointerCancel={() => setIsDraggingSplit(false)}
            className="relative aspect-[3/2] w-full rounded-[10px] overflow-hidden border border-white/[0.08] bg-[#090a10] select-none touch-none"
          >
            {embedResult ? (
              viewMode === "split" ? (
                <>
                  <img
                    src={embedResult.watermarkedDataUrl}
                    alt="Watermarked output"
                    className="absolute inset-0 w-full h-full object-cover"
                    draggable={false}
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{
                      clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                    }}
                  >
                    <img
                      src={embedResult.originalDataUrl}
                      alt="Original input"
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                  </div>

                  <div
                    className="absolute inset-y-0 w-px bg-white/80 pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#1a1a1c] border border-white/40 grid place-items-center shadow">
                      <ArrowRightLeft className="w-3 h-3 text-white" />
                    </div>
                  </div>

                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-zinc-300 pointer-events-none">
                    Original
                  </span>
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white pointer-events-none">
                    Signed
                  </span>
                </>
              ) : (
                <img
                  src={embedResult.diffHeatmapDataUrl}
                  alt="20x amplified bit-delta heatmap"
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              )
            ) : (
              <div className="w-full h-full grid place-items-center text-xs text-zinc-500 font-mono">
                Preparing preview...
              </div>
            )}

            {isEncoding && (
              <div className="absolute inset-0 bg-[#090a10]/70 grid place-items-center">
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/[0.06] border border-white/[0.08] rounded-[10px] bg-[#0b0c10] py-2.5 text-center">
            <div>
              <p className="text-[10px] text-zinc-500">PSNR</p>
              <p className="text-xs font-mono text-white mt-0.5">
                {embedResult ? `${embedResult.psnrDb} dB` : "43.8 dB"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-500">Payload</p>
              <p className="text-xs font-mono text-white mt-0.5">100 bits</p>
            </div>
            <div>
              <p className="text-[10px] text-zinc-500">
                {rateLimitRemaining !== null ? "Quota Left" : "Latency"}
              </p>
              <p className="text-xs font-mono text-white mt-0.5">
                {rateLimitRemaining !== null
                  ? `${rateLimitRemaining.toLocaleString()} left`
                  : embedResult
                    ? `${embedResult.latencyMs} ms`
                    : "38 ms"}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Button
            variant="outline"
            onClick={handleDownloadSigned}
            disabled={!embedResult || isEncoding}
            className="w-full h-9 rounded-[8px] bg-[#1a1a1c] border-white/[0.08] hover:bg-[#232328] text-zinc-100 text-xs"
          >
            <Download className="w-3.5 h-3.5 mr-2" />
            Download Signed PNG
          </Button>
          <Button
            variant="outline"
            onClick={handleCompressAndTest}
            disabled={!embedResult || isEncoding || isCompressing}
            className="w-full h-9 rounded-[8px] bg-transparent border-white/[0.08] hover:bg-white/[0.04] text-zinc-300 hover:text-white text-xs"
          >
            {isCompressing ? (
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
            ) : (
              <ArrowRightLeft className="w-3.5 h-3.5 mr-2" />
            )}
            Compress &amp; Test in Checker →
          </Button>
        </div>
      </div>

      {/* COLUMN 3: 100-Bit Packet & App Endpoint */}
      <div className="lg:col-span-4 space-y-5 flex flex-col">
        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">100-Bit Packet</h2>
            <button
              type="button"
              onClick={() =>
                embedResult && copyText("hex", embedResult.packet.softBindingKey)
              }
              className="inline-flex items-center gap-1.5 font-mono text-xs text-indigo-300 hover:text-white"
            >
              <span>{embedResult?.packet.softBindingKey || "0x9e8a71b2d5cf"}</span>
              {copiedKey === "hex" ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-zinc-500" />
              )}
            </button>
          </div>

          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#0b0c10] gap-0.5">
            <div className="bg-zinc-200" style={{ width: "16%" }} />
            <div className="bg-emerald-400" style={{ width: "4%" }} />
            <div className="bg-amber-400" style={{ width: "12%" }} />
            <div className="bg-[#6366f1]" style={{ width: "48%" }} />
            <div className="bg-zinc-500" style={{ width: "20%" }} />
          </div>

          {embedResult && (
            <div className="divide-y divide-white/[0.06] text-xs">
              <div className="py-2 flex justify-between gap-2">
                <span className="text-zinc-500">Magic (16b)</span>
                <span className="font-mono text-zinc-200">
                  {groupBits(embedResult.packet.magicBits)}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-zinc-500">Origin (4b)</span>
                <span className="font-mono text-zinc-200">
                  {embedResult.packet.originBits} · {embedResult.packet.originLabel}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-zinc-500">Tenant (12b)</span>
                <span className="font-mono text-zinc-200">
                  #{embedResult.packet.tenantCode} ({embedResult.packet.tenantHex})
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-zinc-500">Hex Key (48b)</span>
                <span className="font-mono text-indigo-300">
                  {embedResult.packet.softBindingKey}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-zinc-500">CRC-20 (20b)</span>
                <span className="font-mono text-zinc-400">
                  {embedResult.packet.parityHex}
                </span>
              </div>
              <div className="pt-2 flex justify-between gap-2">
                <span className="text-zinc-500">dHash</span>
                <span className="font-mono text-zinc-400">
                  {embedResult.dHash}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">
              {activeApp ? "App API Endpoint" : "API Endpoint"}
            </h2>
            {endpointSnippets && (
              <button
                type="button"
                onClick={() => copyText("sdk", endpointSnippets[sdkTab])}
                className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
              >
                {copiedKey === "sdk" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {endpointSnippets ? (
            <div className="space-y-3 flex-1 flex flex-col">
              <div className="inline-flex p-0.5 rounded-lg bg-[#0b0c10] border border-white/[0.08] w-fit text-[11px]">
                {(
                  [
                    ["http", "HTTP"],
                    ["python", "Python"],
                    ["node", "Node"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSdkTab(id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      sdkTab === id
                        ? "bg-[#232329] text-white"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <pre className="flex-1 rounded-[10px] bg-[#0b0c10] border border-white/[0.08] p-3 text-[11px] leading-relaxed font-mono text-zinc-300 overflow-x-auto">
                <code>{endpointSnippets[sdkTab]}</code>
              </pre>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <Lock className="w-3.5 h-3.5 text-zinc-500" />
                <span>Sign in to provision a unique endpoint for your app</span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Webapp preview is open to test. Register or sign in to get your
                own Bearer key and endpoint URL.
              </p>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-1.5 w-full h-9 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-xs font-medium text-white transition-colors"
              >
                Get API Endpoint <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
