'use client'

import { useMemo, useState } from 'react'
import { CalendarDays, ChevronDown, GraduationCap, Layers3 } from 'lucide-react'
import { academicRules } from '@/lib/academic'
import { formatQpi } from '@/lib/qpi-display'
import { calculateMetrics } from '@/lib/academic'
import { computeAvailableYears } from '@/lib/academic'
import type { AcademicRecord, AcademicRules } from '@/lib/academic'

type Props = {
  record: AcademicRecord | null
  source: 'cloud' | 'local' | null
  updatedAt: string | null
}

export function DashboardQpiWidget({ record, source, updatedAt }: Props) {
  const [activeYear, setActiveYear] = useState<number>(1)
  const [activeSem, setActiveSem] = useState<number>(1)

  const rules: AcademicRules = academicRules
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
  const semMetrics = useMemo(() => calculateMetrics(semSubjects, rules), [rules, semSubjects])
  const yearMetrics = useMemo(() => calculateMetrics(yearSubjects, rules), [rules, yearSubjects])
  const cumulativeMetrics = useMemo(() => calculateMetrics(subjects, rules), [rules, subjects])


  const selectedTermMetrics = semMetrics

  const availableYearLabel = availableYears.length ? `Year ${resolvedActiveYear}` : 'Year 1'

  const handleYearChange = (nextYear: number) => {
    setActiveYear(nextYear)
  }

  const handleSemChange = (nextSem: number) => {
    setActiveSem(nextSem)
  }

  return (
    <section className="rounded-[2rem] border border-border bg-background/90 p-5 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-8">
      <div className="flex flex-col gap-4 items-center lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4 w-full">
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">Your QPI overview</h2>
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
              <p className="mt-2 text-xl font-black text-foreground sm:text-2xl">{formatQpi(selectedTermMetrics.qpi)}</p>
            </div>
            <div className="min-w-0 rounded-[1.15rem] border border-border bg-muted/20 p-2 text-center sm:rounded-[1.5rem] sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:gap-3 sm:text-[11px] sm:tracking-[0.22em]">
                <span>Yearly</span>
                <Layers3 className="hidden h-3 w-3 text-primary sm:block sm:h-4 sm:w-4" />
              </div>
              <p className="mt-2 text-xl font-black text-foreground sm:text-2xl">{formatQpi(yearMetrics.qpi)}</p>
            </div>
            <div className="min-w-0 rounded-[1.15rem] border border-border bg-muted/20 p-2 text-center sm:rounded-[1.5rem] sm:p-4 sm:text-left">
              <div className="flex items-center justify-center gap-1 text-[8px] font-black uppercase tracking-[0.14em] text-muted-foreground sm:justify-between sm:gap-3 sm:text-[11px] sm:tracking-[0.22em]">
                <span>Cumulative</span>
                <GraduationCap className="hidden h-3 w-3 text-primary sm:block sm:h-4 sm:w-4" />
              </div>
              <p className="mt-2 text-xl font-black text-foreground sm:text-3xl">{formatQpi(cumulativeMetrics.qpi)}</p>
            </div>
          </div>
        </div>

      </div>

    </section>
  )
}

export default DashboardQpiWidget
