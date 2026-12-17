'use client'

import { useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'

interface BeforeAfterSliderProps {
  title: string
  subtitle: string
  beforeImageUrl?: string | null
  beforeLabel: string
  afterImageUrl?: string | null
  afterLabel: string
}

export default function BeforeAfterSlider({
  title,
  subtitle,
  beforeImageUrl,
  beforeLabel,
  afterImageUrl,
  afterLabel,
}: BeforeAfterSliderProps) {
  const [percent, setPercent] = useState(50)
  const containerRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const next = ((clientX - rect.left) / rect.width) * 100
    setPercent(Math.max(4, Math.min(96, next)))
  }

  return (
    <section id="comparateur" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-[#3B82F6] uppercase">
          Avant / Après
        </span>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {title}
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-400">{subtitle}</p>
      </div>

      <div
        ref={containerRef}
        onPointerDown={(e) => {
          draggingRef.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          updateFromClientX(e.clientX)
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClientX(e.clientX)
        }}
        onPointerUp={() => {
          draggingRef.current = false
        }}
        onPointerCancel={() => {
          draggingRef.current = false
        }}
        role="slider"
        aria-label="Comparateur Avant / Après"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setPercent((p) => Math.max(4, p - 4))
          if (e.key === 'ArrowRight') setPercent((p) => Math.min(96, p + 4))
        }}
        className="relative mx-auto aspect-[4/3] w-full max-w-4xl cursor-ew-resize touch-none overflow-hidden rounded-2xl border border-white/10 bg-[#0f1522] select-none"
      >
        {/* AFTER (Right / Full background) */}
        <div className="absolute inset-0">
          {afterImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={afterImageUrl}
              alt={afterLabel}
              className="pointer-events-none h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1120] via-[#111114] to-[#1E1B4B] p-6 text-center">
              <div className="h-28 w-28 rounded-2xl border border-blue-400/40 bg-gradient-to-tr from-[#3B82F6] to-cyan-400 shadow-2xl shadow-blue-500/30 sm:h-40 sm:w-40" />
              <p className="mt-4 text-xs font-semibold tracking-wider text-blue-300 uppercase">
                Finition Lisse · Couches 0.12mm
              </p>
            </div>
          )}
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-[#3B82F6] px-3 py-1 text-xs font-extrabold tracking-wide text-white shadow">
            {afterLabel}
          </span>
        </div>

        {/* BEFORE (Left / Clipped overlay) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          {beforeImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={beforeImageUrl}
              alt={beforeLabel}
              className="pointer-events-none h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#09090B] bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:18px_18px] p-6 text-center">
              <div className="h-28 w-28 rounded-2xl border-2 border-dashed border-zinc-500 bg-zinc-900/60 sm:h-40 sm:w-40" />
              <p className="mt-4 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Maillage STL / Prototype brut
              </p>
            </div>
          )}
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#EF4444] px-3 py-1 text-xs font-extrabold tracking-wide text-white shadow">
            {beforeLabel}
          </span>
        </div>

        {/* Divider handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)]"
          style={{ left: `${percent}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0B0F19]/90 text-white shadow-xl">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
      </div>
    </section>
  )
}
