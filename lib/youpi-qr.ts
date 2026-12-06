import { qrcode } from "@/lib/youpi-qr-lib"

export const PIXIG_YOUPI_VPA = "8148050925@ptyes"
export const PIXIG_CONTACT_WHATSAPP = "8148050925"
export const PIXIG_CONTACT_EMAIL = "khanaarizkhan008@gmail.com"
export const DEFAULT_USD_TO_INR_RATE = 84.5

/**
 * Generates an ISO/IEC 18004 vector SVG QR code matching YouPI-PG's packages/core/src/qr.js.
 */
export function generateYoupiQrSvg(
  text: string,
  boxSize = 220,
  errorCorrection: "L" | "M" | "Q" | "H" = "M"
): string {
  const qr = qrcode(0, errorCorrection)
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const moduleSize = boxSize / count

  let rects = ""
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        const x = (c * moduleSize).toFixed(2)
        const y = (r * moduleSize).toFixed(2)
        const s = (moduleSize + 0.05).toFixed(2)
        rects += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#090a10" />`
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxSize} ${boxSize}" width="${boxSize}" height="${boxSize}" shape-rendering="crispEdges"><rect width="${boxSize}" height="${boxSize}" fill="#ffffff" rx="10" />${rects}</svg>`
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function formatCurrencyAmount(
  usdMonthly: number | null,
  currencyCode: "USD" | "INR",
  fxRate: number
): number | null {
  if (usdMonthly === null) return null
  if (currencyCode === "USD") return Math.round(usdMonthly)
  return Math.round(usdMonthly * fxRate)
}

export function buildWhatsAppContactUrl(
  planName: string,
  billing: "monthly" | "yearly",
  appName?: string
): string {
  const text = `Hi, I would like to activate the Pixig ${planName} package (${billing} billing)${appName ? ` for my app "${appName}"` : ""}. Please share setup details.`
  return `https://wa.me/91${PIXIG_CONTACT_WHATSAPP}?text=${encodeURIComponent(text)}`
}

export function buildEmailContactUrl(
  planName: string,
  billing: "monthly" | "yearly",
  appName?: string
): string {
  const subject = `Pixig ${planName} Plan Inquiry${appName ? ` — ${appName}` : ""}`
  const body = `Hello,\n\nI want to purchase / onboard onto the Pixig ${planName} package (${billing} billing)${appName ? ` for "${appName}"` : ""}.\n\nPlease share next steps.`
  return `mailto:${PIXIG_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
