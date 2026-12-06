"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { EngineTab, TraceBitWorkbench } from "@/components/tracebit-workbench"

function EngineContent() {
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  const initialTab: EngineTab =
    tabParam === "checker"
      ? "checker"
      : tabParam === "ledger"
        ? "ledger"
        : "changer"

  return <TraceBitWorkbench initialTab={initialTab} />
}

export default function EnginePage() {
  return (
    <main className="flex-1 bg-[#0d0e14] text-[#f4f4f6] flex flex-col">
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto w-full p-8 text-xs font-mono text-slate-400">
            Loading Pixig AI Engine...
          </div>
        }
      >
        <EngineContent />
      </Suspense>
    </main>
  )
}
