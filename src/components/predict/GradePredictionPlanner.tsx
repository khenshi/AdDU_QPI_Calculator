'use client'

import { gradingScale, type AcademicSubject, type Grade } from '@/lib/academic'
import { ChevronDown } from 'lucide-react'
import type { PredictionScope } from '@/store/usePredictionStore'
import { PredictDropdown } from './PredictDropdown'

type Props = {
  subjects: AcademicSubject[]
  predictions: Record<string, Grade | ''>
  scope: PredictionScope
  onChange: (id: string, grade: Grade | '') => void
}

const gradeOptions = [{ value: '', label: '—' }, ...gradingScale.filter(entry => entry.grade !== 'No Grade').map(entry => ({ value: entry.grade, label: `${entry.grade} (${entry.points.toFixed(1)})` }))]

export function GradePredictionPlanner({ subjects, predictions, scope, onChange }: Props) {
  const groups = new Map<string, AcademicSubject[]>()
  for (const subject of [...subjects].sort((a, b) => a.yearLevel - b.yearLevel || a.semester - b.semester)) {
    const key = `${subject.yearLevel}-${subject.semester}`
    groups.set(key, [...(groups.get(key) || []), subject])
  }
  const rows = (entries: AcademicSubject[], addTopSpacing = false) => <div className={`space-y-4 ${addTopSpacing ? 'pt-2' : ''}`}>
    {entries.map(subject => <div key={subject.id} className="relative flex items-center gap-3 rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/30 max-[390px]:gap-2 max-[390px]:p-3">
      <div className="absolute -top-3 left-6 flex max-w-[calc(100%-3rem)] items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
        <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
        <span className="truncate text-[10px] font-bold text-primary max-[390px]:text-[9px]">{subject.code || 'Custom subject'}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-foreground sm:text-base">{subject.name}</p>
        <p className="mt-0.5 flex min-w-0 items-center text-xs leading-5 text-muted-foreground sm:text-sm"><span>{subject.units} units</span></p>
      </div>
      <div className="flex shrink-0 items-center">
        <PredictDropdown label={`Predicted grade for ${subject.code} ${subject.name}`} ariaLabel={`Predicted grade for ${subject.code} ${subject.name}`} value={predictions[subject.id] || ''} options={gradeOptions} onChange={value => onChange(subject.id, value as Grade | '')} className="w-20 shrink-0 sm:w-32" triggerClassName="!min-h-9 sm:!min-h-11" menuClassName="!left-auto min-w-[9rem]" showLabel={false} />
      </div>
    </div>)}
  </div>
  if (!subjects.length) return <p className="py-6 text-sm text-muted-foreground">No blank or No Grade subjects in this scope. You can still review the current projection.</p>
  if (scope !== 'cumulative') return rows(subjects)
  return <div className="divide-y divide-border">
    {[...groups.entries()].map(([key, entries], index) => {
      const { yearLevel, semester } = entries[0]
      const assigned = entries.filter(subject => Boolean(predictions[subject.id])).length
      return <details key={key} open={index === 0} className="group py-1">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          <span>Year {yearLevel} · {semester === 3 ? 'Summer' : `Semester ${semester}`}</span>
          <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">{assigned} / {entries.length} set<ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" /></span>
        </summary>
        {rows(entries, true)}
      </details>
    })}
  </div>
}
