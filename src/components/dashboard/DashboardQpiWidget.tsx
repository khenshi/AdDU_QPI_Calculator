'use client'

import { useMemo, useState } from 'react'
import { Activity, ChevronDown, Eye, GraduationCap, Layers3, Sparkles } from 'lucide-react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { calculateMetrics, calculateTargetAnalysis } from '@/lib/simulator/engine'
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
  const yearSubjects = useMemo(() => subjects.filter((subject) => subject.yearLevel === resolvedActiveYear), [resolvedActiveYear, subjects])
  const scopeSubjects = targetScope === 'semestral' ? semSubjects : targetScope === 'yearly' ? yearSubjects : subjects
  const predictionSubjects = useMemo(() => scopeSubjects.filter(isUngradedSubject), [scopeSubjects])

  const semMetrics = useMemo(() => calculateMetrics(semSubjects, rules), [rules, semSubjects])
  const yearMetrics = useMemo(() => calculateMetrics(yearSubjects, rules), [rules, yearSubjects])
  const cumulativeMetrics = useMemo(() => calculateMetrics(subjects, rules), [rules, subjects])

  const semTotalUnits = useMemo(() => semSubjects.reduce((total, subject) => total + subject.units, 0), [semSubjects])
  const yearTotalUnits = useMemo(() => yearSubjects.reduce((total, subject) => total + subject.units, 0), [yearSubjects])
  const cumulativeTotalUnits = useMemo(() => subjects.reduce((total, subject) => total + subject.units, 0), [subjects])

  const targetMetrics = targetScope === 'semestral' ? semMetrics : targetScope === 'yearly' ? yearMetrics : cumulativeMetrics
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

  const predictionSummaryLabel = predictionSubjects.length
    ? `${predictionSubjects.length} subject${predictionSubjects.length === 1 ? '' : 's'} need predictions`
    : 'No predictions needed'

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
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 sm:p-8 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] backdrop-blur-md">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-black uppercase tracking-[0.24em] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            QPI Simulator
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-foreground sm:text-5xl">Simulate your next QPI move.</h2>
            <p className="mt-2 text-sm font-medium text-muted-foreground">
              {source === 'cloud' ? 'Cloud progress' : source === 'local' ? 'Local browser data' : 'No saved progress yet'}
              {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString()}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[34rem]">
          <div className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-3 text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
              <span>Selected term</span>
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-black text-foreground">{targetMetrics.qpi.toFixed(2)}</p>
          </div>
          <div className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-3 text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
              <span>Yearly</span>
              <Layers3 className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-black text-foreground">{yearMetrics.qpi.toFixed(2)}</p>
          </div>
          <div className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-3 text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
              <span>Cumulative</span>
              <GraduationCap className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-black text-foreground">{cumulativeMetrics.qpi.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background px-3 py-3">
        <div className="relative">
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground"
          >
            <span>{availableYearLabel}</span>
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
        <div className="ml-0 flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-muted p-1 sm:ml-2">
          <button
            type="button"
            onClick={() => handleSemChange(1)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 1 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
          >
            1st Sem
          </button>
          <button
            type="button"
            onClick={() => handleSemChange(2)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 2 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
          >
            2nd Sem
          </button>
          <button
            type="button"
            onClick={() => handleSemChange(3)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 3 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
          >
            Summer
          </button>
        </div>
      </div>

      <section className="mt-6 rounded-[1.75rem] border border-border bg-muted/20 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
            {targetScope === 'semestral' && (
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                This is tied to the remaining subjects in the selected semester.
              </p>
            )}
          </label>
        </div>

        {targetAnalysis && (
          <div className="mt-4 grid gap-3 rounded-3xl border border-border bg-background/80 p-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Prediction planner</p>
                  <p className="mt-1 text-lg font-black text-foreground">{predictionSummaryLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWaysOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-black text-foreground transition-all hover:border-primary/40 hover:text-primary"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Predict grades
                </button>
              </div>
              <p className="mt-3 text-xs font-medium leading-relaxed text-muted-foreground">
                Select only the subjects without grades to see if your target still holds.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Achievable</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.achievable ? 'Yes' : 'No'}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Needed average per sem</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.requiredAverage.toFixed(2)}</p>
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