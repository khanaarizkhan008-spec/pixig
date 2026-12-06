import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
})

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
})

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Pixig — Visual Provenance & Pixel-Signature Ledger",
  description:
    "Embed an imperceptible 100-bit binary signature directly into AI-generated images so provenance survives WhatsApp compression, re-uploads, and mobile screenshots.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark scroll-smooth ${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#090a10] text-[#f4f4f6] selection:bg-[#6366f1]/30 selection:text-white">
        <TooltipProvider>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </TooltipProvider>
      </body>
    </html>
  )
}
