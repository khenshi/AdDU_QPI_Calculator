"use client"

import { useEffect, useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { AcademicRecord, SimulatorBootstrap, SimulatorRules, SimulatorScenarioDto } from '@/lib/simulator/types'
import { calculateMetrics } from '@/lib/simulator/engine'
import { useSimulatorLocalStore } from '@/store/useSimulatorLocalStore'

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
  setIsLocalAutosaving: Dispatch<SetStateAction<boolean>>
}

export function useSimulatorData(initialBootstrap: SimulatorBootstrap, sessionAuthenticated: boolean, deps: UseSimulatorDataDeps) {
  const { status: sessionStatus } = useSession()
  const queryClient = useQueryClient()
  const localAutosaveTimeoutRef = useRef<number | null>(null)
  const lastLocalSavedSnapshotRef = useRef('')
  const localStoreHasHydrated = useSimulatorLocalStore((state) => state.hasHydrated)
  const localStoreScenarios = useSimulatorLocalStore((state) => state.scenarios)
  const localStoreActiveScenarioId = useSimulatorLocalStore((state) => state.activeScenarioId)
  const localStoreRules = useSimulatorLocalStore((state) => state.rules)
  const setLocalStoreSnapshot = useSimulatorLocalStore((state) => state.setSnapshot)

  const buildLocalSnapshot = () =>
    JSON.stringify({
      scenarios: deps.scenarios,
      activeScenarioId: deps.activeScenarioId,
      rules: deps.rules,
    })

  const syncBootstrapScenarios = (updater: (current: SimulatorScenarioDto[]) => SimulatorScenarioDto[]) => {
    queryClient.setQueryData<{ baseRecord: AcademicRecord | null; scenarios: SimulatorScenarioDto[]; rules: SimulatorRules }>(['qpi-simulator-bootstrap'], (current) =>
      current
        ? {
            ...current,
            scenarios: updater(current.scenarios),
          }
        : current
    )
  }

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
      const normalized = normalizeScenario(savedScenario, deps.rules)
      deps.setScenarios((current) => current.map((scenario) => (scenario.id === normalized.id ? normalized : scenario)))
      syncBootstrapScenarios((current) => current.map((scenario) => (scenario.id === normalized.id ? normalized : scenario)))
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
      syncBootstrapScenarios((current) => [normalized, ...current.filter((scenario) => scenario.id !== normalized.id)])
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
        syncBootstrapScenarios((bootstrapScenarios) => bootstrapScenarios.filter((scenario) => scenario.id !== scenarioId))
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

      if (!localStoreHasHydrated) {
        return
      }

      if (localStoreScenarios.length) {
        deps.setScenarios(localStoreScenarios.map((scenario) => normalizeScenario(scenario, localStoreRules || DEFAULT_SIMULATOR_RULES)))
        deps.setActiveScenarioId((current) => {
          const preferredScenarioIds = [current, localStoreActiveScenarioId]

          for (const preferredScenarioId of preferredScenarioIds) {
            if (preferredScenarioId && localStoreScenarios.some((scenario) => scenario.id === preferredScenarioId)) {
              return preferredScenarioId
            }
          }

          return localStoreScenarios[0]?.id || ''
        })
      }

      deps.setRules(localStoreRules || DEFAULT_SIMULATOR_RULES)
      lastLocalSavedSnapshotRef.current = JSON.stringify({
        scenarios: localStoreScenarios,
        activeScenarioId: localStoreActiveScenarioId,
        rules: localStoreRules || DEFAULT_SIMULATOR_RULES,
      })
      deps.setHydratedLocal(true)
    }
  }, [
    deps.setActiveScenarioId,
    deps.setBaseRecord,
    deps.setHydratedLocal,
    deps.setRules,
    deps.setScenarios,
    localStoreActiveScenarioId,
    localStoreHasHydrated,
    localStoreRules,
    localStoreScenarios,
    sessionAuthenticated,
  ])

  useEffect(() => {
    if (sessionAuthenticated && baseQuery.data) {
      deps.setBaseRecord(baseQuery.data.baseRecord)
      deps.setScenarios(baseQuery.data.scenarios.map((scenario) => normalizeScenario(scenario, baseQuery.data.rules)))
      deps.setRules(baseQuery.data.rules)
      deps.setActiveScenarioId((current) => {
        if (current && baseQuery.data.scenarios.some((scenario) => scenario.id === current)) {
          return current
        }

        return baseQuery.data.scenarios[0]?.id || ''
      })
      deps.setHydratedLocal(true)
    }
  }, [baseQuery.data, sessionAuthenticated])

  useEffect(() => {
    if (sessionAuthenticated || !deps.hydratedLocal) {
      deps.setIsLocalAutosaving(false)
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
        localAutosaveTimeoutRef.current = null
      }
      return
    }

    const currentSnapshot = buildLocalSnapshot()

    if (currentSnapshot === lastLocalSavedSnapshotRef.current) {
      deps.setIsLocalAutosaving(false)
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
        localAutosaveTimeoutRef.current = null
      }
      return
    }

    deps.setIsLocalAutosaving(true)

    if (localAutosaveTimeoutRef.current) {
      window.clearTimeout(localAutosaveTimeoutRef.current)
    }

    localAutosaveTimeoutRef.current = window.setTimeout(() => {
      localAutosaveTimeoutRef.current = null
      const snapshotToSave = buildLocalSnapshot()
      setLocalStoreSnapshot({
        scenarios: deps.scenarios,
        activeScenarioId: deps.activeScenarioId,
        rules: deps.rules,
      })
      lastLocalSavedSnapshotRef.current = snapshotToSave
      deps.setIsLocalAutosaving(false)
    }, 2000)

    return () => {
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
      }
    }
  }, [deps.scenarios, deps.activeScenarioId, deps.rules, deps.hydratedLocal, sessionAuthenticated, setLocalStoreSnapshot])

  return { saveMutation, createMutation, deleteMutation }
}
