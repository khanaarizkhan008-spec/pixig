declare module "@/lib/youpi-qr-lib" {
  interface QrInstance {
    addData: (data: string, mode?: string) => void
    make: () => void
    getModuleCount: () => number
    isDark: (row: number, col: number) => boolean
    createSvgTag: (cellSize?: number, margin?: number) => string
  }
  export function qrcode(typeNumber: number, errorCorrectionLevel: "L" | "M" | "Q" | "H"): QrInstance
  export default qrcode
}
