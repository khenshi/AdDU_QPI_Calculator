'use client'

import { useMemo, useState } from 'react'
import { CalendarDays, ChevronDown, Eye, GraduationCap, Layers3 } from 'lucide-react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { calculateMetrics, calculateTargetAnalysis } from '@/lib/simulator/engine'
import { isExcludedFromQPI } from '@/lib/qpi'
import { computeAvailableYears } from '@/app/simulator/utils/selectors'
import { PredictionPlannerModal } from '@/components/modals/PredictionPlannerModal'
import type { AcademicRecord, AcademicSubject, SimulatorRules, TargetAnalysis } from '@/lib/simulator/types'

type Scope = 'semestral' | 'yearly' | 'cumulative'

type Props = {
  record: AcademicRecord | null
  source: 'cloud' | 'local' | null
  updatedAt: string | null
}

type HonorPreset = {
  id: string
  label: string
  targetQpi: number
  minUnits: number
}

const isUngradedSubject = (subject: AcademicSubject) => !subject.grade || subject.grade === 'WP' || subject.grade === 'No Grade'

export function DashboardQpiWidget({ record, source, updatedAt }: Props) {
  const [targetScope, setTargetScope] = useState<Scope>('cumulative')
  const [activeYear, setActiveYear] = useState<number>(1)
  const [activeSem, setActiveSem] = useState<number>(1)
  const [targetInput, setTargetInput] = useState('3.5')
  const [remainingUnitsInput, setRemainingUnitsInput] = useState('')
  const [selectedPreset, setSelectedPreset] = useState('')
  const [isWaysOpen, setIsWaysOpen] = useState(false)

  const rules: SimulatorRules = DEFAULT_SIMULATOR_RULES
  const subjects = useMemo(() => record?.subjects || [], [record])
  const availableYears = useMemo(() => computeAvailableYears(subjects), [subjects])

  const resolvedActiveYear = availableYears.includes(activeYear) ? activeYear : availableYears[availableYears.length - 1] || 1

  const semSubjects = useMemo(
    () => subjects.filter((subject) => subject.yearLevel === resolvedActiveYear && subject.semester === activeSem),
    [activeSem, resolvedActiveYear, subjects]
  )
  const yearSubjects = useMemo(
    () =>
      subjects.filter(
        (subject) => (subject.yearLevel === resolvedActiveYear && subject.semester !== 3) || (subject.yearLevel === resolvedActiveYear - 1 && subject.semester === 3)
      ),
    [resolvedActiveYear, subjects]
  )
  const scopeSubjects = targetScope === 'semestral' ? semSubjects : targetScope === 'yearly' ? yearSubjects : subjects
  const predictionSubjects = useMemo(
    () => scopeSubjects.filter((subject) => isUngradedSubject(subject) && !isExcludedFromQPI(subject)),
    [scopeSubjects]
  )

  const semMetrics = useMemo(() => calculateMetrics(semSubjects, rules), [rules, semSubjects])
  const yearMetrics = useMemo(() => calculateMetrics(yearSubjects, rules), [rules, yearSubjects])
  const cumulativeMetrics = useMemo(() => calculateMetrics(subjects, rules), [rules, subjects])

  const semTotalUnits = useMemo(() => semSubjects.reduce((total, subject) => total + subject.units, 0), [semSubjects])
  const yearTotalUnits = useMemo(() => yearSubjects.reduce((total, subject) => total + subject.units, 0), [yearSubjects])
  const cumulativeTotalUnits = useMemo(() => subjects.reduce((total, subject) => total + subject.units, 0), [subjects])

  const targetMetrics = targetScope === 'semestral' ? semMetrics : targetScope === 'yearly' ? yearMetrics : cumulativeMetrics
  const selectedTermMetrics = semMetrics
  const targetTotalUnits = targetScope === 'semestral' ? semTotalUnits : targetScope === 'yearly' ? yearTotalUnits : cumulativeTotalUnits
  const targetGradedUnits = targetScope === 'semestral' ? semMetrics.totalUnits : targetScope === 'yearly' ? yearMetrics.totalUnits : cumulativeMetrics.totalUnits

  const defaultRemainingUnits = useMemo(
    () => Math.max(targetTotalUnits - targetGradedUnits, 0),
    [targetGradedUnits, targetTotalUnits]
  )

  const effectiveRemainingUnits = targetScope === 'semestral'
    ? predictionSubjects.reduce((total, subject) => total + subject.units, 0)
    : Number(remainingUnitsInput || defaultRemainingUnits) || 0

  const targetAnalysis: TargetAnalysis | null = useMemo(() => {
    const targetQpi = Number(targetInput) || 0
    const remainingUnits = effectiveRemainingUnits
    return calculateTargetAnalysis(targetMetrics, targetQpi, remainingUnits, rules)
  }, [effectiveRemainingUnits, rules, targetInput, targetMetrics])

  const presets = useMemo<HonorPreset[]>(() => {
    if (targetScope === 'semestral') {
      return rules.honors.semestral.map((rule) => ({
        id: `semestral:${rule.label}`,
        label: rule.label,
        targetQpi: rule.minQpi,
        minUnits: rule.minUnits,
      }))
    }

    return rules.honors.graduation.map((rule) => ({
      id: `${targetScope}:${rule.label}`,
      label: rule.label,
      targetQpi: rule.minQpi,
      minUnits: rule.minUnits,
    }))
  }, [rules.honors.graduation, rules.honors.semestral, targetScope])

  const availableYearLabel = availableYears.length ? `Year ${resolvedActiveYear}` : 'Year 1'

  const remainingUnitsValue = targetScope === 'semestral' ? String(effectiveRemainingUnits) : remainingUnitsInput || String(defaultRemainingUnits)

  const predictableSubjectsCount = predictionSubjects.length
  const isAchievable = targetAnalysis?.achievable ?? false

  const handleTargetScopeChange = (nextScope: Scope) => {
    setTargetScope(nextScope)
    setSelectedPreset('')
    setRemainingUnitsInput('')
    setIsWaysOpen(false)
  }

  const handleYearChange = (nextYear: number) => {
    setActiveYear(nextYear)
    setRemainingUnitsInput('')
    setIsWaysOpen(false)
  }

  const handleSemChange = (nextSem: number) => {
    setActiveSem(nextSem)
    setRemainingUnitsInput('')
    setIsWaysOpen(false)
  }

  const applyPreset = (presetId: string) => {
    setSelectedPreset(presetId)
    const preset = presets.find((item) => item.id === presetId)
    if (!preset) return

    setTargetInput(preset.targetQpi.toFixed(2))
  }

  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-8">
      <div className="flex flex-col gap-4 items-center lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4 w-full">
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">Calculate your next QPI move.</h2> 
            <p className="mt-2 text-sm font-medium text-muted-foreground">
              {source === 'cloud' ? 'Cloud progress' : source === 'local' ? 'Local browser data' : 'No saved progress yet'}
              {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString()}` : ''}
            </p>
          </div>

          <div className="flex w-full flex-nowrap items-center justify-center gap-2 overflow-x-auto rounded-2xl px-3 py-3 sm:w-auto sm:flex-wrap sm:overflow-visible">
            <div className="relative">
              <button
                type="button"
                className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
              >
                <span className="sm:hidden">Y{resolvedActiveYear}</span>
                <span className="hidden sm:inline">{availableYearLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              <select
                value={resolvedActiveYear}
                onChange={(event) => handleYearChange(Number(event.target.value) || 1)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Select year"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="ml-0 flex min-w-0 flex-nowrap items-center gap-1 rounded-xl bg-muted p-1 sm:ml-2 sm:flex-wrap">
              <button
                type="button"
                onClick={() => handleSemChange(1)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 1 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                <span className="sm:hidden">1st</span>
                <span className="hidden sm:inline">1st Sem</span>
              </button>
              <button
                type="button"
                onClick={() => handleSemChange(2)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 2 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                <span className="sm:hidden">2nd</span>
                <span className="hidden sm:inline">2nd Sem</span>
              </button>
              <button
                type="button"
                onClick={() => handleSemChange(3)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 3 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                <span className="sm:hidden">Sum</span>
                <span className="hidden sm:inline">Summer</span>
              </button>
            </div>
          </div>

          <div className="mx-auto grid grid-cols-3 gap-2 sm:gap-3 lg:min-w-[34rem]">
            <div className="min-w-0 rounded-[1.15rem] border border-border bg-muted/20 p-2 text-center sm:rounded-[1.5rem] sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:gap-3 sm:text-[11px] sm:tracking-[0.22em]">
                <span>Selected term</span>
                <CalendarDays className="hidden h-3 w-3 text-primary sm:block sm:h-4 sm:w-4" />
              </div>
              <p className="mt-2 text-xl font-black text-foreground sm:text-2xl">{selectedTermMetrics.qpi.toFixed(2)}</p>
            </div>
            <div className="min-w-0 rounded-[1.15rem] border border-border bg-muted/20 p-2 text-center sm:rounded-[1.5rem] sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:gap-3 sm:text-[11px] sm:tracking-[0.22em]">
                <span>Yearly</span>
                <Layers3 className="hidden h-3 w-3 text-primary sm:block sm:h-4 sm:w-4" />
              </div>
              <p className="mt-2 text-xl font-black text-foreground sm:text-2xl">{yearMetrics.qpi.toFixed(2)}</p>
            </div>
            <div className="min-w-0 rounded-[1.15rem] border border-border bg-muted/20 p-2 text-center sm:rounded-[1.5rem] sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:gap-3 sm:text-[11px] sm:tracking-[0.22em]">
                <span>Cumulative</span>
                <GraduationCap className="hidden h-3 w-3 text-primary sm:block sm:h-4 sm:w-4" />
              </div>
              <p className="mt-2 text-xl font-black text-foreground sm:text-3xl">{cumulativeMetrics.qpi.toFixed(2)}</p>
            </div>
          </div>
        </div>

      </div>

      <section className="mt-6 rounded-[1.75rem] border border-border bg-muted/20 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Target scope</span>
            <div className="relative mt-2">
              <select
                value={targetScope}
                onChange={(event) => handleTargetScopeChange(event.target.value as Scope)}
                className="w-full appearance-none rounded-2xl border border-border bg-background px-4 py-3 pr-10 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
              >
                <option value="semestral">Semestral</option>
                <option value="yearly">Yearly</option>
                <option value="cumulative">Cumulative</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>

          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Honor preset</span>
            <div className="relative mt-2">
              {targetScope === 'yearly' ? (
                <div className="flex min-h-[3.25rem] items-center rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm font-semibold text-muted-foreground">
                  No available presets
                </div>
              ) : (
                <>
                  <select
                    value={selectedPreset}
                    onChange={(event) => applyPreset(event.target.value)}
                    className="w-full appearance-none rounded-2xl border border-border bg-background px-4 py-3 pr-10 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                  >
                    <option value="">Choose a preset</option>
                    {presets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </>
              )}
            </div>
          </label>

          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Target QPI</span>
            <input
              type="number"
              min={0}
              max={4}
              step={0.01}
              value={targetInput}
              onChange={(event) => setTargetInput(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Remaining units</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={remainingUnitsValue}
              readOnly={targetScope === 'semestral'}
              onChange={(event) => setRemainingUnitsInput(event.target.value)}
              className={`mt-2 w-full rounded-2xl border px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10 ${targetScope === 'semestral' ? 'cursor-not-allowed border-border/70 bg-muted/40' : 'border-border bg-background'}`}
            />
          </label>
        </div>

        {targetAnalysis && (
          <div className="mt-5 rounded-3xl bg-background/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ring-1 ring-border/70 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between mb-5">
              <p className="text-[11px] font-black uppercase tracking-[0.22em] text-foreground/70">Prediction results</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col items-center justify-center py-1 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Achievable</p>
                <p className={`mt-1 text-xl font-black sm:text-2xl ${isAchievable ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {isAchievable ? 'Yes' : 'No'}
                </p>
              </div>
              <div className="flex flex-col items-center justify-center py-1 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">QPI gap to goal</p>
                <p className={`mt-1 text-xl font-black sm:text-2xl ${targetAnalysis.deltaToTarget >= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {targetAnalysis.deltaToTarget > 0 ? '+' : ''}
                  {targetAnalysis.deltaToTarget.toFixed(2)}
                </p>
              </div>
              <div className="flex flex-col items-center justify-center py-1 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Subjects to be predicted</p>
                <div className="mt-2">
                  <p className="text-xl font-black text-foreground sm:text-2xl">{predictableSubjectsCount}</p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setIsWaysOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-black text-primary-foreground shadow-md shadow-primary/30 transition-all hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <Eye className="h-3.5 w-3.5" />
                Predict grades
              </button>
            </div>
          </div>
        )}
      </section>

      {isWaysOpen && (
        <PredictionPlannerModal
          key={`${targetScope}:${resolvedActiveYear}:${activeSem}:${predictionSubjects.map((subject) => subject.id).join('|')}`}
          isOpen={isWaysOpen}
          onClose={() => setIsWaysOpen(false)}
          subjects={predictionSubjects}
          scopeLabel={targetScope === 'semestral' ? 'Semestral' : targetScope === 'yearly' ? 'Yearly' : 'Cumulative'}
          targetQpi={Number(targetInput) || 0}
          currentMetrics={targetMetrics}
          rules={rules}
        />
      )}
    </section>
  )
}

export default DashboardQpiWidget