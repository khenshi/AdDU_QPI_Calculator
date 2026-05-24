'use client'

/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSimulatorData } from './useSimulatorData'
import { useScenarioActions } from './useScenarioActions'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { Grade } from '@/store/useCurriculumStore'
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
  calculateImpactAnalysis,
  calculateMetrics,
  calculateTargetAnalysis,
  resolveSimulatorSummary,
} from '@/lib/simulator/engine'
import { useSimulatorTermNavigation } from '@/components/simulator/SimulatorPageTabs'
import { computeScenarioSummaries, computeCompareCards, computeAvailableYears } from '../utils/selectors'

type LocalTrackerSubject = {
  id: string
  code?: string
  name: string
  units: number
  grade: Grade | ''
  yearLevel: number
  semester: number
}

type LocalTrackerSnapshot = {
  state?: {
    subjects?: LocalTrackerSubject[]
    presetId?: string
    programName?: string
  }
}

export type SimulatorMode = 'analytics' | 'subjects'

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

export function useSimulatorState(initialBootstrap: SimulatorBootstrap, sessionAuthenticated: boolean, mode: SimulatorMode = 'analytics') {
  
  const { activeYear, activeSem, setActiveYear } = useSimulatorTermNavigation()
  const [baseRecord, setBaseRecord] = useState<AcademicRecord | null>(initialBootstrap.baseRecord)
  const [scenarios, setScenarios] = useState<SimulatorScenarioDto[]>(initialBootstrap.scenarios.map((scenario) => normalizeScenario(scenario, initialBootstrap.rules)))
  const [rules, setRules] = useState<SimulatorRules>(initialBootstrap.rules || DEFAULT_SIMULATOR_RULES)
  const [activeScenarioId, setActiveScenarioId] = useState<string>(initialBootstrap.scenarios[0]?.id || '')
  const [hydratedLocal, setHydratedLocal] = useState(sessionAuthenticated)
  const [editRevision, setEditRevision] = useState(0)
  const [targetInput, setTargetInput] = useState('3.5')
  const [remainingUnitsInput, setRemainingUnitsInput] = useState('15')
  const lastAutosavedRevisionRef = useRef(0)
  const pendingAutosaveRevisionRef = useRef(0)

  const { saveMutation, createMutation, deleteMutation, baseQuery } = useSimulatorData(initialBootstrap, sessionAuthenticated, {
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
  })

  const activeScenario = scenarios.find((scenario) => scenario.id === activeScenarioId) || scenarios[0] || null

  useEffect(() => {
    if (!sessionAuthenticated || !activeScenario || editRevision === 0) return
    if (editRevision <= lastAutosavedRevisionRef.current) return
    if (editRevision === pendingAutosaveRevisionRef.current) return

    pendingAutosaveRevisionRef.current = editRevision
    const revisionToSave = editRevision

    const timeout = window.setTimeout(() => {
      saveMutation.mutate(activeScenario, {
        onSuccess: () => {
          lastAutosavedRevisionRef.current = Math.max(lastAutosavedRevisionRef.current, revisionToSave)
          pendingAutosaveRevisionRef.current = 0
        },
        onError: () => {
          pendingAutosaveRevisionRef.current = 0
        },
      })
    }, 700)

    return () => window.clearTimeout(timeout)
  }, [activeScenario, editRevision, saveMutation, sessionAuthenticated])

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
  const currentYearQpiData = useMemo(() => calculateMetrics(projectedSubjects.filter((subject) => subject.yearLevel === activeYear), rules), [activeYear, projectedSubjects, rules])
  const cumulativeQpiData = useMemo(() => calculateMetrics(projectedSubjects, rules), [projectedSubjects, rules])
  const currentSemTotalUnits = useMemo(
    () => currentSubjects.reduce((total, subject) => total + subject.units, 0),
    [currentSubjects]
  )
  const currentYearSubjects = useMemo(
    () => projectedSubjects.filter((subject) => subject.yearLevel === activeYear),
    [activeYear, projectedSubjects]
  )
  const currentYearTotalUnits = useMemo(
    () => currentYearSubjects.reduce((total, subject) => total + subject.units, 0),
    [currentYearSubjects]
  )
  const cumulativeTotalUnits = useMemo(
    () => projectedSubjects.reduce((total, subject) => total + subject.units, 0),
    [projectedSubjects]
  )
  const scenarioSummaries = useMemo(() => computeScenarioSummaries(scenarios, base, rules), [scenarios, base, rules])

  useEffect(() => {
    if (!availableYears.includes(activeYear)) {
      setActiveYear(availableYears[0] || 1)
    }
  }, [activeYear, availableYears, setActiveYear])

  const impactAnalysis = useMemo(() => calculateImpactAnalysis(projectedRecord.subjects, rules), [projectedRecord.subjects, rules])

  const compareCards = useMemo(() => computeCompareCards(scenarios, base, rules), [scenarios, base, rules])

  const targetAnalysis = useMemo(() => {
    if (!activeScenario) return null
    const target = activeScenario.targetPlan || { targetQpi: Number(targetInput) || 0, remainingUnits: Number(remainingUnitsInput) || 0 }
    return calculateTargetAnalysis(summary?.projected || projectedRecord.projected, target.targetQpi, target.remainingUnits, rules)
  }, [activeScenario, remainingUnitsInput, projectedRecord.projected, rules, summary?.projected, targetInput])

  const {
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
  } = useScenarioActions({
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
    mode,
    base,
    baseRecord,
    activeScenario,
    activeScenarioId,
    setActiveScenarioId,
    scenarios,
    rules,
    summary,
    projectedRecord,
    projectedSubjects,
    availableYears,
    currentSubjects,
    currentSemQpiData,
    currentYearQpiData,
    cumulativeQpiData,
    currentSemTotalUnits,
    currentYearTotalUnits,
    cumulativeTotalUnits,
    scenarioSummaries,
    impactAnalysis,
    compareCards,
    targetAnalysis,
    targetInput,
    remainingUnitsInput,
    setTargetInput,
    setRemainingUnitsInput,
    sessionAuthenticated,
    createScenario,
    duplicateScenario,
    deleteScenario,
    updateScenarioById,
    updateSubjectProjection,
    addFutureSemester,
    addPlannedSubject,
    updatePlannedSubject,
    removePlannedSubject,
    // wrap updateTargetPlan to also update inputs in local UI state
    updateTargetPlan: (targetQpi: number, remainingUnits: number) => {
      updateTargetPlan(targetQpi, remainingUnits)
      setTargetInput(String(targetQpi))
      setRemainingUnitsInput(String(remainingUnits))
    },
    updateRuleField,
    saveScenario: () => activeScenario && saveMutation.mutate(activeScenario),
    saveCurrentScenario: () => {
      if (sessionAuthenticated) {
        if (activeScenario) saveMutation.mutate(activeScenario)
      } else {
        setEditRevision((current) => current + 1)
      }
    },
    ensureScenario,
    activeYear,
    activeSem,
    setActiveYear,
  }
}
