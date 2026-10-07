'use client'

import { ChevronDown } from 'lucide-react'
import { useMemo } from 'react'
import { gradingScale, isPendingGrade, suggestGrades } from '@/lib/academic'
import { formatQpi } from '@/lib/qpi-display'
import type { AcademicSubject, GradeScaleEntry, QpiMetrics, AcademicRules } from '@/lib/academic'
import type { Grade } from '@/store/useCurriculumStore'
import { usePredictionStore } from '@/store/usePredictionStore'

type Props = {
  draftKey: string
  subjects: AcademicSubject[]
  currentMetrics: QpiMetrics
  targetQpi: number
  rules: AcademicRules
  scopeLabel: string
}

const predictionGradeOptions = gradingScale.map(entry => entry.grade).filter(grade => grade !== 'No Grade')

const isUngradedSubject = isPendingGrade

const getPoints = (grade: Grade | '', gradingScale: GradeScaleEntry[]) => {
  if (!grade) return 0
  return gradingScale.find((entry) => entry.grade === grade)?.points ?? 0
}

const roundTo = (value: number, precision: number) => {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

export function GradePredictionPlanner({ draftKey, subjects, currentMetrics, targetQpi, rules, scopeLabel }: Props) {
  const drafts = usePredictionStore(state => state.drafts)
  const updatePredictions = usePredictionStore(state => state.setPredictions)
  const predictions = useMemo(() => drafts[draftKey] || {}, [drafts, draftKey])
  const setPredictions = (next: Record<string, Grade | ''>) => updatePredictions(draftKey, next)

  const ungradedSubjects = useMemo(() => subjects.filter(isUngradedSubject), [subjects])
  const totalRemainingUnits = useMemo(
    () => ungradedSubjects.reduce((sum, subject) => sum + subject.units, 0),
    [ungradedSubjects]
  )

  const predictedUnits = useMemo(
    () => ungradedSubjects.reduce((sum, subject) => (predictions[subject.id] ? sum + subject.units : sum), 0),
    [predictions, ungradedSubjects]
  )


  const projectedMetrics = useMemo(() => {
    const predictedWeightedPoints = ungradedSubjects.reduce((sum, subject) => {
      const selectedGrade = predictions[subject.id]
      return sum + (selectedGrade ? subject.units * getPoints(selectedGrade, rules.gradingScale) : 0)
    }, 0)
    const totalUnitsAll = currentMetrics.totalUnits
    const currentWeightedPoints = currentMetrics.weightedPoints
    const projectedWeightedPoints = currentWeightedPoints + predictedWeightedPoints

    return {
      ...currentMetrics,
      qpi: totalUnitsAll > 0 ? roundTo(projectedWeightedPoints / totalUnitsAll, rules.precision) : 0,
      totalUnits: roundTo(totalUnitsAll, rules.precision),
      weightedPoints: roundTo(projectedWeightedPoints, rules.precision),
    }
  }, [currentMetrics, predictions, rules.gradingScale, rules.precision, ungradedSubjects])

  const bestCaseQpiWithPredictions = useMemo(() => {
    const predictedWeightedPoints = ungradedSubjects.reduce((sum, subject) => {
      const selectedGrade = predictions[subject.id]
      return sum + (selectedGrade ? subject.units * getPoints(selectedGrade, rules.gradingScale) : 0)
    }, 0)
    const unpredictedUnits = Math.max(totalRemainingUnits - predictedUnits, 0)
    const totalUnitsAll = currentMetrics.totalUnits
    const currentWeightedPoints = currentMetrics.weightedPoints
    const bestCaseWeightedPoints = currentWeightedPoints + predictedWeightedPoints + unpredictedUnits * 4

    return totalUnitsAll > 0 ? roundTo(bestCaseWeightedPoints / totalUnitsAll, rules.precision) : 0
  }, [currentMetrics, predictedUnits, predictions, rules.gradingScale, rules.precision, totalRemainingUnits, ungradedSubjects])


  const selectedPredictionCount = useMemo(
    () => ungradedSubjects.filter((subject) => Boolean(predictions[subject.id])).length,
    [predictions, ungradedSubjects]
  )
  const isTargetStillPossible = bestCaseQpiWithPredictions >= targetQpi
  const missingPredictions = Math.max(ungradedSubjects.length - selectedPredictionCount, 0)
  const suggested = suggestGrades(currentMetrics, subjects, targetQpi)

  return (
    <section aria-label="Grade predictions" className="mt-8 border-t border-border pt-6">
          <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/20 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
            <div className="space-y-2">
              <h2 className="text-lg font-black tracking-tight text-foreground sm:text-3xl">{scopeLabel} grade predictions</h2>
              <p className="hidden max-w-2xl text-xs font-medium leading-relaxed text-muted-foreground sm:block sm:text-sm">
                Choose grades for blank or No Grade subjects. Predictions never replace your recorded grades.
              </p>
            </div>

          </div>

          <div className="grid grid-cols-3 gap-2 border-b border-border px-4 py-4 sm:grid-cols-4 sm:gap-3 sm:px-6">
            <div className="rounded-2xl border border-border bg-muted/20 p-2.5 sm:p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Ungraded subjects</p>
              <p className="mt-2 text-lg font-black text-foreground sm:text-2xl">{ungradedSubjects.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-2.5 sm:p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Current QPI</p>
              <p className="mt-2 text-lg font-black text-foreground sm:text-2xl">{formatQpi(currentMetrics.qpi)}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-2.5 sm:p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Projected QPI</p>
              <p className="mt-2 text-lg font-black text-foreground sm:text-2xl">{formatQpi(projectedMetrics.qpi)}</p>
            </div>
            <div className={`col-span-3 rounded-2xl border p-2.5 sm:col-span-1 sm:p-4 ${isTargetStillPossible ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Target status</p>
              <p className="mt-2 text-sm font-black text-foreground sm:text-lg">{isTargetStillPossible ? 'Still possible' : 'No longer possible'}</p>
              {missingPredictions > 0 && (
                <p className="mt-1 text-xs font-medium text-muted-foreground">{missingPredictions} subject{missingPredictions === 1 ? '' : 's'} left to predict</p>
              )}
              <p className="mt-1 text-xs font-medium text-muted-foreground">Target QPI {formatQpi(targetQpi)}</p>
            </div>
          </div>

          <div className=" px-4 py-4 sm:px-6 sm:py-5">
            <button type="button" disabled={!suggested} onClick={() => suggested && setPredictions(suggested)} className="mb-4 rounded-xl bg-primary px-4 py-2 text-white disabled:opacity-50">Suggest grades for this target</button>
            {!suggested && <p role="status" className="mb-4 text-sm">This target cannot be reached with the remaining subjects.</p>}
            {ungradedSubjects.length ? (
              <div className="space-y-3">
                {ungradedSubjects.map((subject) => {
                  const selectedGrade = predictions[subject.id] || ''

                  return (
                    <div key={subject.id} className="rounded-[1.4rem] border border-border bg-muted/15 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-foreground sm:text-[15px]">{subject.code || subject.id} · {subject.name}</p>
                          <p className="mt-1 text-[11px] font-medium text-muted-foreground sm:text-xs">{subject.units.toFixed(4)} units</p>
                        </div>

                        <label className="min-w-[10rem] flex-1 sm:min-w-[12rem] sm:max-w-xs">
                          <span className="sr-only">Predicted grade for {subject.name}</span>
                          <div className="relative">
                            <select
                              value={selectedGrade}
                              onChange={(event) => setPredictions({ ...predictions, [subject.id]: event.target.value as Grade | '' })}
                              className="w-full appearance-none rounded-2xl border border-border bg-background px-4 py-2.5 pr-10 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10 sm:py-3"
                            >
                              <option value="">Predict grade</option>
                              {predictionGradeOptions.map((grade) => (
                                <option key={grade} value={grade}>
                                  {grade}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                          </div>
                        </label>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-border bg-muted/10 p-8 text-center">
                <p className="text-lg font-black text-foreground">No ungraded subjects in this scope</p>
                <p className="mt-2 text-sm text-muted-foreground">There is nothing left to predict for the selected scope.</p>
              </div>
            )}
          </div>
    </section>
  )
}

export default GradePredictionPlanner
