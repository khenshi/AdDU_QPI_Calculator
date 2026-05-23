'use client'

import { Calendar, Sparkles } from 'lucide-react'
import { gradeLabel } from '@/lib/simulator/ui'
import type { Grade } from '@/store/useCurriculumStore'
import type { SimulatorState } from './useSimulatorState'

export function SimulatorSubjectsPage(state: SimulatorState) {
  return (
    <main className="relative flex-1 bg-background pb-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />

      <div className="container relative mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
        <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">List of subjects</p>
              <h2 className="mt-1 text-xl font-black tracking-tight text-foreground sm:text-3xl">Year {state.activeYear} · Semester {state.activeSem}</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Update projected grades for the selected term.</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-right">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Projected QPI</p>
              <p className="text-2xl font-black text-foreground">{state.summary?.projected.qpi.toFixed(2) ?? state.base.currentQpi.toFixed(2)}</p>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          {state.currentSubjects.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">
              No subjects found for Year {state.activeYear} Semester {state.activeSem}.
            </div>
          ) : (
            state.currentSubjects.map((subject) => {
              const override = state.activeScenario?.projectedGrades.find((item) => item.subjectId === subject.id)
              const projectedGrade = override?.grade ?? subject.grade ?? ''
              const currentGrade = state.base.subjects.find((item) => item.id === subject.id)?.grade ?? ''
              const currentGradeLabel = gradeLabel(currentGrade)
              const projectedGradeLabel = gradeLabel(projectedGrade)

              return (
                <div
                  key={subject.id}
                  className="bg-background p-6 max-[390px]:p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center gap-4 max-[390px]:gap-3 hover:border-primary/30 transition-colors group relative"
                >
                  <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
                    <span className="w-24 max-[390px]:w-20 truncate bg-transparent text-[10px] max-[390px]:text-[9px] font-bold text-primary">{subject.code || subject.id}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 max-[390px]:mb-0.5">
                      <h3 className="font-bold text-foreground bg-transparent border-none p-0 w-full hover:bg-muted/50 rounded-lg px-2 -ml-2 truncate">{subject.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm max-[390px]:text-xs text-muted-foreground">
                      <div className="flex items-center gap-1 cursor-default px-2 -ml-2">
                        <Calendar className="h-3 w-3" />
                        <span>{subject.units.toFixed(1)} Units</span>
                      </div>
                      <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        Current grade: {currentGradeLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:w-64 w-full">
                    <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                      <span>Projected grade</span>
                      <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-primary">{projectedGradeLabel}</span>
                    </div>
                    <select
                      value={projectedGrade}
                      onChange={(event) => state.updateSubjectProjection(subject.id, { grade: event.target.value as Grade })}
                      className={`p-2 max-[390px]:p-1.5 rounded-xl border-2 ${projectedGrade ? 'bg-background border-primary text-primary font-bold shadow-sm shadow-primary/10' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted/80'} focus:ring-0 focus:border-primary outline-none transition-all w-full text-sm max-[390px]:text-xs`}
                    >
                      <option value="">Grade...</option>
                      <option value="A">A (4.0)</option>
                      <option value="B+">B+ (3.5)</option>
                      <option value="B">B (3.0)</option>
                      <option value="C+">C+ (2.5)</option>
                      <option value="C">C (2.0)</option>
                      <option value="D">D (1.0)</option>
                      <option value="F">F (0.0)</option>
                      <option value="FD">FD (0.0)</option>
                      <option value="WP">WP</option>
                      <option value="No Grade">No Grade</option>
                    </select>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="grid grid-cols-3 w-full sm:flex sm:w-auto gap-2 sm:gap-8 items-center pb-1 sm:pb-0">
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Semester</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{state.currentSemQpiData.qpi.toFixed(2)}</p>
              </div>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left border-x border-border sm:border-none px-2">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Yearly</p>
              <p className="text-lg sm:text-3xl font-black text-foreground mt-0.5">{state.currentYearQpiData.qpi.toFixed(2)}</p>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Cumulative</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{state.cumulativeQpiData.qpi.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (state.activeScenario ? state.saveScenario() : state.createScenario())}
            className="w-full sm:w-80 bg-primary hover:bg-primary/90 text-white h-10 sm:h-14 rounded-xl sm:rounded-2xl font-bold shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-80 disabled:cursor-not-allowed overflow-hidden group"
          >
            <div className="flex items-center justify-center gap-2 sm:gap-3 text-xs sm:text-base">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 group-hover:scale-110 transition-transform" />
              <span className="tracking-wide">Save scenario</span>
            </div>
          </button>
        </div>
      </div>
    </main>
  )
}