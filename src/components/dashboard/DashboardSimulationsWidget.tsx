'use client'

import Link from 'next/link'
import { Calendar, ChevronRight } from 'lucide-react'

type DashboardSimulation = {
  id: string
  name: string
  updatedAt: string
  description: string | null
}

type Props = {
  simulations: DashboardSimulation[]
  source: 'cloud' | 'local' | null
  updatedAt: string | null
  isLoading?: boolean
}

const LoadingSkeleton = () => (
  <div className="space-y-3">
    <div className="rounded-2xl border border-border bg-muted/20 p-4 animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-2/3 rounded-full bg-muted" />
          <div className="mt-2 h-3 w-1/2 rounded-full bg-muted/80" />
        </div>
        <div className="h-4 w-4 rounded-full bg-muted" />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-3 w-20 rounded-full bg-muted/80" />
        <div className="h-3 w-16 rounded-full bg-muted/80" />
        <div className="h-3 w-24 rounded-full bg-muted/80" />
      </div>
    </div>
    <div className="rounded-2xl border border-border bg-muted/20 p-4 animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-5/6 rounded-full bg-muted" />
          <div className="mt-2 h-3 w-2/5 rounded-full bg-muted/80" />
        </div>
        <div className="h-4 w-4 rounded-full bg-muted" />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-3 w-24 rounded-full bg-muted/80" />
        <div className="h-3 w-16 rounded-full bg-muted/80" />
        <div className="h-3 w-20 rounded-full bg-muted/80" />
      </div>
    </div>
  </div>
)

export function DashboardSimulationsWidget({ simulations, source, updatedAt, isLoading = false }: Props) {
  const hasSimulations = simulations.length > 0

  return (
    <section className="rounded-4xl border border-border bg-background/90 p-5 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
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

      <div className="mt-5">
        {isLoading ? (
          <LoadingSkeleton />
        ) : hasSimulations ? (
          <div className="max-h-[17rem] space-y-3 overflow-y-auto pr-1">
            {simulations.map((simulation) => (
              <Link
                key={simulation.id}
                href={`/simulator?scenarioId=${simulation.id}`}
                prefetch={false}
                className="group block rounded-2xl border border-border bg-muted/20 p-4 transition-colors hover:border-primary/30 hover:bg-primary/5"
              >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-black text-foreground">{simulation.name}</h3>
                  {simulation.description ? <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{simulation.description}</p> : null}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span className="normal-case tracking-normal">{new Date(simulation.updatedAt).toLocaleDateString()}</span>
              </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            Save a simulation from the simulator to see it here.
          </div>
        )}
      </div>

      {!hasSimulations ? (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Open simulator</p>
            <p className="mt-1 text-sm font-semibold text-foreground">Create, switch, and update simulations.</p>
          </div>
          <Link prefetch={false} href="/simulator" className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary/90">
            Go to simulator
          </Link>
        </div>
      ) : null}
    </section>
  )
}

export default DashboardSimulationsWidget