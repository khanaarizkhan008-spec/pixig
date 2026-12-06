"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Binary,
  BookOpen,
  Home,
  LogOut,
  ScanSearch,
  ShieldCheck,
  X,
} from "lucide-react"
import {
  RegisteredApp,
  getActiveApp,
  logoutPixigSession,
} from "@/lib/pixig-session"

export function Navbar() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeApp, setActiveApp] = useState<RegisteredApp | null>(null)
  const menuContainerRef = useRef<HTMLDivElement | null>(null)

  const isHero = pathname === "/"

  useEffect(() => {
    const syncApp = () => setActiveApp(getActiveApp())
    const timer = window.setTimeout(syncApp, 0)
    window.addEventListener("pixig-session-updated", syncApp)
    window.addEventListener("storage", syncApp)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pixig-session-updated", syncApp)
      window.removeEventListener("storage", syncApp)
    }
  }, [])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleOutside)
    }
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [menuOpen])

  return (
    <header
      className={
        isHero
          ? "fixed top-0 inset-x-0 z-50 pointer-events-none"
          : "relative z-50"
      }
    >
      <div className="w-full px-[clamp(14px,2cqw,28px)] pt-[clamp(12px,2.2cqh,22px)] pb-2 flex items-center justify-between gap-3">
        {/* Left Nav Button (Original WorkWallHero style) — opens product menu */}
        <div ref={menuContainerRef} className="relative pointer-events-auto">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Open Pixig Navigation Menu"
            className="inline-flex items-center gap-[10px] h-[38px] px-[14px] rounded-[10px] bg-[#1a1a1c] text-[#efeff1] text-[14px] font-medium border border-white/[0.08] shadow-[0_8px_20px_-12px_rgba(0,0,0,0.5)] hover:bg-[#232328] transition-colors cursor-pointer"
          >
            <span>Pixig</span>
            {menuOpen ? (
              <X className="w-4 h-4 opacity-75 ml-[10px]" />
            ) : (
              <i
                aria-hidden
                className="block w-4 h-[2px] bg-current opacity-70 ml-[14px] shadow-[0_-5px_0_currentColor,0_5px_0_currentColor]"
              />
            )}
          </button>

          {menuOpen && (
            <nav
              aria-label="Pixig Navigation"
              className="absolute left-0 mt-2 w-60 rounded-[12px] bg-[#141417]/95 backdrop-blur-md border border-white/[0.08] p-1.5 shadow-2xl space-y-0.5"
            >
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  pathname === "/"
                    ? "bg-white/[0.08] text-white"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>

              <Link
                href="/#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-white transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>How It Works</span>
              </Link>

              <Link
                href="/engine"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  pathname === "/engine"
                    ? "bg-white/[0.08] text-white"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Binary className="w-3.5 h-3.5" />
                <span>AI Bit Changer</span>
              </Link>

              <Link
                href="/engine?tab=checker"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-white transition-colors"
              >
                <ScanSearch className="w-3.5 h-3.5" />
                <span>Checker</span>
              </Link>

              <Link
                href="/compliance"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  pathname === "/compliance"
                    ? "bg-white/[0.08] text-white"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Compliance</span>
              </Link>

              {activeApp && (
                <div className="mt-1 pt-1.5 border-t border-white/[0.08] px-2 pb-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="truncate">{activeApp.app_name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logoutPixigSession()
                      setMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[12px] text-zinc-400 hover:text-rose-300 hover:bg-white/[0.04] transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </nav>
          )}
        </div>

        {/* Right Corner Actions: Pricing, Sign In, and Get API Endpoint */}
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            href="/pricing"
            className={`hidden sm:inline-flex items-center h-[34px] px-3 rounded-[8px] text-[13px] font-medium transition-colors border ${
              pathname === "/pricing"
                ? "bg-[#24252d] text-white border-white/[0.15]"
                : "bg-[#1a1a1c] text-zinc-300 border-white/[0.08] hover:text-white hover:bg-[#232328]"
            }`}
          >
            Pricing
          </Link>

          <Link
            href={activeApp ? "/endpoint" : "/register?mode=signin"}
            className="hidden sm:inline-flex items-center h-[34px] px-3 rounded-[8px] bg-[#1a1a1c] text-zinc-300 border border-white/[0.08] text-[13px] font-medium hover:text-white hover:bg-[#232328] transition-colors"
          >
            {activeApp ? activeApp.app_name : "Sign In"}
          </Link>

          <Link
            href="/register"
            className="inline-flex items-center h-[34px] px-[14px] rounded-[8px] bg-[#6366f1] hover:bg-[#5558e6] text-white text-[13px] font-medium transition-transform hover:-translate-y-px"
          >
            Get API Endpoint
          </Link>
        </div>
      </div>
    </header>
  )
}
