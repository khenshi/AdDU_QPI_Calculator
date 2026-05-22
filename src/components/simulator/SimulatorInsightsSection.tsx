'use client'

import { Activity, RefreshCcw, ShieldCheck, Target } from 'lucide-react'
import { EmptyState, InfoPill, RuleSlider } from './SimulatorPrimitives'
import type { SimulatorRules, SubjectImpact, TargetAnalysis } from '@/lib/simulator/types'

export function SimulatorInsightsSection({
  targetInput,
  remainingUnitsInput,
  onTargetInputChange,
  onRemainingUnitsInputChange,
  onApplyTargetPlan,
  targetAnalysis,
  honors,
  rules,
  onUpdateRules,
  recoveryBestCase,
  recoveryWorstCase,
  standing,
  impactAnalysis,
  compareCards,
}: {
  targetInput: string
  remainingUnitsInput: string
  onTargetInputChange: (value: string) => void
  onRemainingUnitsInputChange: (value: string) => void
  onApplyTargetPlan: () => void
  targetAnalysis: TargetAnalysis | null
  honors: string[]
  rules: SimulatorRules
  onUpdateRules: (rules: SimulatorRules) => void
  recoveryBestCase: string
  recoveryWorstCase: string
  standing: string
  impactAnalysis: SubjectImpact[]
  compareCards: Array<{ id: string; name: string; qpi: number; units: number; standing: string; honors: string[] }>
}) {
  return (
    <aside className="space-y-4">
      <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <h2 className="text-xl font-black tracking-tight text-foreground">Target QPI</h2>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Target QPI</span>
            <input
              type="number"
              min={0}
              max={4}
              step={0.01}
              value={targetInput}
              onChange={(event) => onTargetInputChange(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Remaining units</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={remainingUnitsInput}
              onChange={(event) => onRemainingUnitsInputChange(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none"
            />
          </label>

          <button
            type="button"
            onClick={onApplyTargetPlan}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition-all hover:bg-primary/90"
          >
            Calculate target requirement
          </button>

          {targetAnalysis && (
            <div className="grid gap-3 rounded-3xl border border-border bg-muted/20 p-4">
              <InfoPill label="Required average" value={targetAnalysis.requiredAverage.toFixed(2)} />
              <InfoPill label="Achievable" value={targetAnalysis.achievable ? 'Yes' : 'No'} />
              <InfoPill label="Difficulty" value={targetAnalysis.difficulty} />
              <InfoPill label="Best case" value={targetAnalysis.bestCaseQpi.toFixed(2)} />
            </div>
          )}
        </div>
      </section>

      <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h2 className="text-xl font-black tracking-tight text-foreground">Honor tracker</h2>
        </div>

        <div className="mt-4 space-y-3">
          {honors.length ? (
            honors.map((honor) => (
              <div key={honor} className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary">
                {honor}
              </div>
            ))
          ) : (
            <EmptyState
              icon={<ShieldCheck className="h-9 w-9 text-primary/40" />}
              title="No honor match yet"
              description="Adjust projected grades, residency units, or target rules to test honors eligibility."
            />
          )}

          <details className="rounded-3xl border border-border bg-muted/20 p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-foreground">
              Honor rules
              <Activity className="h-4 w-4 text-muted-foreground" />
            </summary>
            <div className="mt-4 space-y-3">
              <RuleSlider label="Minimum units" value={rules.honors.graduation[0]?.minUnits ?? 150} onChange={(value) => onUpdateRules({ ...rules, honors: { ...rules.honors, graduation: rules.honors.graduation.map((rule) => ({ ...rule, minUnits: value })) } })} />
              <RuleSlider label="Residency units" value={rules.honors.graduation[0]?.requireResidencyUnits ?? 30} onChange={(value) => onUpdateRules({ ...rules, honors: { ...rules.honors, graduation: rules.honors.graduation.map((rule) => ({ ...rule, requireResidencyUnits: value })) } })} />
            </div>
          </details>
        </div>
      </section>

      <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-2">
          <RefreshCcw className="h-4 w-4 text-primary" />
          <h2 className="text-xl font-black tracking-tight text-foreground">Recovery</h2>
        </div>

        <div className="mt-4 grid gap-3">
          <InfoPill label="Best possible QPI" value={recoveryBestCase} />
          <InfoPill label="Lowest possible QPI" value={recoveryWorstCase} />
          <InfoPill label="Current standing" value={standing} />
        </div>
      </section>

      <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Impact analysis</p>
            <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Subjects that move the needle most</h2>
          </div>
          <div className="rounded-full bg-muted/40 px-3 py-1 text-[11px] font-bold text-muted-foreground">
            {impactAnalysis.length} analyzed
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {impactAnalysis.slice(0, 6).map((impact) => (
            <div key={impact.subjectId} className="rounded-3xl border border-border bg-muted/20 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">Impact score {impact.impactScore.toFixed(2)}</p>
              <h3 className="mt-1 text-base font-black text-foreground">{impact.subjectLabel}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Changing {impact.currentGrade || 'Unset'} to {impact.targetGrade} raises QPI by +{impact.qpiDelta.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-4xl border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Compare scenarios</p>
            <h2 className="mt-1 text-xl font-black tracking-tight text-foreground">Scan outcomes side-by-side</h2>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {compareCards.map((card) => (
            <div key={card.id} className="rounded-3xl border border-border bg-muted/20 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground">{card.name}</p>
              <div className="mt-2 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-black text-foreground">{card.qpi.toFixed(2)}</p>
                  <p className="text-xs font-semibold text-muted-foreground">{card.standing}</p>
                </div>
                <div className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-primary">
                  {card.units.toFixed(1)} units
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold text-primary">
                {card.honors.slice(0, 2).map((honor) => (
                  <span key={honor} className="rounded-full border border-primary/20 bg-primary/5 px-2 py-1">
                    {honor}
                  </span>
                ))}
                {!card.honors.length && <span className="rounded-full border border-border bg-background px-2 py-1 text-muted-foreground">No honor match</span>}
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  )
}
