'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { calculateQPI, getSemestralHonors, getGraduationHonors, type AcademicRecord, type AcademicSubject } from '@/lib/academic'

type Props = {
  record: AcademicRecord | null
}

type HonorItem = {
  id: string
  scopeTag: 'Sem' | 'Yr' | 'Cum'
  scopeLabel: string
  honor: string
}


const semesterLabel = (semester: number) => (semester === 1 ? 'Sem 1' : semester === 2 ? 'Sem 2' : 'Summer')

export function DashboardHonorsWidget({ record }: Props) {
  const [expanded, setExpanded] = useState(false)
  const subjects = useMemo(() => record?.subjects || [], [record])

  const honorItems = useMemo<HonorItem[]>(() => {
    const groups = new Map<string, AcademicSubject[]>()
    for (const subject of subjects) {
      const key = `${subject.yearLevel}-${subject.semester}`
      groups.set(key, [...(groups.get(key) || []), subject])
    }
    const items: HonorItem[] = []
    for (const [key, entries] of groups) {
      const metrics = calculateQPI(entries)
      const honor = getSemestralHonors(metrics.qpi, metrics.hasFailingGrade, metrics.totalUnits)
      if (honor) {
        const [year, semester] = key.split('-').map(Number)
        items.push({ id: key, scopeTag: 'Sem', scopeLabel: `Y${year} · ${semesterLabel(semester)}`, honor })
      }
    }
    const metrics = calculateQPI(subjects)
    const honor = getGraduationHonors(metrics.qpi, metrics.hasFailingGrade)
    if (honor) items.push({ id: 'graduation', scopeTag: 'Cum', scopeLabel: 'Graduation estimate', honor })
    return items
  }, [subjects])
  const excludedFailure = calculateQPI(subjects).hasExcludedFailure

  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Honors estimates</h2>
        </div>
        <div className="rounded-full bg-muted/40 px-3 py-1 text-[11px] font-bold text-muted-foreground">
          {honorItems.length} total
        </div>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">Graduation eligibility also depends on AdDU residency and University requirements, which this app does not verify.</p>
      {excludedFailure && <p role="status" className="mt-2 text-sm text-amber-700">An F or FD in ASF/NSTP might block honors.</p>}
      <div className="mt-4">
        {honorItems.length ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {honorItems.slice(0, expanded ? honorItems.length : 2).map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-primary/20 bg-background px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.22em] text-primary">
                        {item.scopeTag}
                      </span>
                      <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
                        {item.scopeLabel}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-foreground">{item.honor}</p>
                  </div>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                </div>
              ))}
            </div>

            {honorItems.length > 2 ? (
              <button
                type="button"
                onClick={() => setExpanded((current) => !current)}
                aria-expanded={expanded}
                className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary transition-colors hover:text-primary/80"
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                <span>{expanded ? 'View less' : 'View more'}</span>
              </button>
            ) : null}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            No qualifying honors estimates yet.
          </div>
        )}
      </div>
    </section>
  )
}

export default DashboardHonorsWidget
