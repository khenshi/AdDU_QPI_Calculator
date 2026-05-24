"use client"

import { useEffect } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { AcademicRecord, SimulatorBootstrap, SimulatorRules, SimulatorScenarioDto } from '@/lib/simulator/types'
import { calculateMetrics } from '@/lib/simulator/engine'

const LOCAL_SCENARIOS_KEY = 'qpi-simulator-local-scenarios'

const normalizeScenario = (scenario: SimulatorScenarioDto, rules: SimulatorRules = DEFAULT_SIMULATOR_RULES): SimulatorScenarioDto => ({
  ...scenario,
  settings: scenario.settings || rules,
  metadata: scenario.metadata || {},
  projectedGrades: scenario.projectedGrades || [],
  futurePlans: scenario.futurePlans || [],
  targetPlan: scenario.targetPlan ?? null,
})

const createScenarioPayload = (scenario: SimulatorScenarioDto) => ({
  name: scenario.name,
  description: scenario.description,
  status: scenario.status,
  baseProgressId: scenario.baseProgressId,
  settings: scenario.settings,
  metadata: scenario.metadata,
  projectedGrades: scenario.projectedGrades,
  futurePlans: scenario.futurePlans,
  targetPlan: scenario.targetPlan,
})

const getBaseRecordFromLocalStorage = (): AcademicRecord | null => {
  if (typeof window === 'undefined') return null

  const raw = localStorage.getItem('addu-qpi-storage')
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as any
    const subjects = parsed?.state?.subjects || []

    if (!subjects.length) return null

    const normalizedSubjects = subjects.map((subject: any) => ({
      id: subject.id,
      code: subject.code || subject.id,
      name: subject.name,
      units: Number(subject.units) || 0,
      grade: (subject.grade as any) || '',
      yearLevel: Number(subject.yearLevel) || 1,
      semester: Number(subject.semester) || 1,
      completed: Boolean(subject.grade),
      attemptGroup: subject.code || subject.id,
    }))

    const metrics = calculateMetrics(normalizedSubjects, DEFAULT_SIMULATOR_RULES)

    return {
      id: parsed?.state?.presetId || 'local-record',
      title: parsed?.state?.programName || 'Academic Record',
      currentQpi: metrics.qpi,
      totalUnits: metrics.totalUnits,
      weightedPoints: metrics.weightedPoints,
      subjects: normalizedSubjects,
    }
  } catch {
    return null
  }
}

type UseSimulatorDataDeps = {
  baseRecord: AcademicRecord | null
  setBaseRecord: Dispatch<SetStateAction<AcademicRecord | null>>
  scenarios: SimulatorScenarioDto[]
  setScenarios: Dispatch<SetStateAction<SimulatorScenarioDto[]>>
  rules: SimulatorRules
  setRules: Dispatch<SetStateAction<SimulatorRules>>
  activeScenarioId: string
  setActiveScenarioId: Dispatch<SetStateAction<string>>
  hydratedLocal: boolean
  setHydratedLocal: Dispatch<SetStateAction<boolean>>
}

export function useSimulatorData(initialBootstrap: SimulatorBootstrap, sessionAuthenticated: boolean, deps: UseSimulatorDataDeps) {
  const { status: sessionStatus } = useSession()
  const queryClient = useQueryClient()

  const baseQuery = useQuery({
    queryKey: ['qpi-simulator-bootstrap'],
    queryFn: async () => {
      const response = await fetch('/api/qpi-simulator')
      if (!response.ok) {
        throw new Error('Failed to load simulator data')
      }
      return (await response.json()) as { baseRecord: AcademicRecord | null; scenarios: SimulatorScenarioDto[]; rules: SimulatorRules }
    },
    initialData: initialBootstrap,
    enabled: sessionAuthenticated && sessionStatus === 'authenticated',
  })

  const saveMutation = useMutation({
    mutationFn: async (scenario: SimulatorScenarioDto) => {
      const response = await fetch(`/api/qpi-simulator/${scenario.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createScenarioPayload(scenario)),
      })

      if (!response.ok) {
        throw new Error('Failed to save scenario')
      }

      return (await response.json()).scenario as SimulatorScenarioDto
    },
    onSuccess: (savedScenario) => {
      deps.setScenarios((current) => current.map((scenario) => (scenario.id === savedScenario.id ? normalizeScenario(savedScenario, deps.rules) : scenario)))
      queryClient.setQueryData<{ baseRecord: AcademicRecord | null; scenarios: SimulatorScenarioDto[]; rules: SimulatorRules }>(['qpi-simulator-bootstrap'], (current) =>
        current
          ? {
              ...current,
              scenarios: current.scenarios.map((scenario) => (scenario.id === savedScenario.id ? normalizeScenario(savedScenario, deps.rules) : scenario)),
            }
          : current
      )
    },
  })

  const createMutation = useMutation({
    mutationFn: async (scenario: SimulatorScenarioDto | { sourceScenarioId: string; name?: string }) => {
      const response = await fetch('/api/qpi-simulator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scenario),
      })

      if (!response.ok) {
        throw new Error('Failed to create scenario')
      }

      return (await response.json()).scenario as SimulatorScenarioDto
    },
    onSuccess: (createdScenario) => {
      const normalized = normalizeScenario(createdScenario, deps.rules)
      deps.setScenarios((current) => [normalized, ...current])
      deps.setActiveScenarioId(normalized.id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (scenarioId: string) => {
      const response = await fetch(`/api/qpi-simulator/${scenarioId}`, { method: 'DELETE' })
      if (!response.ok) {
        throw new Error('Failed to delete scenario')
      }
      return scenarioId
    },
    onSuccess: (scenarioId) => {
      deps.setScenarios((current) => {
        const nextScenarios = current.filter((scenario) => scenario.id !== scenarioId)
        deps.setActiveScenarioId((currentId) => {
          if (currentId !== scenarioId) return currentId
          return nextScenarios[0]?.id || ''
        })
        return nextScenarios
      })
    },
  })

  useEffect(() => {
    if (!sessionAuthenticated) {
      const localBase = getBaseRecordFromLocalStorage()
      if (localBase) {
        deps.setBaseRecord(localBase)
      }

      try {
        const stored = localStorage.getItem(LOCAL_SCENARIOS_KEY)
        if (stored) {
          const parsed = JSON.parse(stored) as { scenarios?: SimulatorScenarioDto[]; activeScenarioId?: string; rules?: SimulatorRules }
          if (parsed.scenarios?.length) {
            deps.setScenarios(parsed.scenarios.map((scenario) => normalizeScenario(scenario, parsed.rules || DEFAULT_SIMULATOR_RULES)))
            deps.setActiveScenarioId(parsed.activeScenarioId || parsed.scenarios[0].id)
          }
          if (parsed.rules) deps.setRules(parsed.rules)
        }
      } catch {
        // Keep default local state if persistence parsing fails.
      }

      deps.setHydratedLocal(true)
    }
  }, [sessionAuthenticated])

  useEffect(() => {
    if (sessionAuthenticated && baseQuery.data) {
      deps.setBaseRecord(baseQuery.data.baseRecord)
      deps.setScenarios(baseQuery.data.scenarios.map((scenario) => normalizeScenario(scenario, baseQuery.data.rules)))
      deps.setRules(baseQuery.data.rules)
      deps.setActiveScenarioId((current) => current || baseQuery.data.scenarios[0]?.id || '')
      deps.setHydratedLocal(true)
    }
  }, [baseQuery.data, sessionAuthenticated])

  useEffect(() => {
    if (sessionAuthenticated || !deps.hydratedLocal) return

    localStorage.setItem(
      LOCAL_SCENARIOS_KEY,
      JSON.stringify({
        scenarios: deps.scenarios,
        activeScenarioId: deps.activeScenarioId,
        rules: deps.rules,
      })
    )
  }, [deps.scenarios, deps.activeScenarioId, deps.rules, deps.hydratedLocal, sessionAuthenticated])

  return { saveMutation, createMutation, deleteMutation, baseQuery }
}
