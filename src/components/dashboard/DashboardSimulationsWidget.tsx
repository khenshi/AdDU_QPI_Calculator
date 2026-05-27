'use client'

import Link from 'next/link'
import { Calendar, ChevronRight, Sparkles } from 'lucide-react'

type DashboardSimulation = {
  id: string
  name: string
  status: 'draft' | 'saved' | 'archived'
  updatedAt: string
  projectedSubjects: number
  plannedSemesters: number
  description: string | null
}

type Props = {
  simulations: DashboardSimulation[]
  source: 'cloud' | 'local' | null
  updatedAt: string | null
}

const statusLabel: Record<DashboardSimulation['status'], string> = {
  draft: 'Draft',
  saved: 'Saved',
  archived: 'Archived',
}

export function DashboardSimulationsWidget({ simulations, source, updatedAt }: Props) {
  const visibleSimulations = simulations.slice(0, 5)

  return (
    <section className="rounded-4xl border border-border bg-background/90 p-5 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Simulation list
          </div>
          <h2 className="mt-3 text-xl font-black tracking-tight text-foreground">Saved simulations</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {source === 'cloud' ? 'Loaded from your synced scenarios.' : source === 'local' ? 'Stored in this browser.' : 'No saved simulations yet.'}
            {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString()}` : ''}
          </p>
        </div>
        <div className="rounded-full bg-muted/40 px-3 py-1 text-[11px] font-bold text-muted-foreground">
          {simulations.length}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {visibleSimulations.length ? (
          visibleSimulations.map((simulation) => (
            <div key={simulation.id} className="rounded-2xl border border-border bg-muted/20 p-4 transition-colors hover:border-primary/30 hover:bg-primary/5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-black text-foreground">{simulation.name}</h3>
                    <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                      {statusLabel[simulation.status]}
                    </span>
                  </div>
                  {simulation.description ? <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{simulation.description}</p> : null}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <span>{simulation.projectedSubjects} projected</span>
                <span>{simulation.plannedSemesters} planned</span>
                <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                  <Calendar className="h-3 w-3" />
                  {new Date(simulation.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            Save a simulation from the simulator to see it here.
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Open simulator</p>
          <p className="mt-1 text-sm font-semibold text-foreground">Create, switch, and update simulations.</p>
        </div>
        <Link href="/simulator" className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary/90">
          Go to simulator
        </Link>
      </div>
    </section>
  )
}

export default DashboardSimulationsWidget