"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, X } from "lucide-react"

const PACKET_SEGMENTS = [
  {
    id: "magic",
    bits: "16 bits",
    width: "16%",
    range: "0..15",
    label: "Magic Sync",
    sample: "10101100 11110001 (0xACF1)",
    bar: "bg-zinc-200",
    detail:
      "Fixed synchronization preamble enabling the decoder to locate 8×8 pixel block boundaries even after 4% edge crops.",
  },
  {
    id: "origin",
    bits: "4 bits",
    width: "11%",
    range: "16..19",
    label: "Origin",
    sample: "0001 (AI-Generated)",
    bar: "bg-emerald-400",
    detail:
      "4-bit provenance classification: 0001 AI-Generated, 0010 AI-Edited / Inpainted, or 0011 Verified Camera Capture.",
  },
  {
    id: "tenant",
    bits: "12 bits",
    width: "15%",
    range: "20..31",
    label: "Tenant ID",
    sample: "Unique per logged-in user (0..4095)",
    bar: "bg-amber-400",
    detail:
      "Unique 12-bit developer identifier provisioned after signing in or registering an AI application.",
  },
  {
    id: "key",
    bits: "48 bits",
    width: "38%",
    range: "32..79",
    label: "Hex Lookup Key",
    sample: "0x9e8a71b2d5cf",
    bar: "bg-[#6366f1]",
    detail:
      "12-hex-digit soft-binding lookup key linking the raw pixel matrix to the Pixig provenance ledger.",
  },
  {
    id: "ecc",
    bits: "20 bits",
    width: "20%",
    range: "80..99",
    label: "CRC-20 Parity",
    sample: "IEEE CRC-32 masked to 20 bits",
    bar: "bg-zinc-500",
    detail:
      "20-bit error-detection and soft-decision repair checksum over bits 0..79 to reject false positives after JPEG Q=62.",
  },
]

const STEPS = [
  {
    num: "01",
    title: "Register for an API endpoint",
    body: "Sign in or register your AI application to receive a unique encode endpoint and Bearer token.",
    href: "/register",
  },
  {
    num: "02",
    title: "Pipe generated outputs",
    body: "Send newly generated Flux, SDXL, or ComfyUI images to your endpoint right before export (<50 ms).",
    href: "/engine",
  },
  {
    num: "03",
    title: "100-bit luminance modulation",
    body: "Pixig tiles the signature redundantly across 8×8 pixel blocks at ~43.8 dB PSNR—imperceptible to the eye.",
    href: "/engine?tab=changer",
  },
  {
    num: "04",
    title: "Verify any forward",
    body: "Drop a compressed WhatsApp image or screenshot into Checker to recover the hex key and ledger record.",
    href: "/engine?tab=checker",
  },
]

export function HowItWorksSection() {
  const [activeSegment, setActiveSegment] = useState(PACKET_SEGMENTS[3])

  return (
    <section
      id="how-it-works"
      className="bg-[#090a10] text-[#f4f4f6] border-t border-white/[0.08] py-20 px-4 sm:px-6"
    >
      <div className="max-w-5xl mx-auto space-y-16">
        {/* Editorial Heading */}
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
            Architecture
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.025em] text-white leading-[1.06]">
            Why pixel signatures outlive metadata headers.
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Messaging apps and screenshots wipe EXIF and C2PA containers on
            re-upload. Pixig writes a 100-bit binary ID directly into the image
            pixels so origin survives compression.
          </p>
        </div>

        {/* Clean 2-Column Comparison Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-white/[0.08] rounded-[12px] overflow-hidden bg-[#111216] divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-medium text-white">
                EXIF &amp; C2PA Headers
              </h3>
              <span className="text-xs font-mono text-zinc-500">0% survival</span>
            </div>
            <div className="divide-y divide-white/[0.06] text-xs">
              <div className="py-2.5 flex items-center justify-between text-zinc-400">
                <span>WhatsApp / Telegram Forward</span>
                <span className="inline-flex items-center gap-1 font-mono text-rose-400">
                  <X className="w-3.5 h-3.5" /> Stripped
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-zinc-400">
                <span>Instagram / X Re-upload</span>
                <span className="inline-flex items-center gap-1 font-mono text-rose-400">
                  <X className="w-3.5 h-3.5" /> Stripped
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-zinc-400">
                <span>Mobile Screenshot</span>
                <span className="inline-flex items-center gap-1 font-mono text-rose-400">
                  <X className="w-3.5 h-3.5" /> Stripped
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-medium text-white">
                Pixig 8×8 Pixel Embedding
              </h3>
              <span className="text-xs font-mono text-emerald-400">
                ~94.8% recovery
              </span>
            </div>
            <div className="divide-y divide-white/[0.06] text-xs">
              <div className="py-2.5 flex items-center justify-between text-zinc-300">
                <span>WhatsApp JPEG (Q=62)</span>
                <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                  <Check className="w-3.5 h-3.5" /> Recovered
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-zinc-300">
                <span>4% Edge-Cropped Screenshot</span>
                <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                  <Check className="w-3.5 h-3.5" /> Phase-Synced
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-zinc-300">
                <span>Perceptual Quality (PSNR)</span>
                <span className="font-mono text-zinc-300">43.8 dB</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Minimal Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-[12px] overflow-hidden">
          {STEPS.map((s) => (
            <Link
              key={s.num}
              href={s.href}
              className="group bg-[#111216] hover:bg-[#16171d] p-6 flex flex-col justify-between gap-6 transition-colors"
            >
              <div className="space-y-2.5">
                <span className="text-[11px] font-mono text-zinc-500">
                  {s.num}
                </span>
                <h3 className="text-sm font-medium text-white">{s.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.body}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400 group-hover:text-white transition-colors">
                Open <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>

        {/* 100-Bit Packet Inspector */}
        <div className="rounded-[12px] border border-white/[0.08] bg-[#111216] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-white">
                100-Bit Soft-Binding Packet Layout
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Select a segment to inspect bit allocation.
              </p>
            </div>
            <span className="text-xs font-mono text-zinc-500">100 bits total</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-1.5 w-full">
            {PACKET_SEGMENTS.map((seg) => {
              const selected = activeSegment.id === seg.id
              return (
                <button
                  key={seg.id}
                  type="button"
                  onMouseEnter={() => setActiveSegment(seg)}
                  onClick={() => setActiveSegment(seg)}
                  style={{ flexBasis: seg.width }}
                  className={`text-left rounded-lg p-3 border transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#1a1a1f] border-white/25"
                      : "bg-[#0c0d11] border-white/[0.06] hover:border-white/[0.14]"
                  }`}
                >
                  <div className={`h-1 w-full rounded-full ${seg.bar} mb-2`} />
                  <p className="text-[11px] font-mono text-zinc-400">
                    {seg.bits}
                  </p>
                  <p className="text-xs font-medium text-white truncate">
                    {seg.label}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-white">
                {activeSegment.label}{" "}
                <span className="font-mono text-zinc-500 font-normal">
                  · bits {activeSegment.range}
                </span>
              </p>
              <p className="text-xs text-zinc-400 max-w-2xl">
                {activeSegment.detail}
              </p>
            </div>
            <code className="px-3 py-1.5 rounded-lg bg-[#090a10] border border-white/[0.08] font-mono text-xs text-zinc-300 shrink-0">
              {activeSegment.sample}
            </code>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 h-10 px-5 rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-xs sm:text-sm font-medium text-white transition-colors"
          >
            Get Your API Endpoint
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/engine"
            className="inline-flex items-center gap-2 h-10 px-5 rounded-[8px] border border-white/[0.08] bg-[#1a1a1c] hover:bg-[#232328] text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
          >
            Open AI Engine
          </Link>
        </div>
      </div>
    </section>
  )
}
