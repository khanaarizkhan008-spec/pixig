"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { LedgerRecord, originDisplayLabel } from "@/lib/watermark-engine"

interface LedgerDatabaseProps {
  records: LedgerRecord[]
  onInspectRecord: (record: LedgerRecord) => void
}

export function LedgerDatabase({
  records,
  onInspectRecord,
}: LedgerDatabaseProps) {
  const [query, setQuery] = useState("")

  const q = query.trim().toLowerCase()
  const filtered = q
    ? records.filter(
        (r) =>
          r.softBindingKey.toLowerCase().includes(q) ||
          r.model.toLowerCase().includes(q) ||
          r.tenantId.toLowerCase().includes(q) ||
          originDisplayLabel(r.origin).toLowerCase().includes(q)
      )
    : records

  return (
    <div className="pt-6">
      <div className="rounded-[12px] bg-[#111216] border border-white/[0.08] overflow-hidden">
        <div className="p-5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-white">
              Soft-Binding Provenance Ledger
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {records.length} registered 100-bit records
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by hex key or model..."
              className="pl-8 h-8 bg-[#0b0c10] border-white/[0.08] text-xs font-mono text-zinc-100 rounded-lg"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] font-mono text-zinc-500">
                <th className="py-3 px-4 font-normal">Hex Key</th>
                <th className="py-3 px-4 font-normal">Origin</th>
                <th className="py-3 px-4 font-normal">Model</th>
                <th className="py-3 px-4 font-normal">Account</th>
                <th className="py-3 px-4 font-normal">PSNR</th>
                <th className="py-3 px-4 font-normal">Timestamp</th>
                <th className="py-3 px-4 text-right font-normal">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-zinc-500 font-mono"
                  >
                    No records match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr
                    key={rec.softBindingKey}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-indigo-300 whitespace-nowrap">
                      {rec.softBindingKey}
                    </td>
                    <td className="py-3 px-4 text-zinc-200 whitespace-nowrap">
                      {originDisplayLabel(rec.origin)}
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{rec.model}</td>
                    <td className="py-3 px-4 font-mono text-zinc-400 whitespace-nowrap">
                      {rec.tenantId}
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-400 whitespace-nowrap">
                      {rec.psnrDb} dB
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-500 whitespace-nowrap">
                      {rec.timestampUtc}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectRecord(rec)}
                        className="text-xs text-zinc-300 hover:text-white underline underline-offset-4"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
