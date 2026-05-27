'use client'

import { resolveSimulatorSummary } from '@/lib/simulator/engine'
import type { SimulatorScenarioDto, AcademicRecord, SimulatorRules } from '@/lib/simulator/types'

export const computeScenarioSummaries = (scenarios: SimulatorScenarioDto[], base: AcademicRecord, rules: SimulatorRules) =>
  Object.fromEntries(
    scenarios.map((scenario) => {
      const scenarioSummary = resolveSimulatorSummary(base, scenario.projectedGrades, scenario.futurePlans, scenario.targetPlan, rules)
      return [scenario.id, { projectedQpi: scenarioSummary.projected.qpi, projectedUnits: scenarioSummary.projected.totalUnits, honors: scenarioSummary.honors }]
    })
  ) as Record<string, { projectedQpi: number; projectedUnits: number; honors: string[] }>

export const computeAvailableYears = (subjects: AcademicRecord['subjects']) => {
  const years = Array.from(new Set(subjects.map((s) => s.yearLevel))).sort((a, b) => a - b)
  return years.length ? years : [1]
}
