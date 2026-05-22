'use client'

import { Activity, Layers3, ShieldCheck, Sparkles } from 'lucide-react'
import { MetricCard } from './SimulatorPrimitives'

export function SimulatorHeroSection({
  currentQpi,
  projectedQpi,
  weightedPoints,
  standing,
}: {
  currentQpi: number
  projectedQpi: number
  weightedPoints: number
  standing: string
}) {
  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 sm:p-8 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] backdrop-blur-md">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            QPI Simulator
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-5xl">Simulate your next QPI move.</h1>
            <p className="mt-3 max-w-3xl text-sm text-muted-foreground sm:text-base">
              Your real subjects, grades, semesters, and cumulative QPI are preloaded. Build best-case, recovery, and target-QPI scenarios on top of the existing academic record.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[34rem]">
          <MetricCard label="Current QPI" value={currentQpi} accent="text-foreground" icon={<Activity className="h-4 w-4" />} />
          <MetricCard label="Projected QPI" value={projectedQpi} accent="text-primary" icon={<Sparkles className="h-4 w-4" />} />
          <MetricCard label="Weighted points" value={weightedPoints} accent="text-foreground" icon={<Layers3 className="h-4 w-4" />} />
          <MetricCard label="Standing" value={standing} accent="text-primary" icon={<ShieldCheck className="h-4 w-4" />} textClassName="text-sm" />
        </div>
      </div>
    </section>
  )
}
