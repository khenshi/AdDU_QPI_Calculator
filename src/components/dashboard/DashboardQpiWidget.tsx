'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, ChevronDown, GraduationCap, Layers3, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { calculateMetrics, calculateTargetAnalysis } from '@/lib/simulator/engine'
import { computeAvailableYears } from '@/app/simulator/utils/selectors'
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

const normalizeSubjects = (subjects: Array<Record<string, unknown>>): AcademicSubject[] =>
  subjects.map((subject, index) => {
    const subjectPreset = (subject.subjectPreset as Record<string, unknown> | undefined) || undefined
    const presetSubject = (subjectPreset?.subject as Record<string, unknown> | undefined) || undefined

    const code = (subject.code as string | undefined) || (presetSubject?.code as string | undefined) || (subject.id as string | undefined) || `subject-${index + 1}`
    const name = (subject.name as string | undefined) || (presetSubject?.name as string | undefined) || 'Subject'
    const units = Number(subject.units ?? presetSubject?.units ?? 0)
    const yearLevel = Number(subject.yearLevel ?? subjectPreset?.yearLevel ?? 1)
    const semester = Number(subject.semester ?? subjectPreset?.semester ?? 1)

    return {
      id: (subject.id as string) || code,
      code,
      name,
      units,
      grade: (subject.grade as AcademicSubject['grade']) || '',
      yearLevel,
      semester,
      completed: Boolean(subject.grade),
      attemptGroup: (subject.subjectPresetId as string | undefined) || code,
    }
  })

export function DashboardQpiWidget({ record, source, updatedAt }: Props) {
  const [targetScope, setTargetScope] = useState<Scope>('cumulative')
  const [activeYear, setActiveYear] = useState<number>(1)
  const [activeSem, setActiveSem] = useState<number>(1)
  const [targetInput, setTargetInput] = useState('3.5')
  const [remainingUnitsInput, setRemainingUnitsInput] = useState('15')
  const [selectedPreset, setSelectedPreset] = useState('')

  const rules: SimulatorRules = DEFAULT_SIMULATOR_RULES
  const subjects = record?.subjects || []
  const availableYears = useMemo(() => computeAvailableYears(subjects), [subjects])

  useEffect(() => {
    const nextYear = availableYears[availableYears.length - 1] || 1
    if (!availableYears.includes(activeYear)) {
      setActiveYear(nextYear)
    }
  }, [activeYear, availableYears])

  const semSubjects = useMemo(
    () => subjects.filter((subject) => subject.yearLevel === activeYear && subject.semester === activeSem),
    [activeSem, activeYear, subjects]
  )
  const yearSubjects = useMemo(() => subjects.filter((subject) => subject.yearLevel === activeYear), [activeYear, subjects])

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

  const targetAnalysis: TargetAnalysis | null = useMemo(() => {
    const targetQpi = Number(targetInput) || 0
    const remainingUnits = Number(remainingUnitsInput) || 0
    return calculateTargetAnalysis(targetMetrics, targetQpi, remainingUnits, rules)
  }, [remainingUnitsInput, rules, targetInput, targetMetrics])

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

  useEffect(() => {
    setRemainingUnitsInput(String(defaultRemainingUnits))
  }, [defaultRemainingUnits])

  useEffect(() => {
    setSelectedPreset('')
  }, [targetScope])

  const availableYearLabel = availableYears.length ? `Year ${activeYear}` : 'Year 1'

  const applyPreset = (presetId: string) => {
    setSelectedPreset(presetId)
    const preset = presets.find((item) => item.id === presetId)
    if (!preset) return

    setTargetInput(preset.targetQpi.toFixed(2))
    setRemainingUnitsInput(String(Math.max(defaultRemainingUnits || preset.minUnits, preset.minUnits)))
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
          <div className="rounded-[1.5rem] border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-3 text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">
              <span>Standing</span>
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-base font-black text-primary">{targetMetrics.standing}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background px-3 py-3">
        <button
          type="button"
          onClick={() => setActiveYear((current) => Math.max(availableYears[0] || 1, current - 1))}
          className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground transition-all hover:border-primary/30 hover:bg-primary/5"
        >
          Prev Year
        </button>
        <div className="relative">
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground"
          >
            <span>{availableYearLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
          <select
            value={activeYear}
            onChange={(event) => setActiveYear(Number(event.target.value) || 1)}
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
        <button
          type="button"
          onClick={() => setActiveYear((current) => Math.min(availableYears[availableYears.length - 1] || current, current + 1))}
          className="rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground transition-all hover:border-primary/30 hover:bg-primary/5"
        >
          Next Year
        </button>

        <div className="ml-0 flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-muted p-1 sm:ml-2">
          <button
            type="button"
            onClick={() => setActiveSem(1)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 1 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
          >
            1st Sem
          </button>
          <button
            type="button"
            onClick={() => setActiveSem(2)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${activeSem === 2 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
          >
            2nd Sem
          </button>
          <button
            type="button"
            onClick={() => setActiveSem(3)}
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
                onChange={(event) => setTargetScope(event.target.value as Scope)}
                className="w-full appearance-none rounded-2xl border border-border bg-background px-4 py-3 pr-10 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
              >
                <option value="semestral">Semestral</option>
                <option value="yearly">Yearly</option>
                <option value="cumulative">Cumulative</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </label>

          <label className="block sm:col-span-2">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Honor preset</span>
            <div className="relative mt-2">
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
              value={remainingUnitsInput}
              onChange={(event) => setRemainingUnitsInput(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
            />
          </label>
        </div>

        {targetAnalysis && (
          <div className="mt-4 grid gap-3 rounded-3xl border border-border bg-background/80 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Required average</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.requiredAverage.toFixed(2)}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Achievable</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.achievable ? 'Yes' : 'No'}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Difficulty</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.difficulty}</p>
            </div>
            <div className="rounded-2xl border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Best case</p>
              <p className="mt-1 text-lg font-black text-foreground">{targetAnalysis.bestCaseQpi.toFixed(2)}</p>
            </div>
          </div>
        )}
      </section>
    </section>
  )
}

export default DashboardQpiWidget