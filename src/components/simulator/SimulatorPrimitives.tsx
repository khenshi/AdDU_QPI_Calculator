'use client'

import type { ReactNode } from 'react'

export function MetricCard({ label, value, icon, accent, textClassName = 'text-2xl' }: { label: string; value: number | string; icon: ReactNode; accent: string; textClassName?: string }) {
  return (
    <div className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-3 text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
        <span>{label}</span>
        <span className={accent}>{icon}</span>
      </div>
      <p className={`mt-2 font-black ${textClassName} ${accent}`}>{typeof value === 'number' ? value.toFixed(2) : value}</p>
    </div>
  )
}

export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-border bg-muted/20 p-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.5rem] border border-border bg-background shadow-sm">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-bold text-foreground">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-bold text-foreground">{value}</p>
    </div>
  )
}

export function RuleSlider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
        <span>{label}</span>
        <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-primary">{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={200}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
      />
    </label>
  )
}
