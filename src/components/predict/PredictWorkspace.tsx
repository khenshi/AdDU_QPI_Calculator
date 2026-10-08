'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Calendar, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { academicRules, calculateQPI, calculateTargetAnalysis, computeAvailableYears, isPendingGrade, suggestGrades, type AcademicRecord } from '@/lib/academic'
import { formatQpi } from '@/lib/qpi-display'
import { getPredictionProjection } from '@/lib/prediction-projection'
import { usePredictionStore, type PredictionScope, type PredictionStage } from '@/store/usePredictionStore'
import { GradePredictionPlanner } from './GradePredictionPlanner'
import { PredictDropdown } from './PredictDropdown'
import { ProjectionSummary } from './ProjectionSummary'

type Props = { record: AcademicRecord | null; source: 'cloud' | 'local' | null; updatedAt: string | null }
const stages: { id: PredictionStage; label: string }[] = [{ id: 'goal', label: 'Set Goal' }, { id: 'grades', label: 'Assign Grades' }]
const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-border bg-muted px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40'
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50'

export function PredictWorkspace({ record, source, updatedAt }: Props) {
  const { stage, targetScope, activeYear, activeSem, targetInput, selectedPreset, drafts, setView, setPredictions } = usePredictionStore()
  const [expanded, setExpanded] = useState(false)
  const [isYearOpen, setIsYearOpen] = useState(false)
  const yearRef = useRef<HTMLDivElement>(null)
  const subjects = record?.subjects || []
  const years = computeAvailableYears(subjects)
  const year = years.includes(activeYear) ? activeYear : years[years.length - 1]
  const scopeSubjects = subjects.filter(subject => targetScope === 'cumulative' || (targetScope === 'semestral' ? subject.yearLevel === year && subject.semester === activeSem : (subject.yearLevel === year && subject.semester !== 3) || (subject.yearLevel === year - 1 && subject.semester === 3)))
  const current = calculateQPI(scopeSubjects)
  const pending = scopeSubjects.filter(isPendingGrade)
  const remainingUnits = pending.reduce((sum, subject) => sum + subject.units, 0)
  const target = targetInput.trim() ? Number(targetInput) : NaN
  const validTarget = Number.isFinite(target) && target >= 0 && target <= 4
  const analysis = validTarget ? calculateTargetAnalysis(current, target, remainingUnits) : null
  const draftKey = JSON.stringify([record?.id, targetScope, year, activeSem])
  const predictions = drafts[draftKey] || {}
  const projection = getPredictionProjection(current, pending, predictions, validTarget ? target : 0)
  const suggested = validTarget ? suggestGrades(current, pending, target) : null
  const presets = (targetScope === 'semestral' ? academicRules.honors.semestral : academicRules.honors.graduation).map(preset => ({ ...preset, id: `${targetScope}:${preset.label}` }))
  const scopeOptions = [{ value: 'semestral', label: 'Semestral' }, { value: 'yearly', label: 'Yearly' }, { value: 'cumulative', label: 'Cumulative' }]
  const presetOptions = [{ value: '', label: 'Custom target' }, ...presets.map(preset => ({ value: preset.id, label: preset.label }))]
  const goalPossible = Boolean(validTarget && current.totalUnits > 0 && analysis?.achievable)
  const goTo = (next: PredictionStage) => {
    if (next !== 'goal' && !validTarget) return
    setView({ stage: next })
    setExpanded(false)
  }

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!yearRef.current?.contains(event.target as Node)) setIsYearOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return <div className={stage === 'grades' ? expanded ? 'pb-[28rem]' : 'pb-40' : ''}>
    <div className="mb-5 border-b border-border pb-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <nav aria-label="Prediction steps">
          <ol className="flex items-center justify-center gap-1 sm:gap-2 md:justify-start">
            {stages.map((item, index) => <li key={item.id} className="flex min-w-0 items-center gap-1 sm:gap-2">
              <button type="button" onClick={() => goTo(item.id)} aria-label={item.label} aria-current={stage === item.id ? 'step' : undefined} disabled={item.id !== 'goal' && !validTarget} className={`flex min-h-10 w-auto shrink-0 items-center justify-center rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-11 sm:px-5 sm:text-sm ${stage === item.id ? 'bg-primary text-primary-foreground shadow-sm' : 'border border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}>
                {item.label}
              </button>
              {index < stages.length - 1 && <ArrowRight aria-hidden="true" className="h-4 w-6 shrink-0 text-muted-foreground" />}
            </li>)}
          </ol>
        </nav>

        <div className="flex w-full flex-row items-center justify-center gap-2 sm:gap-3 md:w-auto md:justify-end">
          <div className="relative" ref={yearRef}>
            <button type="button" onClick={() => setIsYearOpen(!isYearOpen)} aria-expanded={isYearOpen} aria-haspopup="listbox" className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted px-3 py-2 transition-all hover:bg-muted/80 sm:min-w-[120px]">
              <span className="flex items-center gap-1.5"><Calendar aria-hidden="true" className="h-3.5 w-3.5 text-primary" /><span className="text-xs font-bold text-foreground sm:hidden">Y{year}</span><span className="hidden text-sm font-bold text-foreground sm:inline">Year {year}</span></span>
              <ChevronDown aria-hidden="true" className={`h-3 w-3 text-muted-foreground transition-transform sm:h-4 sm:w-4 ${isYearOpen ? 'rotate-180' : ''}`} />
            </button>
            {isYearOpen && <div role="listbox" aria-label="Prediction year" className="absolute left-0 right-0 top-full z-50 mt-1 min-w-[90px] overflow-hidden rounded-xl border border-border bg-background p-1 shadow-xl">
              {years.map(value => <button type="button" role="option" aria-selected={year === value} key={value} onClick={() => { setView({ activeYear: value }); setIsYearOpen(false) }} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold transition-all ${year === value ? 'bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-primary'}`}>Year {value}{year === value && <Check aria-hidden="true" className="h-3 w-3" />}</button>)}
            </div>}
          </div>

          <div aria-label="Prediction semester" className="flex rounded-xl bg-muted p-0.5 sm:p-1">
            {[1, 2, 3].map(semester => <button key={semester} type="button" aria-pressed={activeSem === semester} onClick={() => setView({ activeSem: semester })} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all sm:px-3 sm:text-sm ${activeSem === semester ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}>
              <span className="sm:hidden">{semester === 3 ? 'Sum' : semester === 1 ? '1st' : '2nd'}</span><span className="hidden sm:inline">{semester === 3 ? 'Summer' : semester === 1 ? '1st Sem' : '2nd Sem'}</span>
            </button>)}
          </div>
        </div>
      </div>
    </div>

    <h2 className="mb-3 text-xl font-bold tracking-tight text-foreground">{stage === 'goal' ? 'Your Goal' : 'Assign Grades'}</h2>

    {stage === 'goal' && <section aria-label="Your Goal" className="rounded-2xl border border-border bg-background p-4 sm:p-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <PredictDropdown label="Target Scope" value={targetScope} options={scopeOptions} onChange={value => setView({ targetScope: value as PredictionScope, selectedPreset: '' })} />
        <PredictDropdown label="Honor Preset" value={selectedPreset} options={presetOptions} onChange={value => { const preset = presets.find(item => item.id === value); setView({ selectedPreset: value, ...(preset ? { targetInput: formatQpi(preset.minQpi) } : {}) }) }} />
        <label className="col-span-2 text-xs font-medium text-muted-foreground sm:col-span-1">Target QPI<input type="number" min="0" max="4" step="0.01" value={targetInput} onChange={event => setView({ targetInput: event.target.value, selectedPreset: '' })} aria-invalid={!validTarget} aria-describedby={!validTarget ? 'target-error' : undefined} className={fieldClass} /></label>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
        {[['Current QPI', formatQpi(current.qpi)], ['Target QPI', validTarget ? formatQpi(target) : '—'], ['Highest Possible', analysis ? formatQpi(analysis.bestCaseQpi) : '—']].map(([label, value]) => <div key={label}><dt className="text-[11px] leading-4 text-muted-foreground">{label}</dt><dd className="mt-1 text-lg font-bold tabular-nums text-foreground">{value}</dd></div>)}
      </dl>
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <p role="status" className={`text-sm font-semibold ${goalPossible ? 'text-emerald-600' : 'text-red-600'}`}>{!validTarget ? 'Enter a target' : goalPossible ? 'Possible' : 'Not possible'}</p>
          <p className="text-right text-xs leading-5 text-muted-foreground">Remaining: {pending.length} subjects · {remainingUnits} units</p>
        </div>
        {!validTarget && <p id="target-error" role="alert" className="mt-2 text-xs text-red-600">Enter a target QPI from 0 to 4.</p>}
      </div>
      <div className="mt-5 flex sm:justify-end">
        <button type="button" onClick={() => goTo('grades')} disabled={!validTarget} className={`${actionClass} w-full sm:w-auto`}>Continue to grades<ArrowRight aria-hidden="true" className="h-4 w-4" /></button>
      </div>
    </section>}

    {stage === 'grades' && <section aria-label="Assign predicted grades">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-semibold tabular-nums text-foreground">{projection.assigned} / {projection.total} set</p>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setPredictions(draftKey, {})} disabled={!projection.assigned} className="min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40">Clear all</button>
          <button type="button" onClick={() => suggested && setPredictions(draftKey, suggested)} disabled={!suggested || !pending.length} className={`${actionClass} min-h-10 shrink-0 px-3 sm:px-4`}><span className="sm:hidden">Suggest</span><span className="hidden sm:inline">Suggest grades</span></button>
        </div>
      </div>
      {!suggested && <p className="mb-3 text-xs leading-5 text-muted-foreground">No grade combination reaches this target. You can still assign grades to explore alternatives.</p>}
      <GradePredictionPlanner key={draftKey} subjects={pending} predictions={predictions} scope={targetScope} onChange={(id, grade) => setPredictions(draftKey, { ...predictions, [id]: grade })} />
    </section>}

    {stage === 'grades' && <section aria-label="Live projection" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-5xl px-5 pt-3 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-4">
            <dl className="flex items-stretch"><div className="border-r border-border pr-5 sm:pr-6"><dt className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground sm:text-[10px]">Projected QPI</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-foreground">{formatQpi(projection.projectedQpi)}</dd></div><div className="pl-5 sm:pl-6"><dt className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground sm:text-[10px]">Target QPI</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-foreground">{validTarget ? formatQpi(target) : '—'}</dd></div></dl>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground sm:text-[10px]">Target status</p>
              <p role="status" aria-live="polite" className={`whitespace-nowrap text-[10px] font-bold sm:mt-1 sm:text-xs ${projection.possible ? 'text-emerald-600' : 'text-red-600'}`}>{projection.possible ? 'Possible' : 'Not possible'}</p>
            </div>
          </div>
          <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="projection-details" aria-label={expanded ? 'Hide details' : 'View details'} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary"><span>{expanded ? 'Hide details' : 'View details'}</span>{expanded ? <ChevronDown aria-hidden="true" className="h-4 w-4" /> : <ChevronUp aria-hidden="true" className="h-4 w-4" />}</button>
        </div>
        {expanded && <div id="projection-details" className="mt-3 max-h-[40dvh] overflow-y-auto border-t border-border py-4"><ProjectionSummary currentQpi={current.qpi} targetQpi={validTarget ? target : 0} projection={projection} /></div>}
      </div>
    </section>}
    <p className="mt-4 text-xs text-muted-foreground flex justify-center">{source === 'cloud' ? 'Cloud progress' : 'Local browser data'}{updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleDateString()}` : ''} · Predictions do not change your grades.</p>
  </div>
}
