"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

/**
 * Work Wall Hero
 * A centred serif headline framed by a curved wall of work. The cards stand on the inside
 * of a cylinder seen from near its front, so the far middle is small and the edges sweep
 * up close and tall.
 */

export type WallWork = { src: string; w: number; h: number; title?: string }

export type WorkWallHeroProps = {
  brand?: string
  eyebrow?: string
  title?: string[]
  body?: string
  prompts?: string[]
  ctaHref?: string
  registerHref?: string
  howItWorksHref?: string
  works?: WallWork[]
  background?: string
  ink?: string
  accent?: string
  drift?: number
  height?: string | number
  className?: string
}

const CSS =
  ".wwh-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--wwh-bg);color:var(--wwh-ink);font-family:var(--font-sans),Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate;touch-action:pan-y;user-select:none}" +
  ".wwh-root *{box-sizing:border-box}" +
  ".wwh-root img{max-width:none;display:block}" +
  ".wwh-eyebrow-wrap{position:absolute;left:50%;top:clamp(58px,8.5cqh,86px);transform:translateX(-50%);z-index:5;width:max-content;max-width:92cqw}" +
  ".wwh-eyebrow{display:inline-flex;align-items:center;padding:4px 12px;border-radius:9999px;border:1px solid rgba(99,102,241,.3);background:rgba(99,102,241,.1);color:#a5b4fc;font-family:var(--font-mono),monospace;font-size:11px;letter-spacing:.06em;text-transform:uppercase}" +
  ".wwh-h{position:absolute;left:50%;top:calc(12.5cqh + 26px);transform:translateX(-50%);margin:0;width:92cqw;text-align:center;font-family:var(--font-serif),Newsreader,Georgia,serif;font-weight:400;font-size:clamp(30px,min(4.8cqw,7.2cqh),76px);line-height:1.02;letter-spacing:-.025em;z-index:4}" +
  ".wwh-h span{display:block}" +
  ".wwh-stage{position:absolute;left:0;right:0;top:var(--wwh-wt);height:var(--wwh-wh);perspective:var(--wwh-per);perspective-origin:50% 50%;z-index:2;cursor:grab}" +
  ".wwh-stage:active{cursor:grabbing}" +
  ".wwh-world{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}" +
  ".wwh-card{position:absolute;left:0;top:0;transform-style:preserve-3d;backface-visibility:hidden}" +
  ".wwh-face{position:absolute;inset:0;border-radius:var(--wwh-r);overflow:hidden;background:#1e2029;box-shadow:0 18px 40px -26px rgba(0,0,0,.75);transition:transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".wwh-face img{width:100%;height:100%;object-fit:cover;pointer-events:none}" +
  ".wwh-card:hover .wwh-face{transform:translateZ(60px)}" +
  ".wwh-copy{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--wwh-wt) + var(--wwh-wh) + 2.4cqh);width:min(540px,90cqw);text-align:center;z-index:4;display:flex;flex-direction:column;align-items:center;gap:clamp(10px,2cqh,18px)}" +
  ".wwh-copy p{margin:0;font-size:clamp(12px,1.7cqh,14.5px);line-height:1.5;color:var(--wwh-muted)}" +
  ".wwh-prompt{display:flex;align-items:center;gap:12px;width:min(400px,88cqw);height:50px;padding:0 8px 0 16px;border-radius:14px;background:#1b1b1d;color:#f2f2f4;text-decoration:none;border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 30px -18px rgba(0,0,0,.6);transition:transform .25s cubic-bezier(.2,.7,.2,1),border-color .2s}" +
  ".wwh-prompt:hover{transform:translateY(-2px);border-color:rgba(99,102,241,.6)}" +
  ".wwh-loop{flex:none;width:22px;height:12px;border:2px solid currentColor;border-radius:999px;opacity:.75;position:relative}" +
  ".wwh-type{flex:1;min-width:0;font-size:12.5px;line-height:1.35;text-align:left;color:#d8d8dc;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}" +
  ".wwh-caret{display:inline-block;width:1px;height:1em;background:currentColor;margin-left:1px;vertical-align:-2px;animation:wwh-blink 1s steps(1) infinite}" +
  ".wwh-send{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#6366f1}" +
  ".wwh-sublinks{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:14px;font-size:12.5px;font-weight:500}" +
  ".wwh-sublink{display:inline-flex;align-items:center;gap:4px;color:#c7d2fe;text-decoration:none;transition:color .2s}" +
  ".wwh-sublink:hover{color:#fff}" +
  ".wwh-in{animation:wwh-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  "@keyframes wwh-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
  "@keyframes wwh-blink{50%{opacity:0}}" +
  "@media (prefers-reduced-motion:reduce){.wwh-in{animation:none}.wwh-caret{animation:none}.wwh-face{transition:none}}"

const DEFAULT_WORKS: WallWork[] = [
  { src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "3D Synthetic Render" },
  { src: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "Neural Mesh Provenance" },
  { src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "Verified Portrait Asset" },
  { src: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "AI Model Output" },
  { src: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "Cryptographic Signature" },
  { src: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "Generative Artwork" },
  { src: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "Authentic Capture" },
  { src: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "Binary Ledger Stream" },
  { src: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "Hardware Attestation" },
  { src: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "Diffusion Composition" },
  { src: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=80", w: 432, h: 768, title: "Global Soft-Binding Registry" },
  { src: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=640&q=80", w: 640, h: 635, title: "Frequency Domain Embedding" },
]

export function layout(widths: number[], R: number, gap: number, offset: number) {
  const arcs: number[] = []
  let s = 0
  for (const w of widths) {
    arcs.push(s + w / 2)
    s += w + gap
  }
  const total = s
  return arcs.map((a) => {
    let t = (((a + offset * R) % total) + total) % total
    t -= total / 2
    return t / R
  })
}

export default function WorkWallHero({
  eyebrow = "PIXIG • 100-BIT PIXEL PROVENANCE ENGINE",
  title = ["Pixig: Every pixel", "carries its true origin."],
  body = "Embed an imperceptible 100-bit binary signature directly into AI-generated images so provenance survives WhatsApp compression, re-uploads, and mobile screenshots.",
  prompts = [
    "Embed a 100-bit signature with Sample Pixig AI…",
    "Verify a compressed WhatsApp screenshot…",
    "Register your AI app to get an API endpoint…",
  ],
  ctaHref = "/engine",
  registerHref = "/register",
  howItWorksHref = "/how-it-works",
  works = DEFAULT_WORKS,
  background = "#090a10",
  ink = "#f4f4f6",
  accent = "#6366f1",
  drift = 2.2,
  height = "100svh",
  className = "",
}: WorkWallHeroProps) {
  const rootRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [typed, setTyped] = useState("")

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const reducedTimer = window.setTimeout(
        () => setTyped(prompts[0] || ""),
        0
      )
      return () => window.clearTimeout(reducedTimer)
    }
    let i = 0,
      n = 0,
      dir = 1,
      t = 0
    const step = () => {
      const p = prompts[i % prompts.length] || ""
      n += dir
      setTyped(p.slice(0, n))
      let wait = dir > 0 ? 38 : 16
      if (dir > 0 && n >= p.length) {
        dir = -1
        wait = 2200
      } else if (dir < 0 && n <= 0) {
        dir = 1
        i++
        wait = 400
      }
      t = window.setTimeout(step, wait)
    }
    t = window.setTimeout(step, 1200)
    return () => window.clearTimeout(t)
  }, [prompts])

  useEffect(() => {
    const root = rootRef.current,
      stage = stageRef.current
    if (!root || !stage) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let W = 0,
      H = 0
    const measure = () => {
      const r = stage.getBoundingClientRect()
      W = r.width
      H = r.height
    }
    measure()
    const ro = new ResizeObserver(() => {
      measure()
      kick()
    })
    ro.observe(stage)

    const born = performance.now()
    let spin = 0,
      vel = 0,
      drag = false,
      lastX = 0,
      raf = 0,
      last = 0,
      visible = true
    const frame = (now: number) => {
      raf = 0
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      if (!drag) {
        if (!reduced) spin += ((drift * Math.PI) / 180) * dt
        spin += vel * dt
        vel *= Math.pow(0.04, dt)
      }
      const cardH = H
      const R = Math.max(W * 0.5, 420)
      const gap = cardH * 0.05
      const hOf = (wk: WallWork) => cardH * (wk.h > wk.w ? 0.92 : 0.74)
      const widths = works.map((wk) => (hOf(wk) * wk.w) / wk.h)
      const angles = layout(widths, R, gap, spin)
      const back = R * 0.35
      const LIM = 2.05
      const unfold = reduced ? 1 : Math.min(1, Math.max(0, (now - born - 700) / 1300))
      works.forEach((wk, i) => {
        const el = cardRefs.current[i]
        if (!el) return
        const a = angles[i]
        const w = widths[i],
          h = hOf(wk)
        const reach = Math.abs(a) / LIM
        const fadeEdge = Math.max(0, Math.min(1, (LIM - Math.abs(a)) / 0.22))
        const appear = Math.max(0, Math.min(1, (unfold * 1.1 - reach) / 0.12))
        const o = fadeEdge * appear
        el.style.width = w + "px"
        el.style.height = h + "px"
        el.style.opacity = o.toFixed(3)
        el.style.visibility = o < 0.01 ? "hidden" : "visible"
        el.style.transform =
          "translate3d(" +
          (-w / 2).toFixed(1) +
          "px," +
          (-h / 2).toFixed(1) +
          "px,0) translateZ(" +
          (-back).toFixed(1) +
          "px) rotateY(" +
          a.toFixed(4) +
          "rad) translateZ(" +
          (-R * (1 + 0.25 * (1 - appear))).toFixed(1) +
          "px)"
      })
      const settling = Math.abs(vel) > 0.0005 || unfold < 1
      if (visible && (!reduced || settling || drag)) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf && visible) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }
    const down = (e: PointerEvent) => {
      drag = true
      lastX = e.clientX
      vel = 0
      stage.setPointerCapture(e.pointerId)
      kick()
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      const R = Math.max(W * 0.5, 420)
      spin += dx / R
      vel = (dx / R) * 60
    }
    const up = () => {
      drag = false
      kick()
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) kick()
    })
    io.observe(root)
    const onVis = () => {
      if (!document.hidden) {
        visible = true
        kick()
      }
    }
    document.addEventListener("visibilitychange", onVis)
    stage.addEventListener("pointerdown", down)
    stage.addEventListener("pointermove", move)
    stage.addEventListener("pointerup", up)
    stage.addEventListener("pointercancel", up)
    kick()
    return () => {
      ro.disconnect()
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("pointerdown", down)
      stage.removeEventListener("pointermove", move)
      stage.removeEventListener("pointerup", up)
      stage.removeEventListener("pointercancel", up)
      cancelAnimationFrame(raf)
    }
  }, [works, drift])

  const vars = {
    height: typeof height === "number" ? height + "px" : height,
    minHeight: "680px",
    "--wwh-bg": background,
    "--wwh-ink": ink,
    "--wwh-accent": accent,
    "--wwh-muted": "color-mix(in oklab, " + ink + " 70%, " + background + ")",
    "--wwh-wt": "calc(12.5cqh + 26px + clamp(30px, min(4.8cqw, 7.2cqh), 76px) * 2.2)",
    "--wwh-wh": "min(36cqh, 42cqw)",
    "--wwh-per": "max(520px, 62cqw)",
    "--wwh-r": "10px",
  } as React.CSSProperties

  return (
    <section ref={rootRef} className={"wwh-root " + className} style={vars} aria-label={title.join(" ")}>
      <style>{CSS}</style>

      <div className="wwh-eyebrow-wrap wwh-in" style={{ ["--d" as string]: "0.08s" }}>
        <span className="wwh-eyebrow">{eyebrow}</span>
      </div>

      <h1 className="wwh-h">
        {title.map((t, i) => (
          <span key={i} className="wwh-in" style={{ ["--d" as string]: 0.25 + i * 0.25 + "s" }}>
            {t}
          </span>
        ))}
      </h1>

      <div ref={stageRef} className="wwh-stage" aria-label="A wall of selected work. Drag to spin it." role="region">
        <div className="wwh-world">
          {works.map((w, i) => (
            <div key={w.src + i} ref={(el) => { cardRefs.current[i] = el }} className="wwh-card" style={{ opacity: 0 }}>
              <div className="wwh-face">
                <img src={w.src} alt={w.title || ""} width={w.w} height={w.h} draggable={false} loading="eager" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="wwh-copy">
        <p className="wwh-in" style={{ ["--d" as string]: "1.1s" }}>
          {body}
        </p>
        <Link
          className="wwh-prompt wwh-in"
          style={{ ["--d" as string]: "1.35s" }}
          href={ctaHref}
          aria-label={"Open AI Engine: " + (prompts[0] || "")}
        >
          <span className="wwh-loop" aria-hidden />
          <span className="wwh-type" aria-hidden>
            {typed}
            <span className="wwh-caret" />
          </span>
          <span className="wwh-send" aria-hidden>
            <ArrowRight className="w-3.5 h-3.5 text-white" />
          </span>
        </Link>
        <div className="wwh-sublinks wwh-in" style={{ ["--d" as string]: "1.55s" }}>
          <Link className="wwh-sublink" href={registerHref}>
            Register App for API Link <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <span className="text-slate-600">•</span>
          <Link className="wwh-sublink" href={howItWorksHref}>
            How It Works <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
