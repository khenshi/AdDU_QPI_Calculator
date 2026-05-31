'use client'

import { Save, Loader2, Plus } from 'lucide-react'
import { SimulatorScenarioSwitcher } from '@/components/simulator/SimulatorScenarioSwitcher'
import { gradeLabel } from '@/lib/simulator/ui'
import { getSemestralHonors, getGraduationHonors } from '@/lib/qpi'
import type { SimulatorState } from './hooks/useSimulatorState'
import SubjectCard from '@/components/simulator/SubjectCard'

export function SimulatorSubjectsPage(state: SimulatorState) {
  if (!state.scenarios || state.scenarios.length === 0) {
    return (
      <main className="relative flex-1 bg-background pb-28">
        <div className="container relative mx-auto max-w-7xl px-4 py-20 sm:py-32">
          <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-background/90 p-8 text-center">
            <h2 className="text-2xl font-black text-foreground">No simulations yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">Create your first scenario to start projecting grades and QPI.</p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => state.createScenario()}
                className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 font-bold text-white hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Create first simulation
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }
  const semHonors = getSemestralHonors(state.currentSemQpiData.qpi, state.currentSemQpiData.hasFailingGrade)
  const gradHonors = getGraduationHonors(state.cumulativeQpiData.qpi)

  return (
    <main className="relative flex-1 bg-background pb-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />

      {state.isScenarioLoading && (
        <div className="absolute inset-0 z-40 flex items-start justify-center bg-background/70 px-4 pt-6 backdrop-blur-sm">
          <div className="w-full max-w-7xl space-y-4">
            <div className="rounded-4xl border border-border bg-background/95 p-4 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] animate-pulse">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-3 w-28 rounded-full bg-muted" />
                  <div className="h-7 w-72 max-w-full rounded-full bg-muted/80" />
                </div>
                <div className="h-10 w-28 rounded-2xl bg-muted/80" />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="h-24 rounded-3xl bg-muted/70" />
                <div className="h-24 rounded-3xl bg-muted/70" />
                <div className="h-24 rounded-3xl bg-muted/70" />
              </div>
            </div>
            <div className="rounded-4xl border border-border bg-background/95 p-4 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] animate-pulse">
              <div className="h-6 w-44 rounded-full bg-muted" />
              <div className="mt-4 space-y-3">
                <div className="h-24 rounded-3xl bg-muted/70" />
                <div className="h-24 rounded-3xl bg-muted/70" />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="container relative mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
        <SimulatorScenarioSwitcher
          scenarios={state.scenarios}
          activeScenarioId={state.activeScenarioId}
          onSelectScenario={state.selectScenario}
          onCreateScenario={state.createScenario}
          onRenameScenario={(scenarioId, name) => state.updateScenarioById(scenarioId, (current) => ({ ...current, name }))}
          onDeleteScenario={state.deleteScenario}
          isLoading={state.isScenarioLoading}
        />

        <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">List of subjects</p>
              <h2 className="mt-1 text-xl font-black tracking-tight text-foreground sm:text-3xl">Year {state.activeYear} · Semester {state.activeSem}</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Update projected grades for the selected term. Each simulation is saved separately.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-right">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Projected QPI</p>
              <p className="text-2xl font-black text-foreground">{state.summary?.projected.qpi.toFixed(2) ?? state.base.currentQpi.toFixed(2)}</p>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          {state.currentSubjects.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">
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
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  currentGradeLabel={currentGradeLabel}
                  projectedGradeLabel={projectedGradeLabel}
                  projectedGrade={projectedGrade}
                  onChangeProjectedGrade={(g) => state.updateSubjectProjection(subject.id, { grade: g })}
                />
              )
            })
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 shadow-2xl backdrop-blur-lg bg-background/90">
        <div className="container mx-auto px-4 py-2 sm:py-4 max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="grid grid-cols-3 w-full sm:flex sm:w-auto gap-2 sm:gap-8 items-center pb-1 sm:pb-0">
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Semester</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{state.currentSemQpiData.qpi.toFixed(2)}</p>
                {semHonors && <span className="text-[8px] sm:text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full ml-2">{semHonors}</span>}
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
                {gradHonors && <span className="text-[8px] sm:text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full ml-2">{gradHonors}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (state.activeScenario ? state.saveCurrentScenario() : state.createScenario())}
            className="w-full sm:w-80 bg-primary hover:bg-primary/90 text-white h-10 sm:h-14 rounded-xl sm:rounded-2xl font-bold shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-80 disabled:cursor-not-allowed overflow-hidden group"
            disabled={state.isAutosaving}
          >
            <div className="flex items-center justify-center gap-2 sm:gap-3 text-xs sm:text-base">
              {state.isAutosaving ? (
                <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
              ) : (
                <Save className="h-4 w-4 sm:h-5 sm:w-5 group-hover:scale-110 transition-transform" />
              )}
              <span className="tracking-wide">{state.isAutosaving ? 'Auto saving...' : state.activeScenario ? 'Save simulation' : 'Create simulation'}</span>
            </div>
          </button>
        </div>
      </div>
    </main>
  )
}