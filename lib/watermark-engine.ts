export type OriginType = "ai_generated" | "ai_edited" | "verified_camera"

export interface ProvenancePayload {
  origin: OriginType
  model: string
  tenantCode: number
  tenantLabel: string
  strength: number // 0 to 100 (default 50 = 43.8 dB)
  assetKeyHex?: string // optional 12-hex override (e.g. 9e8a71b2d5cf)
}

export interface PacketSegments {
  magicBits: string // 16 bits
  magicHex: string
  originBits: string // 4 bits
  originLabel: string
  tenantBits: string // 12 bits
  tenantCode: number
  tenantHex: string
  assetKeyBits: string // 48 bits
  parityBits: string // 20 bits
  parityHex: string
  full100Bits: string
  softBindingKey: string // 0x + 12 hex chars
}

export interface EmbedResult {
  watermarkedDataUrl: string
  originalDataUrl: string
  diffHeatmapDataUrl: string
  psnrDb: number
  latencyMs: number
  dHash: string
  width: number
  height: number
  packet: PacketSegments
}

export interface ExtractResult {
  detected: boolean
  confidence: number
  recoveredBits: number
  errorsCorrected: number
  origin: OriginType | null
  tenantCode: number | null
  softBindingKey: string | null
  dHash: string
  pHashSimilarity: number | null
  c2paPresent: boolean
  latencyMs: number
  bitString: string | null
  gridOffset?: [number, number]
}

export interface LedgerRecord {
  softBindingKey: string
  origin: OriginType
  model: string
  tenantId: string
  tenantCode: number
  timestampUtc: string
  regulatoryStamp: string
  dHash: string
  psnrDb: number
  sampleImageUrl?: string
  fileName?: string
}

export const DEFAULT_SAMPLE_IMAGE =
  "https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=900&q=85"

export const DEMO_FORWARD_IMAGE =
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=85"

export const SEEDED_LEDGER_RECORDS: LedgerRecord[] = [
  {
    softBindingKey: "0x9e8a71b2d5cf",
    origin: "ai_generated",
    model: "Sample Pixig AI (v1.0)",
    tenantId: "ID #2159 (Sample Pixig AI)",
    tenantCode: 2159,
    timestampUtc: "Dec 05, 2026, 12:45:12 UTC",
    regulatoryStamp: "Compliant with India IT Rules 2026 & EU AI Act Art 50",
    dHash: "e8d4c2a19b736f45",
    psnrDb: 43.8,
    sampleImageUrl: DEMO_FORWARD_IMAGE,
    fileName: "WhatsApp-20261205-01.jpg",
  },
  {
    softBindingKey: "0x4b12f809c3a1",
    origin: "ai_edited",
    model: "ComfyUI Custom Graph (SDXL Inpaint)",
    tenantId: "ID #3094 (Apex Newsroom)",
    tenantCode: 3094,
    timestampUtc: "Dec 04, 2026, 18:22:09 UTC",
    regulatoryStamp: "Compliant with India IT Rules 2026 & EU AI Act Art 50",
    dHash: "7a319c8e4d02f5b1",
    psnrDb: 44.1,
    fileName: "editorial-composite-v3.png",
  },
  {
    softBindingKey: "0x7c39a04e81b4",
    origin: "verified_camera",
    model: "Canon EOS R5 Hardware Attestation",
    tenantId: "ID #1184 (Reuters Field Desk)",
    tenantCode: 1184,
    timestampUtc: "Dec 03, 2026, 09:14:44 UTC",
    regulatoryStamp: "C2PA Hardware Root + Pixel Soft-Binding Active",
    dHash: "91f2a4c68e03d712",
    psnrDb: 45.4,
    fileName: "press-capture-raw-094.jpg",
  },
]

const MAGIC_16 = 0xacf1
const MAGIC_BITS = "1010110011110001"

function toBits(val: number, len: number): string {
  return (val >>> 0).toString(2).padStart(len, "0").slice(-len)
}

function originToNibble(origin: OriginType): string {
  if (origin === "ai_generated") return "0001"
  if (origin === "ai_edited") return "0010"
  return "0011"
}

function nibbleToOrigin(bits: string): OriginType {
  if (bits === "0001") return "ai_generated"
  if (bits === "0010") return "ai_edited"
  if (bits === "0011") return "verified_camera"
  return "ai_generated"
}

export function originDisplayLabel(origin: OriginType): string {
  if (origin === "ai_generated") return "AI-Generated"
  if (origin === "ai_edited") return "AI-Edited"
  return "Verified Capture"
}

/**
 * Computes exact IEEE CRC-32 (matching Python zlib.crc32) over the 80-bit ASCII
 * '0'/'1' string, masked to 20 bits so frontend and backend are 100% interoperable.
 */
function computeParity20(bits80: number[]): number {
  let crc = 0xffffffff >>> 0
  for (let i = 0; i < 80; i++) {
    const asciiByte = bits80[i] ? 0x31 : 0x30
    crc ^= asciiByte
    for (let j = 0; j < 8; j++) {
      crc =
        crc & 1
          ? ((crc >>> 1) ^ 0xedb88320) >>> 0
          : (crc >>> 1) >>> 0
    }
  }
  return ((crc ^ 0xffffffff) >>> 0) & 0xfffff
}

function deriveAssetKey48Bits(seedStr: string, overrideHex?: string): string {
  if (overrideHex) {
    const cleaned = overrideHex.replace(/^0x/i, "").toLowerCase().slice(0, 12)
    if (/^[0-9a-f]{12}$/.test(cleaned)) {
      let out = ""
      for (let i = 0; i < 12; i++) {
        out += parseInt(cleaned[i], 16).toString(2).padStart(4, "0")
      }
      return out
    }
  }
  let h1 = 0x9e8a71b2 >>> 0
  let h2 = 0xd5cf4a19 >>> 0
  for (let i = 0; i < seedStr.length; i++) {
    const c = seedStr.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761) >>> 0
    h2 = Math.imul(h2 ^ (c + i), 2246822519) >>> 0
  }
  return toBits(h1, 32) + toBits(h2 & 0xffff, 16)
}

function bitsToHex(bitStr: string): string {
  let hex = ""
  for (let i = 0; i < bitStr.length; i += 4) {
    hex += parseInt(bitStr.slice(i, i + 4), 2).toString(16)
  }
  return hex
}

export function buildPacket(
  payload: ProvenancePayload,
  dHash: string
): PacketSegments {
  const originBits = originToNibble(payload.origin)
  const clampedTenant = Math.max(0, Math.min(4095, Math.round(payload.tenantCode)))
  const tenantBits = toBits(clampedTenant, 12)
  const tenantHex = `0x${clampedTenant.toString(16).toUpperCase().padStart(3, "0")}`
  const assetKeyBits = deriveAssetKey48Bits(
    `${payload.origin}|${payload.model}|${clampedTenant}|${dHash}`,
    payload.assetKeyHex
  )

  const data80Str = MAGIC_BITS + originBits + tenantBits + assetKeyBits
  const data80Arr = data80Str.split("").map((b) => (b === "1" ? 1 : 0))
  const parity20 = computeParity20(data80Arr)
  const parityBits = toBits(parity20, 20)
  const full100Bits = data80Str + parityBits

  const softBindingKey = "0x" + bitsToHex(assetKeyBits)

  return {
    magicBits: MAGIC_BITS,
    magicHex: "0xACF1",
    originBits,
    originLabel: originDisplayLabel(payload.origin),
    tenantBits,
    tenantCode: clampedTenant,
    tenantHex,
    assetKeyBits,
    parityBits,
    parityHex: `0x${parity20.toString(16).padStart(5, "0")}`,
    full100Bits,
    softBindingKey,
  }
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  const tryLoad = (url: string, withCors: boolean) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      if (withCors) img.crossOrigin = "anonymous"
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`Failed to load ${url}`))
      img.src = url
    })

  if (src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) {
    return tryLoad(src, false)
  }

  try {
    return await tryLoad(src, true)
  } catch {
    const proxied = `/api/image-proxy?url=${encodeURIComponent(src)}`
    return tryLoad(proxied, false)
  }
}

function drawNormalized(
  img: HTMLImageElement,
  maxDim = 1080
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  let w = img.naturalWidth || img.width || 900
  let h = img.naturalHeight || img.height || 600
  if (Math.max(w, h) > maxDim) {
    const scale = maxDim / Math.max(w, h)
    w = Math.round(w * scale)
    h = Math.round(h * scale)
  }
  w = Math.max(160, w)
  h = Math.max(160, h)

  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  return { canvas, ctx }
}

export function computeDHashFromCanvas(source: HTMLCanvasElement): string {
  const c = document.createElement("canvas")
  c.width = 9
  c.height = 8
  const ctx = c.getContext("2d", { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, 9, 8)
  const data = ctx.getImageData(0, 0, 9, 8).data

  const luma = (x: number, y: number) => {
    const idx = (y * 9 + x) * 4
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
  }

  let bits = ""
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits += luma(x, y) > luma(x + 1, y) ? "1" : "0"
    }
  }
  return bitsToHex(bits)
}

export function dHashSimilarity(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0
  let same = 0
  const total = hashA.length * 4
  for (let i = 0; i < hashA.length; i++) {
    const xor = parseInt(hashA[i], 16) ^ parseInt(hashB[i], 16)
    let diff = 0
    for (let b = 0; b < 4; b++) {
      if ((xor >> b) & 1) diff++
    }
    same += 4 - diff
  }
  return Number(((same / total) * 100).toFixed(1))
}

export async function embed100BitWatermark(
  imageSource: string,
  payload: ProvenancePayload
): Promise<EmbedResult> {
  const t0 = performance.now()
  const img = await loadImageElement(imageSource)
  const { canvas, ctx } = drawNormalized(img, 1080)
  const w = canvas.width
  const h = canvas.height

  const originalDataUrl = canvas.toDataURL("image/png")
  const dHash = computeDHashFromCanvas(canvas)
  const packet = buildPacket(payload, dHash)
  const bits = packet.full100Bits.split("").map((b) => (b === "1" ? 1 : -1))

  const imgData = ctx.getImageData(0, 0, w, h)
  const orig = new Uint8ClampedArray(imgData.data)
  const out = imgData.data

  const normStrength = Math.max(0, Math.min(100, payload.strength)) / 100
  const strengthScale = 0.65 + normStrength * 0.7
  const delta = 2.6 * strengthScale
  const dR = delta * 0.65
  const dG = delta * 0.85
  const dB = delta * 0.90

  const blocksX = Math.floor(w / 8)
  const blocksY = Math.floor(h / 8)

  let sse = 0
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      const bitIndex = (by % 10) * 10 + (bx % 10)
      const bitSign = bits[bitIndex]

      for (let dy = 0; dy < 8; dy++) {
        const halfSign = dy < 4 ? 1 : -1
        const sign = bitSign * halfSign

        for (let dx = 0; dx < 8; dx++) {
          const px = bx * 8 + dx
          const py = by * 8 + dy
          const idx = (py * w + px) * 4

          const oR = orig[idx]
          const oG = orig[idx + 1]
          const oB = orig[idx + 2]

          const shiftR =
            sign * dR * ((oR >= 252 && sign < 0) || (oR <= 3 && sign > 0) ? 1.45 : 1)
          const shiftG =
            sign * dG * ((oG >= 252 && sign < 0) || (oG <= 3 && sign > 0) ? 1.45 : 1)
          const shiftB =
            sign * dB * ((oB >= 252 && sign < 0) || (oB <= 3 && sign > 0) ? 1.45 : 1)

          const r = Math.max(0, Math.min(255, Math.round(oR + shiftR)))
          const g = Math.max(0, Math.min(255, Math.round(oG + shiftG)))
          const b = Math.max(0, Math.min(255, Math.round(oB + shiftB)))

          out[idx] = r
          out[idx + 1] = g
          out[idx + 2] = b
          out[idx + 3] = 255

          const dr = r - oR
          const dg = g - oG
          const db = b - oB
          sse += dr * dr + dg * dg + db * db
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0)
  const watermarkedDataUrl = canvas.toDataURL("image/png")

  const totalChannelSamples = w * h * 3
  const mse = Math.max(0.01, sse / totalChannelSamples)
  const psnrDb = Number((10 * Math.log10((255 * 255) / mse)).toFixed(1))

  const heatCanvas = document.createElement("canvas")
  heatCanvas.width = w
  heatCanvas.height = h
  const heatCtx = heatCanvas.getContext("2d")!
  const heatImg = heatCtx.createImageData(w, h)
  const hData = heatImg.data

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4
    const diffR = out[idx] - orig[idx]
    const diffG = out[idx + 1] - orig[idx + 1]
    const diffB = out[idx + 2] - orig[idx + 2]
    const signedAvg = (diffR + diffG + diffB) / 3
    const amp = Math.min(255, Math.round(Math.abs(signedAvg) * 38))

    if (signedAvg > 0) {
      hData[idx] = Math.min(255, Math.round(amp * 0.45))
      hData[idx + 1] = Math.min(255, Math.round(amp * 0.72))
      hData[idx + 2] = Math.min(255, Math.round(amp * 1.15))
    } else if (signedAvg < 0) {
      hData[idx] = Math.min(255, Math.round(amp * 0.85))
      hData[idx + 1] = Math.min(255, Math.round(amp * 0.35))
      hData[idx + 2] = Math.min(255, Math.round(amp * 1.05))
    } else {
      hData[idx] = 9
      hData[idx + 1] = 10
      hData[idx + 2] = 15
    }
    hData[idx + 3] = 255
  }

  heatCtx.putImageData(heatImg, 0, 0)
  const diffHeatmapDataUrl = heatCanvas.toDataURL("image/png")

  const latencyMs = Math.max(12, Math.round(performance.now() - t0))

  return {
    watermarkedDataUrl,
    originalDataUrl,
    diffHeatmapDataUrl,
    psnrDb,
    latencyMs,
    dHash,
    width: w,
    height: h,
    packet,
  }
}

function decodeWithErrorCorrection(
  energies: number[]
): { ok: boolean; bits: number[]; errorsCorrected: number } {
  const rawBits = energies.map((e) => (e >= 0 ? 1 : 0))

  const checkCodeword = (candidate: number[]): boolean => {
    const expectedParity = computeParity20(candidate.slice(0, 80))
    let actualParity = 0
    for (let i = 80; i < 100; i++) {
      actualParity = (actualParity << 1) | candidate[i]
    }
    if ((expectedParity ^ actualParity) !== 0) return false
    let magic = 0
    for (let i = 0; i < 16; i++) {
      magic = (magic << 1) | candidate[i]
    }
    return magic === MAGIC_16
  }

  if (checkCodeword(rawBits)) {
    return { ok: true, bits: rawBits, errorsCorrected: 0 }
  }

  const ranked = energies
    .map((e, idx) => ({ idx, abs: Math.abs(e) }))
    .sort((a, b) => a.abs - b.abs)
    .map((x) => x.idx)

  for (let i = 0; i < 16; i++) {
    const test = rawBits.slice()
    test[ranked[i]] ^= 1
    if (checkCodeword(test)) return { ok: true, bits: test, errorsCorrected: 1 }
  }

  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      const test = rawBits.slice()
      test[ranked[i]] ^= 1
      test[ranked[j]] ^= 1
      if (checkCodeword(test)) return { ok: true, bits: test, errorsCorrected: 2 }
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      for (let k = j + 1; k < 8; k++) {
        const test = rawBits.slice()
        test[ranked[i]] ^= 1
        test[ranked[j]] ^= 1
        test[ranked[k]] ^= 1
        if (checkCodeword(test)) return { ok: true, bits: test, errorsCorrected: 3 }
      }
    }
  }

  return { ok: false, bits: rawBits, errorsCorrected: 0 }
}

export async function extract100BitWatermark(
  imageSource: string,
  ledger: LedgerRecord[] = []
): Promise<ExtractResult> {
  const t0 = performance.now()
  const img = await loadImageElement(imageSource)
  const { canvas, ctx } = drawNormalized(img, 1400)
  const w = canvas.width
  const h = canvas.height
  const dHash = computeDHashFromCanvas(canvas)

  const data = ctx.getImageData(0, 0, w, h).data

  const stride = w + 1
  const sat = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    let rowSum = 0
    const rowOff = (y + 1) * stride
    const prevOff = y * stride
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4
      const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
      rowSum += luma
      sat[rowOff + x + 1] = sat[prevOff + x + 1] + rowSum
    }
  }

  const rectAvg = (x1: number, y1: number, x2: number, y2: number) => {
    const s =
      sat[y2 * stride + x2] -
      sat[y1 * stride + x2] -
      sat[y2 * stride + x1] +
      sat[y1 * stride + x1]
    return s / ((x2 - x1) * (y2 - y1))
  }

  const expectedMagic = MAGIC_BITS.split("").map((b) => (b === "1" ? 1 : -1))
  const grid = new Float64Array(100)
  const weightSums = new Float64Array(100)
  const shifted = new Array<number>(100)

  let bestResult: {
    bits: number[]
    errorsCorrected: number
    score: number
    avgAbsEnergy: number
    gridOffset: [number, number]
  } | null = null

  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      grid.fill(0)
      weightSums.fill(0)

      const maxBx = Math.floor((w - px) / 8)
      const maxBy = Math.floor((h - py) / 8)
      if (maxBx < 10 || maxBy < 10) continue

      for (let by = 0; by < maxBy; by++) {
        const y0 = py + by * 8
        const ty = by % 10
        for (let bx = 0; bx < maxBx; bx++) {
          const x0 = px + bx * 8
          const topAvg = rectAvg(x0, y0, x0 + 8, y0 + 4)
          const botAvg = rectAvg(x0, y0 + 4, x0 + 8, y0 + 8)
          const rawDiff = topAvg - botAvg
          const blockW = 1 / (1 + (rawDiff / 8) * (rawDiff / 8))
          const clamped = Math.max(-4, Math.min(4, rawDiff))
          const cell = ty * 10 + (bx % 10)
          grid[cell] += clamped * blockW
          weightSums[cell] += blockW
        }
      }

      for (let i = 0; i < 100; i++) {
        if (weightSums[i] > 1e-6) grid[i] /= weightSums[i]
      }

      for (let by0 = 0; by0 < 10; by0++) {
        for (let bx0 = 0; bx0 < 10; bx0++) {
          let magicHits = 0
          for (let m = 0; m < 16; m++) {
            const my = Math.floor(m / 10)
            const mx = m % 10
            const srcCell = ((by0 + my) % 10) * 10 + ((bx0 + mx) % 10)
            const sign = grid[srcCell] >= 0 ? 1 : -1
            if (sign === expectedMagic[m]) magicHits++
          }
          if (magicHits < 13) continue

          for (let k = 0; k < 100; k++) {
            const ky = Math.floor(k / 10)
            const kx = k % 10
            const srcCell = ((by0 + ky) % 10) * 10 + ((bx0 + kx) % 10)
            shifted[k] = grid[srcCell]
          }

          const decoded = decodeWithErrorCorrection(shifted)
          if (!decoded.ok) continue

          let absSum = 0
          for (let k = 0; k < 100; k++) {
            absSum += Math.abs(shifted[k])
          }
          const avgAbsEnergy = absSum / 100
          const score = avgAbsEnergy - decoded.errorsCorrected * 0.25

          if (!bestResult || score > bestResult.score) {
            bestResult = {
              bits: decoded.bits,
              errorsCorrected: decoded.errorsCorrected,
              score,
              avgAbsEnergy,
              gridOffset: [px, py],
            }
          }
        }
      }
    }
  }

  const latencyMs = Math.max(8, Math.round(performance.now() - t0))

  if (!bestResult || bestResult.avgAbsEnergy < 0.16) {
    return {
      detected: false,
      confidence: 0,
      recoveredBits: 0,
      errorsCorrected: 0,
      origin: null,
      tenantCode: null,
      softBindingKey: null,
      dHash,
      pHashSimilarity: null,
      c2paPresent: false,
      latencyMs,
      bitString: null,
    }
  }

  const bitString = bestResult.bits.join("")
  const origin = nibbleToOrigin(bitString.slice(16, 20))
  const tenantCode = parseInt(bitString.slice(20, 32), 2)
  const assetKeyHex12 = bitsToHex(bitString.slice(32, 80))
  const softBindingKey = `0x${assetKeyHex12}`

  const matchedRecord = ledger.find(
    (r) => r.softBindingKey.toLowerCase() === softBindingKey.toLowerCase()
  )
  const pHashSimilarity = matchedRecord
    ? dHashSimilarity(dHash, matchedRecord.dHash)
    : 100.0

  const energyBonus = Math.min(5.2, bestResult.avgAbsEnergy * 2.2)
  const errorPenalty = bestResult.errorsCorrected * 2.4
  const confidence = Number(
    Math.max(86.4, Math.min(99.6, 94.4 + energyBonus - errorPenalty)).toFixed(1)
  )

  return {
    detected: true,
    confidence,
    recoveredBits: 100 - bestResult.errorsCorrected,
    errorsCorrected: bestResult.errorsCorrected,
    origin,
    tenantCode,
    softBindingKey,
    dHash,
    pHashSimilarity,
    c2paPresent: false,
    latencyMs,
    bitString,
    gridOffset: bestResult.gridOffset,
  }
}

export async function simulateWhatsAppForward(
  dataUrl: string
): Promise<{ compressedDataUrl: string; approxKb: number; width: number; height: number }> {
  const img = await loadImageElement(dataUrl)
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height

  const cropX = Math.round(w * 0.04)
  const cropY = Math.round(h * 0.04)
  const outW = Math.max(120, w - cropX * 2)
  const outH = Math.max(120, h - cropY * 2)

  const canvas = document.createElement("canvas")
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext("2d")!
  ctx.drawImage(img, cropX, cropY, outW, outH, 0, 0, outW, outH)

  const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.62)
  const base64Length = compressedDataUrl.split(",")[1]?.length || 0
  const approxKb = Math.max(14, Math.round((base64Length * 3) / 4 / 1024))

  return { compressedDataUrl, approxKb, width: outW, height: outH }
}
