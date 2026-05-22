'use client'

import { Layers3, Plus, Trash2 } from 'lucide-react'
import { EmptyState } from './SimulatorPrimitives'
import { gradeLabel, gradeOptions } from '@/lib/simulator/ui'
import type { FutureSemesterPlan, SimulationSubjectOverride } from '@/lib/simulator/types'

export function SimulatorPlanningSection({
  futurePlans,
  onAddFutureSemester,
  onAddPlannedSubject,
  onUpdatePlannedSubject,
  onRemovePlannedSubject,
}: {
  futurePlans: FutureSemesterPlan[]
  onAddFutureSemester: () => void
  onAddPlannedSubject: (planId: string) => void
  onUpdatePlannedSubject: (planId: string, subjectId: string, patch: Partial<SimulationSubjectOverride>) => void
  onRemovePlannedSubject: (planId: string, subjectId: string) => void
}) {
  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Future curriculum</p>
          <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Plan semesters ahead</h2>
        </div>
        <button
          type="button"
          onClick={onAddFutureSemester}
          className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3 text-sm font-semibold text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
        >
          <Plus className="h-4 w-4" />
          Add future semester
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {futurePlans.length === 0 ? (
          <EmptyState
            icon={<Layers3 className="h-10 w-10 text-primary/40" />}
            title="No future semesters yet"
            description="Add a planned semester to test overloads, underloads, and graduation trajectories."
          />
        ) : (
          futurePlans.map((plan) => (
            <div key={plan.id} className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Planned semester</p>
                  <h3 className="mt-1 text-lg font-black text-foreground">{plan.label}</h3>
                  <p className="text-sm text-muted-foreground">Year {plan.yearLevel} · Semester {plan.semester}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddPlannedSubject(plan.id)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-2 text-sm font-semibold transition-all hover:border-primary/30 hover:bg-primary/5"
                >
                  <Plus className="h-4 w-4 text-primary" />
                  Add subject
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {plan.subjects.length === 0 ? (
                  <div className="rounded-[1.2rem] border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">
                    Add projected subjects to estimate the semester QPI.
                  </div>
                ) : (
                  plan.subjects.map((subject) => (
                    <div key={subject.subjectId} className="rounded-[1.2rem] border border-border bg-background p-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid gap-3 sm:grid-cols-2 lg:flex-1 lg:grid-cols-[1.1fr_1.2fr_0.7fr]">
                          <input
                            value={subject.code || ''}
                            onChange={(event) => onUpdatePlannedSubject(plan.id, subject.subjectId, { code: event.target.value })}
                            placeholder="Subject code"
                            className="rounded-xl border border-border bg-muted/20 px-3 py-2 text-sm font-semibold text-foreground outline-none"
                          />
                          <input
                            value={subject.name || ''}
                            onChange={(event) => onUpdatePlannedSubject(plan.id, subject.subjectId, { name: event.target.value })}
                            placeholder="Planned subject"
                            className="rounded-xl border border-border bg-muted/20 px-3 py-2 text-sm font-semibold text-foreground outline-none"
                          />
                          <input
                            type="number"
                            min={0.5}
                            step={0.5}
                            value={subject.units ?? 3}
                            onChange={(event) => onUpdatePlannedSubject(plan.id, subject.subjectId, { units: Number(event.target.value) || 0 })}
                            className="rounded-xl border border-border bg-muted/20 px-3 py-2 text-sm font-semibold text-foreground outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={subject.grade || ''}
                            onChange={(event) => onUpdatePlannedSubject(plan.id, subject.subjectId, { grade: event.target.value as SimulationSubjectOverride['grade'] })}
                            className="rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground outline-none"
                          >
                            {gradeOptions.map((grade) => (
                              <option key={grade || 'unset'} value={grade}>
                                {gradeLabel(grade)}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onRemovePlannedSubject(plan.id, subject.subjectId)}
                            className="rounded-xl border border-red-500/20 p-2 text-red-500 transition-all hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
