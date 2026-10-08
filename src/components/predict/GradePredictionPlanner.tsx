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

const gradeOptions = [{ value: '', label: '—' }, ...gradingScale.filter(entry => entry.grade !== 'No Grade').map(entry => ({ value: entry.grade, label: entry.grade }))]

export function GradePredictionPlanner({ subjects, predictions, scope, onChange }: Props) {
  const groups = new Map<string, AcademicSubject[]>()
  for (const subject of [...subjects].sort((a, b) => a.yearLevel - b.yearLevel || a.semester - b.semester)) {
    const key = `${subject.yearLevel}-${subject.semester}`
    groups.set(key, [...(groups.get(key) || []), subject])
  }
  const rows = (entries: AcademicSubject[]) => <div className="divide-y divide-border">
    {entries.map(subject => <div key={subject.id} className="flex items-center justify-between gap-4 py-4 sm:py-5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-foreground">{subject.code || 'Custom subject'}</p>
        <p className="mt-0.5 flex min-w-0 items-center text-xs leading-5 text-muted-foreground"><span className="min-w-0 truncate">{subject.name}</span><span className="shrink-0"> · {subject.units} units</span></p>
      </div>
      <PredictDropdown label={`Predicted grade for ${subject.code} ${subject.name}`} ariaLabel={`Predicted grade for ${subject.code} ${subject.name}`} value={predictions[subject.id] || ''} options={gradeOptions} onChange={value => onChange(subject.id, value as Grade | '')} className="w-20 shrink-0" showLabel={false} />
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
        {rows(entries)}
      </details>
    })}
  </div>
}
