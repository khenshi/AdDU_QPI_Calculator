'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useMemo, useState } from 'react'
import { gradeLabel, gradeOptions } from '@/lib/simulator/ui'
import type { AcademicSubject, GradeScaleEntry, QpiMetrics, SimulatorRules } from '@/lib/simulator/types'
import type { Grade } from '@/store/useCurriculumStore'

type Props = {
  isOpen: boolean
  onClose: () => void
  subjects: AcademicSubject[]
  currentMetrics: QpiMetrics
  targetQpi: number
  rules: SimulatorRules
  scopeLabel: string
}

const predictionGradeOptions = gradeOptions.filter((grade): grade is Grade => Boolean(grade))

const isUngradedSubject = (subject: AcademicSubject) => !subject.grade || subject.grade === 'WP' || subject.grade === 'No Grade'

const getPoints = (grade: Grade | '', gradingScale: GradeScaleEntry[]) => {
  if (!grade) return 0
  return gradingScale.find((entry) => entry.grade === grade)?.points ?? 0
}

const roundTo = (value: number, precision: number) => {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

export function PredictionPlannerModal({ isOpen, onClose, subjects, currentMetrics, targetQpi, rules, scopeLabel }: Props) {
  const [predictions, setPredictions] = useState<Record<string, Grade | ''>>({})

  const ungradedSubjects = useMemo(() => subjects.filter(isUngradedSubject), [subjects])

  const predictedSubjects = useMemo(
    () =>
      subjects.map((subject) => ({
        ...subject,
        grade: (predictions[subject.id] ?? subject.grade) as AcademicSubject['grade'],
      })),
    [predictions, subjects]
  )

  const projectedMetrics = useMemo(() => {
    const totalUnits = subjects.reduce((sum, subject) => sum + subject.units, 0)
    const weightedPoints = predictedSubjects.reduce((sum, subject) => sum + subject.units * getPoints(subject.grade, rules.gradingScale), 0)
    return {
      ...currentMetrics,
      qpi: totalUnits > 0 ? roundTo(weightedPoints / totalUnits, rules.precision) : 0,
      totalUnits: roundTo(totalUnits, rules.precision),
      weightedPoints: roundTo(weightedPoints, rules.precision),
    }
  }, [currentMetrics, predictedSubjects, rules.gradingScale, rules.precision, subjects])

  const bestCaseMetrics = useMemo(() => {
    const totalUnits = subjects.reduce((sum, subject) => sum + subject.units, 0)
    const weightedPoints = subjects.reduce((sum, subject) => {
      const selectedGrade = predictions[subject.id] ?? subject.grade
      if (selectedGrade) return sum + subject.units * getPoints(selectedGrade as Grade | '', rules.gradingScale)
      return sum + subject.units * 4
    }, 0)

    return {
      qpi: totalUnits > 0 ? roundTo(weightedPoints / totalUnits, rules.precision) : 0,
      totalUnits,
      weightedPoints,
    }
  }, [predictions, rules.gradingScale, rules.precision, subjects])

  const selectedPredictionCount = useMemo(
    () => ungradedSubjects.filter((subject) => Boolean(predictions[subject.id])).length,
    [predictions, ungradedSubjects]
  )
  const isTargetStillPossible = bestCaseMetrics.qpi >= targetQpi
  const missingPredictions = Math.max(ungradedSubjects.length - selectedPredictionCount, 0)
  const portalContainer = typeof document === 'undefined' ? null : document.body

  if (!isOpen || !portalContainer) return null

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
        <motion.button
          type="button"
          aria-label="Close prediction planner"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 18 }}
          className="relative z-[1000] w-full max-w-5xl overflow-hidden rounded-[2rem] border border-border bg-background shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-border bg-muted/20 px-5 py-5 sm:px-6">
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-muted-foreground">Prediction planner</p>
              <h2 className="text-xl font-black tracking-tight text-foreground sm:text-3xl">{scopeLabel} grade predictions</h2>
              <p className="max-w-2xl text-sm font-medium leading-relaxed text-muted-foreground">
                Choose grades only for subjects that are still blank, then check whether your target goal remains possible.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-border bg-background p-2 text-muted-foreground transition-all hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 border-b border-border px-5 py-4 sm:grid-cols-4 sm:px-6">
            <div className="rounded-2xl border border-border bg-muted/20 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Ungraded subjects</p>
              <p className="mt-2 text-2xl font-black text-foreground">{ungradedSubjects.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Current QPI</p>
              <p className="mt-2 text-2xl font-black text-foreground">{currentMetrics.qpi.toFixed(2)}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Projected QPI</p>
              <p className="mt-2 text-2xl font-black text-foreground">{projectedMetrics.qpi.toFixed(2)}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${isTargetStillPossible ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Target status</p>
              <p className="mt-2 text-lg font-black text-foreground">{isTargetStillPossible ? 'Still possible' : 'No longer possible'}</p>
              {missingPredictions > 0 && (
                <p className="mt-1 text-xs font-medium text-muted-foreground">{missingPredictions} subject{missingPredictions === 1 ? '' : 's'} left to predict</p>
              )}
              <p className="mt-1 text-xs font-medium text-muted-foreground">Target QPI {targetQpi.toFixed(2)}</p>
            </div>
          </div>

          <div className="max-h-[68vh] overflow-y-auto px-5 py-5 sm:px-6">
            {ungradedSubjects.length ? (
              <div className="space-y-3">
                {ungradedSubjects.map((subject) => {
                  const selectedGrade = predictions[subject.id] || ''

                  return (
                    <div key={subject.id} className="rounded-[1.4rem] border border-border bg-muted/15 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-foreground">{subject.code || subject.id} · {subject.name}</p>
                          <p className="mt-1 text-xs font-medium text-muted-foreground">{subject.units.toFixed(2)} units</p>
                        </div>

                        <label className="min-w-[12rem] flex-1 sm:max-w-xs">
                          <span className="sr-only">Predicted grade for {subject.name}</span>
                          <div className="relative">
                            <select
                              value={selectedGrade}
                              onChange={(event) => setPredictions((current) => ({ ...current, [subject.id]: event.target.value as Grade | '' }))}
                              className="w-full appearance-none rounded-2xl border border-border bg-background px-4 py-3 pr-10 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                            >
                              <option value="">Predict grade</option>
                              {predictionGradeOptions.map((grade) => (
                                <option key={grade} value={grade}>
                                  {gradeLabel(grade)}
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
        </motion.div>
      </div>
    </AnimatePresence>,
    portalContainer
  )
}

export default PredictionPlannerModal