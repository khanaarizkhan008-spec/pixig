"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Smartphone,
  Upload,
  X,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { API_BASE_URL } from "@/lib/pixig-session"
import {
  DEMO_FORWARD_IMAGE,
  ExtractResult,
  LedgerRecord,
  OriginType,
  dHashSimilarity,
  embed100BitWatermark,
  extract100BitWatermark,
  originDisplayLabel,
  simulateWhatsAppForward,
} from "@/lib/watermark-engine"

export interface IncomingCheckerAsset {
  id: number
  imageSrc: string
  fileName: string
  approxKb: number
  wasCompressed: boolean
}

interface ForensicCheckerProps {
  ledger: LedgerRecord[]
  incomingAsset: IncomingCheckerAsset | null
}

interface ResolvedLedgerDetails {
  primaryToolModel: string
  originIntent: string
  timestampUtc: string
  originAccount: string
  regulatoryStamp: string
}

function mapStatusBadgeToOrigin(badge: string): OriginType | null {
  if (badge === "AI-GENERATED") return "ai_generated"
  if (badge === "AI-EDITED") return "ai_edited"
  if (badge === "VERIFIED CAPTURE") return "verified_camera"
  return null
}

const EMPTY_VERIFY_RESULT: ExtractResult = {
  detected: false,
  confidence: 0,
  recoveredBits: 0,
  errorsCorrected: 0,
  origin: null,
  tenantCode: null,
  softBindingKey: null,
  dHash: "0000000000000000",
  pHashSimilarity: null,
  c2paPresent: false,
  latencyMs: 0,
  bitString: null,
  gridOffset: [0, 0],
}

export function ForensicChecker({
  ledger,
  incomingAsset,
}: ForensicCheckerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const didInitRef = useRef<boolean>(false)

  const [previewSrc, setPreviewSrc] = useState<string>(DEMO_FORWARD_IMAGE)
  const [fileName, setFileName] = useState<string>("WhatsApp-20261205-01.jpg")
  const [fileKb, setFileKb] = useState<number>(112)
  const [wasCompressed, setWasCompressed] = useState<boolean>(true)
  const [isDemoCase, setIsDemoCase] = useState<boolean>(true)

  const [isScanning, setIsScanning] = useState<boolean>(false)
  const [isDragOver, setIsDragOver] = useState<boolean>(false)
  const [result, setResult] = useState<ExtractResult>(EMPTY_VERIFY_RESULT)
  const [remoteLedgerDetails, setRemoteLedgerDetails] =
    useState<ResolvedLedgerDetails | null>(null)
  const [copiedCode, setCopiedCode] = useState<boolean>(false)

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
    }
  }, [])

  const runVerification = useCallback(
    async (file: File | Blob, filename: string, compressedHint?: boolean) => {
      const nextUrl = URL.createObjectURL(file)
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
      objectUrlRef.current = nextUrl

      const isJpeg =
        compressedHint ??
        (file.type === "image/jpeg" || /\.jpe?g$/i.test(filename))

      setIsScanning(true)
      setPreviewSrc(nextUrl)
      setFileName(filename)
      setFileKb(Math.max(1, Math.round(file.size / 1024)))
      setWasCompressed(isJpeg)
      setRemoteLedgerDetails(null)

      const t0 = performance.now()
      try {
        try {
          const formData = new FormData()
          formData.append("file", file, filename)

          const verifyResp = await fetch(`${API_BASE_URL}/api/v1/verify`, {
            method: "POST",
            body: formData,
          })

          if (verifyResp.ok) {
            const data = await verifyResp.json()
            const ext = data.extraction
            const latencyMs = Math.max(8, Math.round(performance.now() - t0))

            if (!data.detected) {
              setResult({
                detected: false,
                confidence: 0,
                recoveredBits: 0,
                errorsCorrected: ext?.pixel_signature?.magic_errors ?? 0,
                origin: null,
                tenantCode: null,
                softBindingKey: null,
                dHash: ext?.visual_integrity?.current_dhash || "0000000000000000",
                pHashSimilarity: ext?.visual_integrity?.similarity_percent ?? null,
                c2paPresent: Boolean(ext?.c2pa_manifest?.present),
                latencyMs,
                bitString: null,
                gridOffset: ext?.pixel_signature?.grid_offset || [0, 0],
              })
              return
            }

            const localMatch = ext.soft_binding_key
              ? ledger.find(
                  (r) =>
                    r.softBindingKey.toLowerCase() ===
                    String(ext.soft_binding_key).toLowerCase()
                )
              : undefined
            const resolvedSimilarity =
              ext.visual_integrity.similarity_percent ??
              (localMatch
                ? dHashSimilarity(
                    ext.visual_integrity.current_dhash,
                    localMatch.dHash
                  )
                : 100.0)

            setResult({
              detected: true,
              confidence: data.confidence,
              recoveredBits: ext.pixel_signature.recovered_bits,
              errorsCorrected: ext.pixel_signature.magic_errors,
              origin: mapStatusBadgeToOrigin(data.status_badge),
              tenantCode: localMatch?.tenantCode ?? null,
              softBindingKey: ext.soft_binding_key,
              dHash: ext.visual_integrity.current_dhash,
              pHashSimilarity: resolvedSimilarity,
              c2paPresent: ext.c2pa_manifest.present,
              latencyMs,
              bitString: ext.pixel_signature.bit_string ?? null,
              gridOffset: ext.pixel_signature.grid_offset || [0, 0],
            })
            if (data.ledger_details) {
              setRemoteLedgerDetails({
                primaryToolModel: data.ledger_details.primary_tool_model,
                originIntent: data.ledger_details.origin_intent,
                timestampUtc: data.ledger_details.timestamp_utc,
                originAccount: data.ledger_details.origin_account,
                regulatoryStamp: data.ledger_details.regulatory_stamp,
              })
            }
            return
          }
        } catch {
          // Backend unreachable -> fall through to client-side pixel decoder
        }

        const res = await extract100BitWatermark(nextUrl, ledger)
        setResult(res)
      } catch (err) {
        console.error("Verification failed:", err)
      } finally {
        setIsScanning(false)
      }
    },
    [ledger]
  )

  useEffect(() => {
    if (incomingAsset) {
      didInitRef.current = true
      const timer = window.setTimeout(async () => {
        try {
          const resp = await fetch(incomingAsset.imageSrc)
          const blob = await resp.blob()
          setIsDemoCase(false)
          await runVerification(
            blob,
            incomingAsset.fileName,
            incomingAsset.wasCompressed
          )
        } catch (err) {
          console.error("Failed to verify incoming asset:", err)
        }
      }, 0)
      return () => window.clearTimeout(timer)
    }

    if (didInitRef.current) return
    didInitRef.current = true
    const initTimer = window.setTimeout(async () => {
      try {
        const embedded = await embed100BitWatermark(DEMO_FORWARD_IMAGE, {
          origin: "ai_generated",
          model: "Sample Pixig AI (v1.0)",
          tenantCode: 2159,
          tenantLabel: "Sample Pixig AI",
          strength: 55,
          assetKeyHex: "9e8a71b2d5cf",
        })
        const { compressedDataUrl } = await simulateWhatsAppForward(
          embedded.watermarkedDataUrl
        )
        const resp = await fetch(compressedDataUrl)
        const blob = await resp.blob()
        setIsDemoCase(true)
        await runVerification(blob, "WhatsApp-20261205-01.jpg", true)
      } catch {
        // Ignore initial sample preload failure
      }
    }, 0)
    return () => window.clearTimeout(initTimer)
  }, [incomingAsset, runVerification])

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith("image/")) return
    setIsDemoCase(false)
    void runVerification(file, file.name)
  }

  const handleSimulateWhatsApp = async () => {
    setIsScanning(true)
    try {
      let sourceForCompress = previewSrc
      if (isDemoCase) {
        const embedded = await embed100BitWatermark(DEMO_FORWARD_IMAGE, {
          origin: "ai_generated",
          model: "Sample Pixig AI (v1.0)",
          tenantCode: 2159,
          tenantLabel: "Sample Pixig AI",
          strength: 55,
          assetKeyHex: "9e8a71b2d5cf",
        })
        sourceForCompress = embedded.watermarkedDataUrl
      }

      const base = fileName.replace(/\.[^.]+$/, "")
      const fallbackName = base.startsWith("WhatsApp-")
        ? `${base}-recompressed.jpg`
        : `WhatsApp-${base}.jpg`

      try {
        const imgResp = await fetch(sourceForCompress)
        const blob = await imgResp.blob()
        const form = new FormData()
        form.append("file", blob, fileName)

        const simResp = await fetch(`${API_BASE_URL}/api/v1/simulate-forward`, {
          method: "POST",
          body: form,
        })
        if (simResp.ok) {
          const simData = await simResp.json()
          const degradedBlob = await (await fetch(simData.image_base64)).blob()
          setIsDemoCase(false)
          await runVerification(
            degradedBlob,
            simData.filename || fallbackName,
            true
          )
          return
        }
      } catch {
        // Backend offline -> fall back to client-side forward simulation
      }

      const { compressedDataUrl } =
        await simulateWhatsAppForward(sourceForCompress)
      const fallbackBlob = await (await fetch(compressedDataUrl)).blob()
      setIsDemoCase(false)
      await runVerification(fallbackBlob, fallbackName, true)
    } finally {
      setIsScanning(false)
    }
  }

  const matchedRecord = result.softBindingKey
    ? ledger.find(
        (r) =>
          r.softBindingKey.toLowerCase() ===
          result.softBindingKey?.toLowerCase()
      )
    : undefined

  const resolvedDetails: ResolvedLedgerDetails | null =
    remoteLedgerDetails ||
    (matchedRecord
      ? {
          primaryToolModel: matchedRecord.model,
          originIntent:
            matchedRecord.origin === "ai_generated"
              ? "Synthetic Creation / AI Edit"
              : originDisplayLabel(matchedRecord.origin),
          timestampUtc: matchedRecord.timestampUtc,
          originAccount: matchedRecord.tenantId,
          regulatoryStamp: matchedRecord.regulatoryStamp,
        }
      : null)

  const statusLabel = !result.detected
    ? "NO WATERMARK FOUND"
    : result.origin === "ai_edited"
      ? "AI-EDITED"
      : result.origin === "verified_camera"
        ? "VERIFIED CAPTURE"
        : "AI-GENERATED"

  const apiCode = `Pixig.verify("${fileName}")`

  const handleCopyCode = () => {
    navigator.clipboard.writeText(apiCode)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 1600)
  }

  const integrityText = () => {
    if (!result.detected) return "No matching ledger hash"
    const sim = result.pHashSimilarity ?? 100
    if (sim >= 97 && !wasCompressed) {
      return `Intact Original (${sim.toFixed(1)}% pHash match)`
    }
    return `Modified / Cropped (${sim.toFixed(1)}% pHash similarity)`
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
      {/* COLUMN 1: Input Frame */}
      <div className="lg:col-span-4 rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Inspect Image</h2>
            <span className="text-[11px] font-mono text-zinc-500">
              {fileKb} KB
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (file) handleFileUpload(file)
              }}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 bg-[#1a1a1c] border-white/[0.08] hover:bg-[#232328] text-zinc-100 text-xs rounded-lg"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Upload
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleSimulateWhatsApp}
              disabled={isScanning}
              className="h-8 bg-[#1a1a1c] border-white/[0.08] hover:bg-[#232328] text-zinc-300 text-xs rounded-lg"
            >
              <Smartphone className="w-3.5 h-3.5 mr-1.5" />
              Simulate WhatsApp
            </Button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragOver(false)
              const file = e.dataTransfer.files?.[0]
              if (file) handleFileUpload(file)
            }}
            className={`relative aspect-[4/3] w-full rounded-[10px] border overflow-hidden bg-[#090a10] transition-colors ${
              isDragOver ? "border-[#6366f1]" : "border-white/[0.08]"
            }`}
          >
            <img
              src={previewSrc}
              alt="Inspected asset"
              className="w-full h-full object-cover"
            />

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative w-32 h-24">
                <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-white/80" />
                <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-white/80" />
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-white/80" />
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-white/80" />
              </div>
            </div>

            {isScanning && (
              <div className="absolute inset-0 bg-[#090a10]/55 pointer-events-none">
                <div className="pixig-scan-line absolute left-3 right-3 h-0.5 bg-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded bg-black/75 px-2 py-1 text-[10px] font-mono text-zinc-200">
                  <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
                  <span>Scanning 8×8 grid...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] font-mono text-zinc-500 truncate">
          {fileName}
        </p>
      </div>

      {/* COLUMN 2: Verification Output */}
      <div className="lg:col-span-4 rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-white">Verification</h2>
          <span
            className={`text-[11px] font-mono ${
              result.detected ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Signal Confidence</span>
            <span className="font-mono text-white">
              {result.confidence.toFixed(1)}%
            </span>
          </div>
          <Progress
            value={result.confidence}
            className="h-1.5 bg-[#1b1c22] [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-[#1b1c22] [&_[data-slot=progress-indicator]]:bg-emerald-500"
          />
        </div>

        <div className="divide-y divide-white/[0.06] text-xs">
          <div className="py-3 flex items-start gap-2.5">
            {result.detected ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
            )}
            <div>
              <p className="text-white font-medium">
                {result.detected
                  ? "100-Bit Pixel Signature Detected"
                  : "No Pixel Signature Found"}
              </p>
              <p className="text-zinc-500 mt-0.5">
                {result.detected
                  ? `${result.recoveredBits}/100 bits recovered (${result.errorsCorrected} repaired${result.gridOffset ? ` · grid ${result.gridOffset[0]},${result.gridOffset[1]}px` : ""})`
                  : "No matching 0xACF1 header and CRC-20 checksum"}
              </p>
            </div>
          </div>

          <div className="py-3 flex items-center justify-between gap-2">
            <span className="text-zinc-400">Lookup Key</span>
            <code className="font-mono text-indigo-300">
              {result.softBindingKey || "—"}
            </code>
          </div>

          <div className="py-3 flex items-start gap-2.5">
            <X className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-zinc-300">C2PA / EXIF Manifest</p>
              <p className="text-zinc-500 mt-0.5">
                {result.detected
                  ? "Stripped on re-upload (recovered from pixels)"
                  : "Not present"}
              </p>
            </div>
          </div>

          <div className="pt-3 flex items-start gap-2.5">
            {result.detected && (result.pHashSimilarity ?? 100) >= 97 && !wasCompressed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            )}
            <div>
              <p className="text-zinc-300">Visual Integrity</p>
              <p className="text-zinc-500 mt-0.5">{integrityText()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* COLUMN 3: Ledger Resolution */}
      <div className="lg:col-span-4 space-y-5 flex flex-col">
        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 flex-1 space-y-4">
          <h2 className="text-sm font-medium text-white">Ledger Record</h2>

          {result.detected && resolvedDetails ? (
            <div className="divide-y divide-white/[0.06] text-xs">
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-zinc-500">Model</span>
                <span className="text-white text-right">
                  {resolvedDetails.primaryToolModel}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-zinc-500">Intent</span>
                <span className="text-zinc-200 text-right">
                  {resolvedDetails.originIntent}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-zinc-500">Timestamp</span>
                <span className="font-mono text-zinc-300 text-right">
                  {resolvedDetails.timestampUtc}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-zinc-500">Account</span>
                <span className="font-mono text-zinc-300 text-right">
                  {resolvedDetails.originAccount}
                </span>
              </div>
              <div className="pt-2.5">
                <span className="text-zinc-500 block mb-1">Compliance</span>
                <span className="text-emerald-400">
                  {resolvedDetails.regulatoryStamp}
                </span>
              </div>
            </div>
          ) : result.detected ? (
            <div className="text-xs text-zinc-400 space-y-1.5">
              <p className="text-zinc-200">
                Signature recovered ({result.softBindingKey}).
              </p>
              <p>
                Origin:{" "}
                {result.origin ? originDisplayLabel(result.origin) : "Unknown"}
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 leading-relaxed">
              Sign an image in AI Bit Changer and forward or upload it here to
              inspect recovered provenance.
            </p>
          )}
        </div>

        <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">Verify SDK</h2>
            <button
              type="button"
              onClick={handleCopyCode}
              className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <pre className="rounded-[10px] bg-[#0b0c10] border border-white/[0.08] p-3 font-mono text-xs text-zinc-300 overflow-x-auto">
            <code>{apiCode}</code>
          </pre>
        </div>
      </div>
    </div>
  )
}
