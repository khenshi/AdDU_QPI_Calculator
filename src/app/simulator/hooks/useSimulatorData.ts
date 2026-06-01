'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { useMutation } from '@tanstack/react-query'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { AcademicRecord, SimulatorRules, SimulatorScenarioDto } from '@/lib/simulator/types'
import { calculateMetrics } from '@/lib/simulator/engine'
import type { Grade } from '@/store/useCurriculumStore'
import { useSimulatorLocalStore } from '@/store/useSimulatorLocalStore'

type PersistedSubject = {
  id: string
  code?: string
  name?: string
  units?: number
  grade?: string
  yearLevel?: number
  semester?: number
}

type PersistedCurriculumStorage = {
  state?: {
    presetId?: string | null
    programName?: string
    subjects?: PersistedSubject[]
  }
}

const VALID_GRADES: readonly Grade[] = ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD', 'WP', 'No Grade', '']

const toGrade = (value?: string): Grade | '' => {
  if (!value) return ''
  return VALID_GRADES.includes(value as Grade) ? (value as Grade) : ''
}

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
    const parsed = JSON.parse(raw) as PersistedCurriculumStorage
    const subjects = parsed.state?.subjects || []

    if (!subjects.length) return null

    const normalizedSubjects: AcademicRecord['subjects'] = subjects.map((subject) => {
      const grade = toGrade(subject.grade)

      return {
        id: subject.id,
        code: subject.code || subject.id,
        name: subject.name || 'Subject',
        units: Number(subject.units) || 0,
        grade,
        yearLevel: Number(subject.yearLevel) || 1,
        semester: Number(subject.semester) || 1,
        completed: Boolean(grade),
        attemptGroup: subject.code || subject.id,
      }
    })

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
  setLoadedScenarioIds: Dispatch<SetStateAction<string[]>>
  setIsLocalAutosaving: Dispatch<SetStateAction<boolean>>
}

export function useSimulatorData(sessionAuthenticated: boolean, deps: UseSimulatorDataDeps) {
  const localAutosaveTimeoutRef = useRef<number | null>(null)
  const lastLocalSavedSnapshotRef = useRef('')
  const scenarioLoadPromisesRef = useRef(new Map<string, Promise<SimulatorScenarioDto | null>>())
  const {
    setBaseRecord,
    scenarios,
    setScenarios,
    rules,
    setRules,
    activeScenarioId,
    setActiveScenarioId,
    hydratedLocal,
    setHydratedLocal,
    setLoadedScenarioIds,
    setIsLocalAutosaving,
  } = deps
  const localStoreHasHydrated = useSimulatorLocalStore((state) => state.hasHydrated)
  const localStoreScenarios = useSimulatorLocalStore((state) => state.scenarios)
  const localStoreActiveScenarioId = useSimulatorLocalStore((state) => state.activeScenarioId)
  const localStoreRules = useSimulatorLocalStore((state) => state.rules)
  const setLocalStoreSnapshot = useSimulatorLocalStore((state) => state.setSnapshot)

  const buildLocalSnapshot = useCallback(
    () =>
      JSON.stringify({
        scenarios,
        activeScenarioId,
        rules,
      }),
    [activeScenarioId, rules, scenarios]
  )

  const loadScenarioById = async (scenarioId: string) => {
    if (!sessionAuthenticated) return null

    const existingLoad = scenarioLoadPromisesRef.current.get(scenarioId)
    if (existingLoad) {
      return existingLoad
    }

    const loadPromise = (async () => {
      const response = await fetch(`/api/qpi-simulator/${scenarioId}`)
      if (!response.ok) {
        throw new Error('Failed to load scenario')
      }

      const data = (await response.json()) as { scenario: SimulatorScenarioDto }
      return normalizeScenario(data.scenario, deps.rules)
    })()

    scenarioLoadPromisesRef.current.set(scenarioId, loadPromise)

    try {
      return await loadPromise
    } finally {
      scenarioLoadPromisesRef.current.delete(scenarioId)
    }
  }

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
      const normalized = normalizeScenario(savedScenario, rules)
      setScenarios((current) => current.map((scenario) => (scenario.id === normalized.id ? normalized : scenario)))
      setLoadedScenarioIds((current) => (current.includes(normalized.id) ? current : [normalized.id, ...current]))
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
      const normalized = normalizeScenario(createdScenario, rules)
      setScenarios((current) => [normalized, ...current])
      setActiveScenarioId(normalized.id)
      setLoadedScenarioIds((current) => (current.includes(normalized.id) ? current : [normalized.id, ...current]))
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
      setScenarios((current) => {
        const nextScenarios = current.filter((scenario) => scenario.id !== scenarioId)
        setActiveScenarioId((currentId) => {
          if (currentId !== scenarioId) return currentId
          return nextScenarios[0]?.id || ''
        })
        setLoadedScenarioIds((current) => current.filter((loadedScenarioId) => loadedScenarioId !== scenarioId))
        return nextScenarios
      })
    },
  })

  useEffect(() => {
    if (!sessionAuthenticated) {
      const localBase = getBaseRecordFromLocalStorage()
      if (localBase) {
        setBaseRecord(localBase)
      }

      if (!localStoreHasHydrated) {
        return
      }

      if (localStoreScenarios.length) {
        const hydratedScenarios = localStoreScenarios.map((scenario) => normalizeScenario(scenario, localStoreRules || DEFAULT_SIMULATOR_RULES))
        setScenarios(hydratedScenarios)
        setLoadedScenarioIds(hydratedScenarios.map((scenario) => scenario.id))
        setActiveScenarioId((current) => {
          const preferredScenarioIds = [current, localStoreActiveScenarioId]

          for (const preferredScenarioId of preferredScenarioIds) {
            if (preferredScenarioId && localStoreScenarios.some((scenario) => scenario.id === preferredScenarioId)) {
              return preferredScenarioId
            }
          }

          return localStoreScenarios[0]?.id || ''
        })
      }

      setRules(localStoreRules || DEFAULT_SIMULATOR_RULES)
      lastLocalSavedSnapshotRef.current = JSON.stringify({
        scenarios: localStoreScenarios,
        activeScenarioId: localStoreActiveScenarioId,
        rules: localStoreRules || DEFAULT_SIMULATOR_RULES,
      })
      setHydratedLocal(true)
    }
  }, [
    localStoreActiveScenarioId,
    localStoreHasHydrated,
    localStoreRules,
    localStoreScenarios,
    setActiveScenarioId,
    setBaseRecord,
    setHydratedLocal,
    setRules,
    setScenarios,
    setLoadedScenarioIds,
    sessionAuthenticated,
  ])

  useEffect(() => {
    if (sessionAuthenticated || !hydratedLocal) {
      setIsLocalAutosaving(false)
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
        localAutosaveTimeoutRef.current = null
      }
      return
    }

    const currentSnapshot = buildLocalSnapshot()

    if (currentSnapshot === lastLocalSavedSnapshotRef.current) {
      setIsLocalAutosaving(false)
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
        localAutosaveTimeoutRef.current = null
      }
      return
    }

    setIsLocalAutosaving(true)

    if (localAutosaveTimeoutRef.current) {
      window.clearTimeout(localAutosaveTimeoutRef.current)
    }

    localAutosaveTimeoutRef.current = window.setTimeout(() => {
      localAutosaveTimeoutRef.current = null
      const snapshotToSave = buildLocalSnapshot()
      setLocalStoreSnapshot({
        scenarios,
        activeScenarioId,
        rules,
      })
      lastLocalSavedSnapshotRef.current = snapshotToSave
      setIsLocalAutosaving(false)
    }, 2000)

    return () => {
      if (localAutosaveTimeoutRef.current) {
        window.clearTimeout(localAutosaveTimeoutRef.current)
      }
    }
  }, [activeScenarioId, buildLocalSnapshot, hydratedLocal, rules, scenarios, sessionAuthenticated, setIsLocalAutosaving, setLocalStoreSnapshot])

  return { saveMutation, createMutation, deleteMutation, loadScenarioById }
}
