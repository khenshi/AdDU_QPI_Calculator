import { formatQpi } from '@/lib/qpi-display'
import type { getPredictionProjection } from '@/lib/prediction-projection'

export type Projection = ReturnType<typeof getPredictionProjection>

export function ProjectionSummary({ currentQpi, targetQpi, projection }: { currentQpi: number; targetQpi: number; projection: Projection }) {
  const values = [['Current QPI', formatQpi(currentQpi)], ['Projected QPI', formatQpi(projection.projectedQpi)], ['Target QPI', formatQpi(targetQpi)], ['Highest possible QPI', formatQpi(projection.highestPossibleQpi)]]
  return <>
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
      {values.map(([label, value]) => <div key={label}><dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 text-xl font-black tabular-nums text-foreground">{value}</dd></div>)}
    </dl>
    {projection.remaining > 0 && <p className="mt-2 text-xs text-muted-foreground">Unassigned grades count as 0. Highest possible assumes all A grades.</p>}
  </>
}
