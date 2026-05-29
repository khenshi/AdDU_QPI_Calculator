'use client'

import type { Dispatch, SetStateAction } from 'react'
const defaultUid = () => crypto.randomUUID()
import type { SimulatorScenarioDto, SimulationSubjectOverride, AcademicRecord, SimulatorRules } from '@/lib/simulator/types'

type UseScenarioActionsDeps = {
  baseRecord: AcademicRecord | null
  rules: SimulatorRules
  scenarios: SimulatorScenarioDto[]
  setScenarios: Dispatch<SetStateAction<SimulatorScenarioDto[]>>
  activeScenarioId: string
  setActiveScenarioId: Dispatch<SetStateAction<string>>
  sessionAuthenticated: boolean
  createMutation: any
  deleteMutation: any
  saveMutation: any
  setEditRevision: Dispatch<SetStateAction<number>>
  normalizeScenario: (s: SimulatorScenarioDto, r: SimulatorRules) => SimulatorScenarioDto
  createDraftScenario: (base: AcademicRecord | null, rules: SimulatorRules, name?: string) => SimulatorScenarioDto
  createPlannedSemester: (record: AcademicRecord, semesterIndex: number) => any
  uid?: () => string
}

export function useScenarioActions(deps: UseScenarioActionsDeps) {
  const uid = deps.uid || defaultUid

  const updateScenarioById = (scenarioId: string, transform: (scenario: SimulatorScenarioDto) => SimulatorScenarioDto) => {
    deps.setScenarios((current) => current.map((scenario) => (scenario.id === scenarioId ? transform(scenario) : scenario)))
    deps.setEditRevision((current) => (typeof current === 'number' ? current + 1 : 1))
  }

  const ensureScenario = () => {
    const active = deps.scenarios.find((s) => s.id === deps.activeScenarioId) || deps.scenarios[0] || null
    if (active) return active
    const draft = deps.createDraftScenario(deps.baseRecord, deps.rules)
    deps.setScenarios([draft])
    deps.setActiveScenarioId(draft.id)
    return draft
  }

  const upsertProjectedOverride = (subjectId: string, updater: (override: SimulationSubjectOverride | undefined) => SimulationSubjectOverride | null) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => {
      const existing = current.projectedGrades.find((item) => item.subjectId === subjectId)
      const next = updater(existing)
      const projectedGrades = current.projectedGrades.filter((item) => item.subjectId !== subjectId)
      if (next) projectedGrades.push(next)
      return { ...current, projectedGrades, metadata: { ...current.metadata, lastCalculatedAt: new Date().toISOString() } }
    })
    return scenario
  }

  const updateSubjectProjection = (subjectId: string, patch: Partial<SimulationSubjectOverride>) => {
    const baseSubject = deps.baseRecord?.subjects.find((subject) => subject.id === subjectId)
    upsertProjectedOverride(subjectId, (existing) => {
      const next = { subjectId, ...(existing || {}), ...patch }
      const baseGrade = baseSubject?.grade || ''
      const sameAsBase =
        next.grade === baseGrade &&
        (patch.units === undefined || patch.units === baseSubject?.units) &&
        (patch.name === undefined || patch.name === baseSubject?.name) &&
        (patch.code === undefined || patch.code === baseSubject?.code)

      return sameAsBase ? null : next
    })
  }

  const addFutureSemester = () => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({
      ...current,
      futurePlans: [...current.futurePlans, deps.createPlannedSemester(deps.baseRecord || { id: 'local-record', title: 'Academic Record', currentQpi: 0, totalUnits: 0, weightedPoints: 0, subjects: [] }, current.futurePlans.length)],
    }))
  }

  const addPlannedSubject = (planId: string) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({
      ...current,
      futurePlans: current.futurePlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              subjects: [
                ...plan.subjects,
                {
                  subjectId: uid(),
                  code: '',
                  name: 'Planned Subject',
                  units: 3,
                  grade: '',
                  yearLevel: plan.yearLevel,
                  semester: plan.semester,
                  isPlanned: true,
                },
              ],
            }
          : plan
      ),
    }))
  }

  const updatePlannedSubject = (planId: string, subjectId: string, patch: Partial<SimulationSubjectOverride>) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({
      ...current,
      futurePlans: current.futurePlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              subjects: plan.subjects.map((subject) => (subject.subjectId === subjectId ? { ...subject, ...patch } : subject)),
            }
          : plan
      ),
    }))
  }

  const removePlannedSubject = (planId: string, subjectId: string) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({
      ...current,
      futurePlans: current.futurePlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              subjects: plan.subjects.filter((subject) => subject.subjectId !== subjectId),
            }
          : plan
      ),
    }))
  }

  const updateTargetPlan = (targetQpi: number, remainingUnits: number) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({ ...current, targetPlan: { targetQpi, remainingUnits }, metadata: { ...current.metadata, lastCalculatedAt: new Date().toISOString() } }))
  }

  const updateRuleField = (nextRules: SimulatorRules) => {
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({ ...current, settings: nextRules }))
  }

  const createScenario = (name?: string) => {
    const draft = deps.createDraftScenario(deps.baseRecord, deps.rules, name || `Scenario ${deps.scenarios.length + 1}`)
    if (deps.sessionAuthenticated) {
      deps.createMutation.mutate(draft)
    } else {
      deps.setScenarios((current) => [draft, ...current])
      deps.setActiveScenarioId(draft.id)
      deps.setEditRevision((current) => (typeof current === 'number' ? current + 1 : 1))
    }
  }

  const duplicateScenario = (scenario: SimulatorScenarioDto) => {
    if (deps.sessionAuthenticated) {
      deps.createMutation.mutate({ sourceScenarioId: scenario.id, name: `${scenario.name} Copy` })
      return
    }

    const duplicate = {
      ...(JSON.parse(JSON.stringify(scenario)) as SimulatorScenarioDto),
      id: uid(),
      name: `${scenario.name} Copy`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    deps.setScenarios((current) => [duplicate, ...current])
    deps.setActiveScenarioId(duplicate.id)
    deps.setEditRevision((current) => (typeof current === 'number' ? current + 1 : 1))
  }

  const deleteScenario = (scenarioId: string) => {
    if (deps.sessionAuthenticated) {
      deps.deleteMutation.mutate(scenarioId)
      return
    }

    deps.setScenarios((current) => {
      const nextScenarios = current.filter((scenario) => scenario.id !== scenarioId)
      deps.setActiveScenarioId((currentId) => {
        if (currentId !== scenarioId) return currentId
        return nextScenarios[0]?.id || ''
      })
      return nextScenarios
    })
  }

  const saveScenario = (activeScenario: SimulatorScenarioDto | null) => {
    if (!activeScenario) return
    if (deps.sessionAuthenticated) {
      deps.saveMutation.mutate(activeScenario)
    } else {
      deps.setEditRevision((current) => (typeof current === 'number' ? current + 1 : 1))
    }
  }

  const saveCurrentScenario = (activeScenario: SimulatorScenarioDto | null) => {
    saveScenario(activeScenario)
  }

  return {
    updateScenarioById,
    ensureScenario,
    upsertProjectedOverride,
    updateSubjectProjection,
    addFutureSemester,
    addPlannedSubject,
    updatePlannedSubject,
    removePlannedSubject,
    updateTargetPlan,
    updateRuleField,
    createScenario,
    duplicateScenario,
    deleteScenario,
    saveScenario,
    saveCurrentScenario,
  }
}
