'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { calculateMetrics } from '@/lib/simulator/engine'
import type { AcademicRecord, AcademicSubject, SimulatorRules } from '@/lib/simulator/types'

type Props = {
  record: AcademicRecord | null
}

type HonorItem = {
  id: string
  scopeTag: 'Sem' | 'Yr' | 'Cum'
  scopeLabel: string
  honor: string
}

const normalizeSubjects = (subjects: AcademicSubject[]) => subjects

const semesterLabel = (semester: number) => (semester === 1 ? 'Sem 1' : semester === 2 ? 'Sem 2' : 'Summer')

export function DashboardHonorsWidget({ record }: Props) {
  const rules: SimulatorRules = DEFAULT_SIMULATOR_RULES
  const [expanded, setExpanded] = useState(false)
  const subjects = record?.subjects || []

  const honorItems = useMemo<HonorItem[]>(() => {
    if (!subjects.length) return []

    const normalizedSubjects = normalizeSubjects(subjects)
    const termGroups = new Map<string, AcademicSubject[]>()
    const yearGroups = new Map<number, AcademicSubject[]>()

    normalizedSubjects.forEach((subject) => {
      const termKey = `${subject.yearLevel}-${subject.semester}`
      const termItems = termGroups.get(termKey) || []
      termItems.push(subject)
      termGroups.set(termKey, termItems)

      const yearItems = yearGroups.get(subject.yearLevel) || []
      yearItems.push(subject)
      yearGroups.set(subject.yearLevel, yearItems)
    })

    const items: HonorItem[] = []

    const pushTopHonor = (scopeTag: HonorItem['scopeTag'], scopeLabel: string, baseId: string, metrics: ReturnType<typeof calculateMetrics>, honorRules: SimulatorRules['honors']['semestral' | 'graduation']) => {
      const rule = honorRules.find((honorRule) => {
        const matches = metrics.qpi >= honorRule.minQpi && metrics.totalUnits >= honorRule.minUnits && (!honorRule.disallowFailures || !metrics.hasFailingGrade)
        return matches
      })

      if (!rule) return

      items.push({
        id: `${baseId}-${rule.label}`,
        scopeTag,
        scopeLabel,
        honor: rule.label,
      })
    }

    Array.from(termGroups.entries())
      .sort(([leftKey], [rightKey]) => {
        const [leftYear, leftSem] = leftKey.split('-').map(Number)
        const [rightYear, rightSem] = rightKey.split('-').map(Number)
        if (leftYear !== rightYear) return leftYear - rightYear
        return leftSem - rightSem
      })
      .forEach(([key, groupSubjects]) => {
        const [yearLevel, semester] = key.split('-').map(Number)
        const metrics = calculateMetrics(groupSubjects, rules)
        pushTopHonor('Sem', `Y${yearLevel} · ${semesterLabel(semester)}`, `sem-${key}`, metrics, rules.honors.semestral)
      })

    Array.from(yearGroups.entries())
      .sort(([leftYear], [rightYear]) => leftYear - rightYear)
      .forEach(([yearLevel, groupSubjects]) => {
        const metrics = calculateMetrics(groupSubjects, rules)
        pushTopHonor('Yr', `Year ${yearLevel}`, `yr-${yearLevel}`, metrics, rules.honors.graduation)
      })

    const cumulativeMetrics = calculateMetrics(normalizedSubjects, rules)
    pushTopHonor('Cum', 'Cumulative', 'cum', cumulativeMetrics, rules.honors.graduation)

    return items
  }, [rules, subjects])

  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Honor tracker</p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Total honors earned</h2>
        </div>
        <div className="rounded-full bg-muted/40 px-3 py-1 text-[11px] font-bold text-muted-foreground">
          {honorItems.length} total
        </div>
      </div>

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
            No honors earned yet.
          </div>
        )}
      </div>
    </section>
  )
}

export default DashboardHonorsWidget