'use client'

/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSimulatorData } from './useSimulatorData'
import { useScenarioActions } from './useScenarioActions'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type {
  AcademicRecord,
  FutureSemesterPlan,
  SimulatorBootstrap,
  SimulatorRules,
  SimulatorScenarioDto,
  SimulationSubjectOverride,
} from '@/lib/simulator/types'
import {
  buildProjectedRecord,
  calculateMetrics,
  resolveSimulatorSummary,
} from '@/lib/simulator/engine'
import { useSimulatorTermNavigation } from '@/components/simulator/SimulatorHeader'
import { computeAvailableYears } from '../utils/selectors'

export type SimulatorState = ReturnType<typeof useSimulatorState>

const EMPTY_RECORD: AcademicRecord = {
  id: 'local-record',
  title: 'Academic Record',
  currentQpi: 0,
  totalUnits: 0,
  weightedPoints: 0,
  subjects: [],
}

// persistence key moved to useSimulatorData

const uid = () => crypto.randomUUID()

const normalizeScenario = (scenario: SimulatorScenarioDto, rules: SimulatorRules = DEFAULT_SIMULATOR_RULES): SimulatorScenarioDto => ({
  ...scenario,
  settings: scenario.settings || rules,
  metadata: scenario.metadata || {},
  projectedGrades: scenario.projectedGrades || [],
  futurePlans: scenario.futurePlans || [],
  targetPlan: scenario.targetPlan ?? null,
})

const createDraftScenario = (baseRecord: AcademicRecord | null, rules: SimulatorRules, name = 'Best Case'): SimulatorScenarioDto => ({
  id: uid(),
  userId: 'local',
  baseProgressId: baseRecord?.id ?? null,
  name,
  description: 'Simulation draft',
  status: 'draft',
  settings: rules,
  metadata: {
    color: 'cyan',
    note: 'Local scenario',
    compareOrder: 0,
  },
  projectedGrades: [],
  futurePlans: [],
  targetPlan: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})

const createPlannedSemester = (record: AcademicRecord, semesterIndex: number): FutureSemesterPlan => {
  const maxTerm = [...record.subjects].sort((left, right) => {
    if (left.yearLevel !== right.yearLevel) return right.yearLevel - left.yearLevel
    return right.semester - left.semester
  })[0]

  const nextYear = maxTerm ? (maxTerm.semester === 3 ? maxTerm.yearLevel + 1 : maxTerm.yearLevel) : 1
  const nextSemester = maxTerm ? (maxTerm.semester === 3 ? 1 : maxTerm.semester + 1) : 1

  return {
    id: uid(),
    label: `Planned Term ${semesterIndex + 1}`,
    yearLevel: nextYear,
    semester: nextSemester,
    status: 'planned',
    subjects: [],
  }
}

// network/local persistence helpers moved to useSimulatorData

const resolveScenarioId = (scenarios: SimulatorScenarioDto[], preferredScenarioIds: Array<string | null | undefined>) => {
  for (const preferredScenarioId of preferredScenarioIds) {
    if (preferredScenarioId && scenarios.some((scenario) => scenario.id === preferredScenarioId)) {
      return preferredScenarioId
    }
  }

  return scenarios[0]?.id || ''
}

export function useSimulatorState(initialBootstrap: SimulatorBootstrap, sessionAuthenticated: boolean, initialScenarioId?: string | null) {
  const { activeYear, activeSem, setActiveYear } = useSimulatorTermNavigation()
  const [baseRecord, setBaseRecord] = useState<AcademicRecord | null>(initialBootstrap.baseRecord)
  const [scenarios, setScenarios] = useState<SimulatorScenarioDto[]>(initialBootstrap.scenarios.map((scenario) => normalizeScenario(scenario, initialBootstrap.rules)))
  const [rules, setRules] = useState<SimulatorRules>(initialBootstrap.rules || DEFAULT_SIMULATOR_RULES)
  const initialResolvedScenarioId = resolveScenarioId(initialBootstrap.scenarios, [initialScenarioId])
  const [activeScenarioId, setActiveScenarioId] = useState<string>(initialResolvedScenarioId)
  const [loadedScenarioIds, setLoadedScenarioIds] = useState<string[]>(initialResolvedScenarioId ? [initialResolvedScenarioId] : [])
  const [hydratedLocal, setHydratedLocal] = useState(sessionAuthenticated)
  const [editRevision, setEditRevision] = useState(0)
  const lastAutosavedRevisionRef = useRef(0)
  const pendingAutosaveRevisionRef = useRef(0)
  const autosaveTimeoutRef = useRef<number | null>(null)
  const autosaveQueuedAfterPendingRef = useRef(false)
  const [isLocalAutosaving, setIsLocalAutosaving] = useState(false)
  const [isScenarioLoading, setIsScenarioLoading] = useState(false)

  const { saveMutation, createMutation, deleteMutation, loadScenarioById } = useSimulatorData(sessionAuthenticated, {
    baseRecord,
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
  })

  const selectScenario = async (scenarioId: string) => {
    if (!scenarioId || scenarioId === activeScenarioId || isScenarioLoading) return

    if (!sessionAuthenticated || loadedScenarioIds.includes(scenarioId)) {
      setActiveScenarioId(scenarioId)
      return
    }

    setIsScenarioLoading(true)

    try {
      const loadedScenario = await loadScenarioById(scenarioId)

      if (!loadedScenario) return

      setScenarios((current) => current.map((scenario) => (scenario.id === scenarioId ? loadedScenario : scenario)))
      setLoadedScenarioIds((current) => (current.includes(scenarioId) ? current : [scenarioId, ...current]))
      setActiveScenarioId(scenarioId)
    } catch (error) {
      console.error('Failed to load simulator scenario', error)
    } finally {
      setIsScenarioLoading(false)
    }
  }

  const flushAutosave = () => {
    if (!sessionAuthenticated || saveMutation.isPending) {
      autosaveQueuedAfterPendingRef.current = true
      return
    }

    const scenarioToSave = scenarios.find((scenario) => scenario.id === activeScenarioId) || scenarios[0] || null
    const revisionToSave = pendingAutosaveRevisionRef.current

    if (!scenarioToSave || revisionToSave <= lastAutosavedRevisionRef.current) return

    saveMutation.mutate(scenarioToSave, {
      onSuccess: () => {
        lastAutosavedRevisionRef.current = Math.max(lastAutosavedRevisionRef.current, revisionToSave)
      },
      onSettled: () => {
        if (autosaveQueuedAfterPendingRef.current) {
          autosaveQueuedAfterPendingRef.current = false
          if (pendingAutosaveRevisionRef.current > lastAutosavedRevisionRef.current) {
            autosaveTimeoutRef.current = window.setTimeout(() => {
              autosaveTimeoutRef.current = null
              flushAutosave()
            }, 150)
          }
        }
      },
    })
  }

  const activeScenario = scenarios.find((scenario) => scenario.id === activeScenarioId) || scenarios[0] || null

  useEffect(() => {
    if (!sessionAuthenticated || !activeScenario || editRevision === 0) return
    if (editRevision <= lastAutosavedRevisionRef.current) return

    pendingAutosaveRevisionRef.current = editRevision

    if (autosaveTimeoutRef.current) {
      window.clearTimeout(autosaveTimeoutRef.current)
    }

    autosaveTimeoutRef.current = window.setTimeout(() => {
      autosaveTimeoutRef.current = null
      flushAutosave()
    }, 2000)

    return () => {
      if (autosaveTimeoutRef.current) {
        window.clearTimeout(autosaveTimeoutRef.current)
      }
    }
  }, [activeScenario, editRevision, saveMutation, scenarios, activeScenarioId, sessionAuthenticated])

  const base = baseRecord || EMPTY_RECORD
  const projectedRecord = activeScenario
    ? buildProjectedRecord(base, activeScenario.projectedGrades, activeScenario.futurePlans, rules)
    : {
        current: calculateMetrics(base.subjects, rules),
        projected: calculateMetrics(base.subjects, rules),
        subjects: base.subjects,
      }
  const summary = activeScenario ? resolveSimulatorSummary(base, activeScenario.projectedGrades, activeScenario.futurePlans, activeScenario.targetPlan, rules) : null
  const projectedSubjects = projectedRecord.subjects
  const availableYears = useMemo(() => computeAvailableYears(projectedSubjects), [projectedSubjects])
  const currentSubjects = useMemo(
    () => projectedSubjects.filter((subject) => subject.yearLevel === activeYear && subject.semester === activeSem),
    [activeYear, activeSem, projectedSubjects]
  )
  const currentSemQpiData = useMemo(() => calculateMetrics(currentSubjects, rules), [currentSubjects, rules])
  const currentYearSubjects = useMemo(
    () =>
      projectedSubjects.filter(
        (subject) => (subject.yearLevel === activeYear && subject.semester !== 3) || (subject.yearLevel === activeYear - 1 && subject.semester === 3)
      ),
    [activeYear, projectedSubjects]
  )
  const currentYearQpiData = useMemo(() => calculateMetrics(currentYearSubjects, rules), [currentYearSubjects, rules])
  const cumulativeQpiData = useMemo(() => calculateMetrics(projectedSubjects, rules), [projectedSubjects, rules])
  useEffect(() => {
    if (!availableYears.includes(activeYear)) {
      setActiveYear(availableYears[0] || 1)
    }
  }, [activeYear, availableYears, setActiveYear])

  const { updateScenarioById, updateSubjectProjection, createScenario, deleteScenario, saveCurrentScenario } = useScenarioActions({
    baseRecord,
    rules,
    scenarios,
    setScenarios,
    activeScenarioId,
    setActiveScenarioId,
    sessionAuthenticated,
    createMutation,
    deleteMutation,
    saveMutation,
    setEditRevision,
    normalizeScenario,
    createDraftScenario,
    uid,
    createPlannedSemester,
  })

  return {
    base,
    baseRecord,
    activeScenario,
    activeScenarioId,
    setActiveScenarioId,
    selectScenario,
    scenarios,
    summary,
    currentSubjects,
    currentSemQpiData,
    currentYearQpiData,
    cumulativeQpiData,
    createScenario,
    deleteScenario,
    updateScenarioById,
    updateSubjectProjection,
    isScenarioLoading,
    isAutosaving: sessionAuthenticated ? saveMutation.isPending : isLocalAutosaving,
    saveCurrentScenario: () => {
      if (sessionAuthenticated) {
        if (activeScenario) saveMutation.mutate(activeScenario)
      } else {
        setEditRevision((current) => current + 1)
      }
    },
    activeYear,
    activeSem,
    setActiveYear,
  }
}
