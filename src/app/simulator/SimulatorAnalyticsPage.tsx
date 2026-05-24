'use client'

import { Sparkles } from 'lucide-react'
import { SimulatorHeroSection } from '@/components/simulator/SimulatorHeroSection'
import { SimulatorScenarioRail } from '@/components/simulator/SimulatorScenarioRail'
import { SimulatorControlsCard } from '@/components/simulator/SimulatorControlsCard'
import { SimulatorPlanningSection } from '@/components/simulator/SimulatorPlanningSection'
import { SimulatorInsightsSection } from '@/components/simulator/SimulatorInsightsSection'
import type { SimulatorState } from './hooks/useSimulatorState'

export function SimulatorAnalyticsPage(state: SimulatorState) {
  return (
    <main className="relative flex-1 bg-background pb-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />

      <div className="container relative mx-auto max-w-7xl px-4 py-6 sm:py-10 space-y-6">
        <SimulatorHeroSection
          currentQpi={state.summary?.current.qpi ?? state.base.currentQpi}
          projectedQpi={state.summary?.projected.qpi ?? state.base.currentQpi}
          weightedPoints={state.summary?.projected.weightedPoints ?? state.base.weightedPoints}
          standing={state.summary?.projected.standing ?? 'Good Standing'}
        />

        <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <SimulatorScenarioRail
              scenarios={state.scenarios}
              activeScenarioId={state.activeScenarioId}
              onSelectScenario={state.setActiveScenarioId}
              onCreateScenario={state.createScenario}
              scenarioSummaries={state.scenarioSummaries}
            />

            <SimulatorControlsCard
              activeScenario={state.activeScenario}
              sessionAuthenticated={state.sessionAuthenticated}
              onRenameScenario={(name) => state.updateScenarioById(state.activeScenario.id, (current) => ({ ...current, name }))}
              onSaveScenario={() => state.saveCurrentScenario()}
              onDuplicateScenario={state.duplicateScenario}
              onDeleteScenario={state.deleteScenario}
            />

            <SimulatorPlanningSection
              futurePlans={state.activeScenario?.futurePlans || []}
              onAddFutureSemester={state.addFutureSemester}
              onAddPlannedSubject={state.addPlannedSubject}
              onUpdatePlannedSubject={state.updatePlannedSubject}
              onRemovePlannedSubject={state.removePlannedSubject}
            />
          </div>

          <SimulatorInsightsSection
            targetInput={state.targetInput}
            remainingUnitsInput={state.remainingUnitsInput}
            onTargetInputChange={state.setTargetInput}
            onRemainingUnitsInputChange={state.setRemainingUnitsInput}
            onApplyTargetPlan={() => state.updateTargetPlan(Number(state.targetInput) || 0, Number(state.remainingUnitsInput) || 0)}
            targetAnalysis={state.targetAnalysis}
            honors={state.summary?.honors || []}
            rules={state.rules}
            onUpdateRules={state.updateRuleField}
            recoveryBestCase={(state.targetAnalysis?.bestCaseQpi ?? state.summary?.projected.qpi ?? state.base.currentQpi).toFixed(2)}
            recoveryWorstCase={(state.targetAnalysis?.worstCaseQpi ?? state.summary?.projected.qpi ?? state.base.currentQpi).toFixed(2)}
            standing={state.summary?.projected.standing ?? 'Good Standing'}
            impactAnalysis={state.impactAnalysis}
            compareCards={state.compareCards}
          />
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="hidden sm:block">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Projected cumulative QPI</p>
            <p className="text-2xl font-black text-foreground">{state.summary?.projected.qpi.toFixed(2) ?? state.base.currentQpi.toFixed(2)}</p>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => state.saveCurrentScenario()}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition-all hover:bg-primary/90"
            >
              <Sparkles className="h-4 w-4" />
              Save scenario
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}