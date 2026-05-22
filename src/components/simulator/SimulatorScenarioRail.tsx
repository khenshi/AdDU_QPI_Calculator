'use client'

import { ArrowRight, Check, Plus } from 'lucide-react'
import type { SimulatorScenarioDto } from '@/lib/simulator/types'

export function SimulatorScenarioRail({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  onCreateScenario,
  scenarioSummaries,
}: {
  scenarios: SimulatorScenarioDto[]
  activeScenarioId: string
  onSelectScenario: (scenarioId: string) => void
  onCreateScenario: () => void
  scenarioSummaries: Record<string, { projectedQpi: number; projectedUnits: number; honors: string[] }>
}) {
  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Scenarios</p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Swipe between projection sets</h2>
        </div>
        <button
          type="button"
          onClick={onCreateScenario}
          className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-semibold text-foreground transition-all hover:border-primary/30 hover:bg-primary/5"
        >
          <Plus className="h-4 w-4 text-primary" />
          Add
        </button>
      </div>

      <div className="mt-4 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
        {scenarios.map((scenario) => {
          const scenarioSummary = scenarioSummaries[scenario.id] || { projectedQpi: 0, projectedUnits: 0, honors: [] }
          const active = scenario.id === activeScenarioId

          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelectScenario(scenario.id)}
              className={`min-w-[15rem] rounded-[1.5rem] border p-4 text-left transition-all ${active ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10' : 'border-border bg-background hover:border-primary/30'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-muted-foreground">Scenario</p>
                  <div className="mt-1 flex items-center gap-2">
                    <h3 className="text-lg font-black text-foreground">{scenario.name}</h3>
                    {active && <Check className="h-4 w-4 text-primary" />}
                  </div>
                </div>
                <div className="rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-muted-foreground">
                  {scenario.status}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl bg-muted/40 p-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Projected QPI</p>
                  <p className="mt-1 text-xl font-black text-foreground">{scenarioSummary.projectedQpi.toFixed(2)}</p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Units</p>
                  <p className="mt-1 text-xl font-black text-foreground">{scenarioSummary.projectedUnits.toFixed(1)}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-muted-foreground">{scenarioSummary.honors.length ? scenarioSummary.honors.join(' · ') : 'No honor match yet'}</p>
                <ArrowRight className="h-4 w-4 text-primary" />
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
