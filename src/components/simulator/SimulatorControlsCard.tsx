'use client'

import { Copy, PenLine, Sparkles, Trash2 } from 'lucide-react'
import type { SimulatorScenarioDto } from '@/lib/simulator/types'

export function SimulatorControlsCard({
  activeScenario,
  sessionAuthenticated,
  onRenameScenario,
  onSaveScenario,
  onDuplicateScenario,
  onDeleteScenario,
}: {
  activeScenario: SimulatorScenarioDto | null
  sessionAuthenticated: boolean
  onRenameScenario: (name: string) => void
  onSaveScenario: () => void
  onDuplicateScenario: (scenario: SimulatorScenarioDto) => void
  onDeleteScenario: (scenarioId: string) => void
}) {
  if (!activeScenario) return null

  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Quick Actions</p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Scenario controls</h2>
        </div>
        <div className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-primary">
          {sessionAuthenticated ? 'Synced' : 'Local'}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Scenario name</span>
          <div className="mt-2 flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3">
            <PenLine className="h-4 w-4 text-primary" />
            <input
              value={activeScenario.name}
              onChange={(event) => onRenameScenario(event.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-foreground outline-none placeholder:text-muted-foreground/40"
              placeholder="Best Case"
            />
          </div>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onDuplicateScenario(activeScenario)}
            className="inline-flex items-center gap-2 rounded-2xl border border-border px-4 py-3 text-sm font-semibold transition-all hover:border-primary/30 hover:bg-primary/5"
          >
            <Copy className="h-4 w-4 text-primary" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={onSaveScenario}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-primary/90"
          >
            <Sparkles className="h-4 w-4" />
            Save
          </button>
          <button
            type="button"
            onClick={() => onDeleteScenario(activeScenario.id)}
            className="inline-flex items-center gap-2 rounded-2xl border border-red-500/20 px-4 py-3 text-sm font-semibold text-red-500 transition-all hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </section>
  )
}
