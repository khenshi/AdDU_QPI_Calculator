'use client'

import { AlertCircle, BookOpen, CalendarDays, ChevronDown } from 'lucide-react'
import { EmptyState } from './SimulatorPrimitives'
import { gradeLabel, gradeOptions, gradeToIndex, indexToGrade } from '@/lib/simulator/ui'
import type { AcademicRecord, SimulatorScenarioDto, SimulationSubjectOverride } from '@/lib/simulator/types'

export type SimulatorTerm = {
  key: string
  yearLevel: number
  semester: number
  subjects: AcademicRecord['subjects']
  metrics: { qpi: number }
}

export function SimulatorRecordSection({
  baseRecord,
  activeScenario,
  timeline,
  latestTerm,
  onUpdateSubjectProjection,
}: {
  baseRecord: AcademicRecord
  activeScenario: SimulatorScenarioDto | null
  timeline: SimulatorTerm[]
  latestTerm: SimulatorTerm | null
  onUpdateSubjectProjection: (subjectId: string, patch: Partial<SimulationSubjectOverride>) => void
}) {
  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Current record</p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Projected grades on real subjects</h2>
        </div>
        <div className="flex flex-col items-end gap-2 text-right">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-bold text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            {baseRecord.subjects.length} subjects
          </div>
          {latestTerm && (
            <div className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-primary">
              Latest term: Y{latestTerm.yearLevel} S{latestTerm.semester}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {baseRecord.subjects.length === 0 ? (
          <EmptyState
            icon={<AlertCircle className="h-10 w-10 text-primary/40" />}
            title="No academic record loaded"
            description="Open your Grade Tracker or sign in so the simulator can preload your existing semesters and grades."
          />
        ) : (
          timeline.map((term) => (
            <details key={term.key} open className="group rounded-[1.5rem] border border-border bg-muted/20 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Semester</p>
                  <h3 className="mt-1 text-lg font-black text-foreground">Year {term.yearLevel} · Semester {term.semester}</h3>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">QPI</p>
                    <p className="text-lg font-black text-foreground">{term.metrics.qpi.toFixed(2)}</p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </div>
              </summary>

              <div className="mt-4 space-y-3">
                {term.subjects.map((subject) => {
                  const override = activeScenario?.projectedGrades.find((item) => item.subjectId === subject.id)
                  const projectedGrade = override?.grade ?? subject.grade ?? ''

                  return (
                    <div key={subject.id} className="rounded-[1.35rem] border border-border bg-background p-4 shadow-sm">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">
                            <CalendarDays className="h-3.5 w-3.5 text-primary" />
                            {subject.code || subject.id}
                          </div>
                          <h4 className="text-base font-bold text-foreground">{subject.name}</h4>
                          <p className="text-sm text-muted-foreground">{subject.units.toFixed(1)} units · Current grade: {gradeLabel(subject.grade)}</p>
                        </div>

                        <div className="w-full lg:max-w-xl">
                          <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
                            <span>Projected grade</span>
                            <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-primary">{gradeLabel(projectedGrade)}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={gradeOptions.length - 1}
                            step={1}
                            value={gradeToIndex(projectedGrade)}
                            onChange={(event) => {
                              onUpdateSubjectProjection(subject.id, { grade: indexToGrade(Number(event.target.value)) })
                            }}
                            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                          />
                          <div className="mt-3 grid grid-cols-5 gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:grid-cols-11">
                            {gradeOptions.map((grade) => (
                              <span key={grade || 'unset'} className={`rounded-full px-2 py-1 text-center ${projectedGrade === grade ? 'bg-primary/10 text-primary' : 'bg-muted/40'}`}>
                                {gradeLabel(grade)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </details>
          ))
        )}
      </div>
    </section>
  )
}
