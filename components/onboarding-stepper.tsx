"use client"

import Link from "next/link"
import { Check } from "lucide-react"

export interface OnboardingStepperProps {
  currentStep: 1 | 2 | 3
  subtitle: string
  hasSession?: boolean
}

const STEPS: { step: 1 | 2 | 3; label: string; href: string }[] = [
  { step: 1, label: "1. Account", href: "/register" },
  { step: 2, label: "2. Choose Package", href: "/welcome" },
  { step: 3, label: "3. Endpoint & Auth Code", href: "/endpoint" },
]

export function OnboardingStepper({
  currentStep,
  subtitle,
  hasSession = false,
}: OnboardingStepperProps) {
  return (
    <div className="border-b border-white/[0.08] pb-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {STEPS.map((item, index) => {
            const isDone = item.step < currentStep
            const isActive = item.step === currentStep
            const isClickable = item.step === 1 || hasSession || isDone

            const pill = (
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#6366f1]/15 border-[#6366f1]/60 text-white"
                    : isDone
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-[#13151f] border-[#222536] text-zinc-500"
                }`}
              >
                {isDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? "bg-[#6366f1]" : "bg-zinc-600"
                    }`}
                  />
                )}
                <span>{item.label}</span>
              </div>
            )

            return (
              <div key={item.step} className="inline-flex items-center gap-2">
                {isClickable ? (
                  <Link href={item.href} className="hover:opacity-90">
                    {pill}
                  </Link>
                ) : (
                  pill
                )}
                {index < STEPS.length - 1 && (
                  <span className="text-zinc-600 text-xs select-none">→</span>
                )}
              </div>
            )
          })}
        </div>

        <span className="text-xs font-mono text-zinc-400">
          Step {currentStep} of 3 — {subtitle}
        </span>
      </div>
    </div>
  )
}
