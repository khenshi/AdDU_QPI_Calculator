'use client'

/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Calendar, Sparkles } from 'lucide-react'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { gradeLabel } from '@/lib/simulator/ui'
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
import { SimulatorHeroSection } from '@/components/simulator/SimulatorHeroSection'
import { SimulatorScenarioRail } from '@/components/simulator/SimulatorScenarioRail'
import { SimulatorControlsCard } from '@/components/simulator/SimulatorControlsCard'
import { SimulatorPlanningSection } from '@/components/simulator/SimulatorPlanningSection'
import { SimulatorInsightsSection } from '@/components/simulator/SimulatorInsightsSection'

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

type Props = {
  initialBootstrap: SimulatorBootstrap
  sessionAuthenticated: boolean
  mode?: 'analytics' | 'subjects'
}

const EMPTY_RECORD: AcademicRecord = {
  id: 'local-record',
  title: 'Academic Record',
  currentQpi: 0,
  totalUnits: 0,
  weightedPoints: 0,
  subjects: [],
}

const LOCAL_SCENARIOS_KEY = 'qpi-simulator-local-scenarios'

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

const getBaseRecordFromLocalStorage = (): AcademicRecord | null => {
  if (typeof window === 'undefined') return null

  const raw = localStorage.getItem('addu-qpi-storage')
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as LocalTrackerSnapshot
    const subjects = parsed?.state?.subjects || []

    if (!subjects.length) return null

    const normalizedSubjects = subjects.map((subject) => ({
      id: subject.id,
      code: subject.code || subject.id,
      name: subject.name,
      units: Number(subject.units) || 0,
      grade: (subject.grade as Grade | '') || '',
      yearLevel: Number(subject.yearLevel) || 1,
      semester: Number(subject.semester) || 1,
      completed: Boolean(subject.grade),
      attemptGroup: subject.code || subject.id,
    })) as AcademicRecord['subjects']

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

export function SimulatorClient({ initialBootstrap, sessionAuthenticated, mode = 'analytics' }: Props) {
  const { status: sessionStatus } = useSession()
  const queryClient = useQueryClient()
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
      setScenarios((current) => current.map((scenario) => (scenario.id === savedScenario.id ? normalizeScenario(savedScenario, rules) : scenario)))
      queryClient.setQueryData<{ baseRecord: AcademicRecord | null; scenarios: SimulatorScenarioDto[]; rules: SimulatorRules }>(['qpi-simulator-bootstrap'], (current) =>
        current
          ? {
              ...current,
              scenarios: current.scenarios.map((scenario) => (scenario.id === savedScenario.id ? normalizeScenario(savedScenario, rules) : scenario)),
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
      const normalized = normalizeScenario(createdScenario, rules)
      setScenarios((current) => [normalized, ...current])
      setActiveScenarioId(normalized.id)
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

      try {
        const stored = localStorage.getItem(LOCAL_SCENARIOS_KEY)
        if (stored) {
          const parsed = JSON.parse(stored) as { scenarios?: SimulatorScenarioDto[]; activeScenarioId?: string; rules?: SimulatorRules }
          if (parsed.scenarios?.length) {
            setScenarios(parsed.scenarios.map((scenario) => normalizeScenario(scenario, parsed.rules || DEFAULT_SIMULATOR_RULES)))
            setActiveScenarioId(parsed.activeScenarioId || parsed.scenarios[0].id)
          }
          if (parsed.rules) setRules(parsed.rules)
        }
      } catch {
        // Keep default local state if persistence parsing fails.
      }

      setHydratedLocal(true)
    }
  }, [sessionAuthenticated])

  useEffect(() => {
    if (sessionAuthenticated && baseQuery.data) {
      setBaseRecord(baseQuery.data.baseRecord)
      setScenarios(baseQuery.data.scenarios.map((scenario) => normalizeScenario(scenario, baseQuery.data.rules)))
      setRules(baseQuery.data.rules)
      setActiveScenarioId((current) => current || baseQuery.data.scenarios[0]?.id || '')
      setHydratedLocal(true)
    }
  }, [baseQuery.data, sessionAuthenticated])

  useEffect(() => {
    if (sessionAuthenticated || !hydratedLocal) return

    localStorage.setItem(
      LOCAL_SCENARIOS_KEY,
      JSON.stringify({
        scenarios,
        activeScenarioId,
        rules,
      })
    )
  }, [scenarios, activeScenarioId, rules, hydratedLocal, sessionAuthenticated])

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
  const availableYears = useMemo(() => {
    const years = Array.from(new Set(projectedSubjects.map((subject) => subject.yearLevel))).sort((left, right) => left - right)
    return years.length ? years : [1]
  }, [projectedSubjects])
  const currentSubjects = useMemo(
    () => projectedSubjects.filter((subject) => subject.yearLevel === activeYear && subject.semester === activeSem),
    [activeYear, activeSem, projectedSubjects]
  )
  const currentSemQpiData = useMemo(() => calculateMetrics(currentSubjects, rules), [currentSubjects, rules])
  const currentYearQpiData = useMemo(() => calculateMetrics(projectedSubjects.filter((subject) => subject.yearLevel === activeYear), rules), [activeYear, projectedSubjects, rules])
  const cumulativeQpiData = useMemo(() => calculateMetrics(projectedSubjects, rules), [projectedSubjects, rules])
  const scenarioSummaries = useMemo(
    () =>
      Object.fromEntries(
        scenarios.map((scenario) => [
          scenario.id,
          (() => {
            const scenarioSummary = resolveSimulatorSummary(base, scenario.projectedGrades, scenario.futurePlans, scenario.targetPlan, rules)
            return {
              projectedQpi: scenarioSummary.projected.qpi,
              projectedUnits: scenarioSummary.projected.totalUnits,
              honors: scenarioSummary.honors,
            }
          })(),
        ])
      ) as Record<string, { projectedQpi: number; projectedUnits: number; honors: string[] }>,
    [base, rules, scenarios]
  )

  useEffect(() => {
    if (!availableYears.includes(activeYear)) {
      setActiveYear(availableYears[0] || 1)
    }
  }, [activeYear, availableYears, setActiveYear])

  const impactAnalysis = useMemo(() => calculateImpactAnalysis(projectedRecord.subjects, rules), [projectedRecord.subjects, rules])

  const compareCards = useMemo(() => {
    return scenarios.map((scenario) => {
      const scenarioSummary = resolveSimulatorSummary(base, scenario.projectedGrades, scenario.futurePlans, scenario.targetPlan, rules)
      return {
        id: scenario.id,
        name: scenario.name,
        qpi: scenarioSummary.projected.qpi,
        units: scenarioSummary.projected.totalUnits,
        standing: scenarioSummary.projected.standing,
        honors: scenarioSummary.honors,
      }
    })
  }, [base, rules, scenarios])

  const targetAnalysis = useMemo(() => {
    if (!activeScenario) return null
    const target = activeScenario.targetPlan || { targetQpi: Number(targetInput) || 0, remainingUnits: Number(remainingUnitsInput) || 0 }
    return calculateTargetAnalysis(summary?.projected || projectedRecord.projected, target.targetQpi, target.remainingUnits, rules)
  }, [activeScenario, remainingUnitsInput, projectedRecord.projected, rules, summary?.projected, targetInput])

  const updateScenarioById = (scenarioId: string, transform: (scenario: SimulatorScenarioDto) => SimulatorScenarioDto) => {
    setScenarios((current) => current.map((scenario) => (scenario.id === scenarioId ? transform(scenario) : scenario)))
    setEditRevision((current) => current + 1)
  }

  const ensureScenario = () => {
    if (activeScenario) return activeScenario
    const draft = createDraftScenario(baseRecord, rules)
    setScenarios([draft])
    setActiveScenarioId(draft.id)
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
    const baseSubject = base.subjects.find((subject) => subject.id === subjectId)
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
    updateScenarioById(scenario.id, (current) => ({ ...current, futurePlans: [...current.futurePlans, createPlannedSemester(base, current.futurePlans.length)] }))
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
    setTargetInput(String(targetQpi))
    setRemainingUnitsInput(String(remainingUnits))
  }

  const updateRuleField = (nextRules: SimulatorRules) => {
    setRules(nextRules)
    const scenario = ensureScenario()
    updateScenarioById(scenario.id, (current) => ({ ...current, settings: nextRules }))
  }

  const createScenario = () => {
    const draft = createDraftScenario(baseRecord, rules, `Scenario ${scenarios.length + 1}`)
    if (sessionAuthenticated) {
      createMutation.mutate(draft)
    } else {
      setScenarios((current) => [draft, ...current])
      setActiveScenarioId(draft.id)
      setEditRevision((current) => current + 1)
    }
  }

  const duplicateScenario = (scenario: SimulatorScenarioDto) => {
    if (sessionAuthenticated) {
      createMutation.mutate({ sourceScenarioId: scenario.id, name: `${scenario.name} Copy` })
      return
    }

    const duplicate = {
      ...(JSON.parse(JSON.stringify(scenario)) as SimulatorScenarioDto),
      id: uid(),
      name: `${scenario.name} Copy`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setScenarios((current) => [duplicate, ...current])
    setActiveScenarioId(duplicate.id)
    setEditRevision((current) => current + 1)
  }

  const deleteScenario = (scenarioId: string) => {
    if (sessionAuthenticated) {
      deleteMutation.mutate(scenarioId)
      return
    }

    setScenarios((current) => current.filter((scenario) => scenario.id !== scenarioId))
    setActiveScenarioId((current) => {
      if (current !== scenarioId) return current
      return scenarios.find((scenario) => scenario.id !== scenarioId)?.id || ''
    })
  }

  if (!hydratedLocal && !baseRecord && scenarios.length === 0) {
    return (
      <>
        <div className="container mx-auto max-w-7xl px-4 py-8 sm:py-12">
          <div className="animate-pulse space-y-4">
            <div className="h-10 w-64 rounded-full bg-muted" />
            <div className="h-40 rounded-4xl bg-muted/70" />
            <div className="h-80 rounded-4xl bg-muted/70" />
          </div>
        </div>
      </>
    )
  }

  if (!activeScenario) {
    return (
      <>
        <main className="container mx-auto max-w-7xl px-4 py-8 sm:py-12 pb-28">
          <div className="rounded-4xl border border-border bg-background/90 p-6 sm:p-8 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.28em] text-muted-foreground">QPI Simulator</p>
                <h1 className="mt-2 text-3xl font-black tracking-tight text-foreground sm:text-5xl">Build scenarios on top of your real academic record.</h1>
                <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
                  Start from your saved Grade Tracker data, then layer projected grades, future semesters, recovery plans, and target QPI goals without re-entering past semesters.
                </p>
              </div>
              <button
                type="button"
                onClick={createScenario}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90"
              >
                <Sparkles className="h-4 w-4" />
                Create your first scenario
              </button>
            </div>
          </div>
        </main>
      </>
    )
  }

  const analyticsPage = (
    <main className="relative flex-1 bg-background pb-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />

      <div className="container relative mx-auto max-w-7xl px-4 py-6 sm:py-10 space-y-6">
        <SimulatorHeroSection
          currentQpi={summary?.current.qpi ?? base.currentQpi}
          projectedQpi={summary?.projected.qpi ?? base.currentQpi}
          weightedPoints={summary?.projected.weightedPoints ?? base.weightedPoints}
          standing={summary?.projected.standing ?? 'Good Standing'}
        />

        <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <SimulatorScenarioRail
              scenarios={scenarios}
              activeScenarioId={activeScenarioId}
              onSelectScenario={setActiveScenarioId}
              onCreateScenario={createScenario}
              scenarioSummaries={scenarioSummaries}
            />

            <SimulatorControlsCard
              activeScenario={activeScenario}
              sessionAuthenticated={sessionAuthenticated}
              onRenameScenario={(name) => updateScenarioById(activeScenario.id, (current) => ({ ...current, name }))}
              onSaveScenario={() => {
                if (sessionAuthenticated) {
                  saveMutation.mutate(activeScenario)
                } else {
                  setEditRevision((current) => current + 1)
                }
              }}
              onDuplicateScenario={duplicateScenario}
              onDeleteScenario={deleteScenario}
            />

            <SimulatorPlanningSection
              futurePlans={activeScenario?.futurePlans || []}
              onAddFutureSemester={addFutureSemester}
              onAddPlannedSubject={addPlannedSubject}
              onUpdatePlannedSubject={updatePlannedSubject}
              onRemovePlannedSubject={removePlannedSubject}
            />
          </div>

          <SimulatorInsightsSection
            targetInput={targetInput}
            remainingUnitsInput={remainingUnitsInput}
            onTargetInputChange={setTargetInput}
            onRemainingUnitsInputChange={setRemainingUnitsInput}
            onApplyTargetPlan={() => updateTargetPlan(Number(targetInput) || 0, Number(remainingUnitsInput) || 0)}
            targetAnalysis={targetAnalysis}
            honors={summary?.honors || []}
            rules={rules}
            onUpdateRules={updateRuleField}
            recoveryBestCase={(targetAnalysis?.bestCaseQpi ?? summary?.projected.qpi ?? base.currentQpi).toFixed(2)}
            recoveryWorstCase={(targetAnalysis?.worstCaseQpi ?? summary?.projected.qpi ?? base.currentQpi).toFixed(2)}
            standing={summary?.projected.standing ?? 'Good Standing'}
            impactAnalysis={impactAnalysis}
            compareCards={compareCards}
          />
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="hidden sm:block">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Projected cumulative QPI</p>
            <p className="text-2xl font-black text-foreground">{summary?.projected.qpi.toFixed(2) ?? base.currentQpi.toFixed(2)}</p>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => activeScenario && saveMutation.mutate(activeScenario)}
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

  const subjectsPage = (
    <main className="relative flex-1 bg-background pb-28">
        <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />

        <div className="container relative mx-auto max-w-7xl px-4 py-6 sm:py-8 space-y-6">
          <section className="rounded-[2rem] border border-border bg-background/90 p-4 sm:p-6 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.35)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">List of subjects</p>
                <h2 className="mt-1 text-xl font-black tracking-tight text-foreground sm:text-3xl">Year {activeYear} · Semester {activeSem}</h2>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                  Update projected grades for the selected term.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3 text-right">
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-muted-foreground">Projected QPI</p>
                <p className="text-2xl font-black text-foreground">{summary?.projected.qpi.toFixed(2) ?? base.currentQpi.toFixed(2)}</p>
              </div>
            </div>
          </section>

          <div className="space-y-4">
            {currentSubjects.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">
                No subjects found for Year {activeYear} Semester {activeSem}.
              </div>
            ) : (
              currentSubjects.map((subject) => {
                const override = activeScenario?.projectedGrades.find((item) => item.subjectId === subject.id)
                const projectedGrade = override?.grade ?? subject.grade ?? ''
                const currentGradeLabel = gradeLabel(subject.grade)
                const projectedGradeLabel = gradeLabel(projectedGrade)

                return (
                  <div
                    key={subject.id}
                    className="bg-background p-6 max-[390px]:p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center gap-4 max-[390px]:gap-3 hover:border-primary/30 transition-colors group relative"
                  >
                    <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
                      <span className="w-24 max-[390px]:w-20 truncate bg-transparent text-[10px] max-[390px]:text-[9px] font-bold text-primary">
                        {subject.code || subject.id}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 max-[390px]:mb-0.5">
                        <h3 className="font-bold text-foreground bg-transparent border-none p-0 w-full hover:bg-muted/50 rounded-lg px-2 -ml-2 truncate">
                          {subject.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-sm max-[390px]:text-xs text-muted-foreground">
                        <div className="flex items-center gap-1 cursor-default px-2 -ml-2">
                          <Calendar className="h-3 w-3" />
                          <span>{subject.units.toFixed(1)} Units</span>
                        </div>
                        <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                          Current grade: {currentGradeLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:w-64 w-full">
                      <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                        <span>Projected grade</span>
                        <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                          {projectedGradeLabel}
                        </span>
                      </div>
                      <select
                        value={projectedGrade}
                        onChange={(event) => updateSubjectProjection(subject.id, { grade: event.target.value as Grade })}
                        className={`p-2 max-[390px]:p-1.5 rounded-xl border-2 ${projectedGrade ? 'bg-background border-primary text-primary font-bold shadow-sm shadow-primary/10' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted/80'} focus:ring-0 focus:border-primary outline-none transition-all w-full text-sm max-[390px]:text-xs`}
                      >
                        <option value="">Grade...</option>
                        <option value="A">A (4.0)</option>
                        <option value="B+">B+ (3.5)</option>
                        <option value="B">B (3.0)</option>
                        <option value="C+">C+ (2.5)</option>
                        <option value="C">C (2.0)</option>
                        <option value="D">D (1.0)</option>
                        <option value="F">F (0.0)</option>
                        <option value="FD">FD (0.0)</option>
                        <option value="WP">WP</option>
                        <option value="No Grade">No Grade</option>
                      </select>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md">
          <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <div className="grid grid-cols-3 w-full sm:flex sm:w-auto gap-2 sm:gap-8 items-center pb-1 sm:pb-0">
              <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Semester</p>
                <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                  <p className="text-lg sm:text-3xl font-black text-foreground">{currentSemQpiData.qpi.toFixed(2)}</p>
                </div>
              </div>

              <div className="flex flex-col items-center sm:items-start text-center sm:text-left border-x border-border sm:border-none px-2">
                <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Yearly</p>
                <p className="text-lg sm:text-3xl font-black text-foreground mt-0.5">{currentYearQpiData.qpi.toFixed(2)}</p>
              </div>

              <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Cumulative</p>
                <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                  <p className="text-lg sm:text-3xl font-black text-foreground">{cumulativeQpiData.qpi.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => (activeScenario ? saveMutation.mutate(activeScenario) : createScenario())}
              className="w-full sm:w-80 bg-primary hover:bg-primary/90 text-white h-10 sm:h-14 rounded-xl sm:rounded-2xl font-bold shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-80 disabled:cursor-not-allowed overflow-hidden group"
            >
              <div className="flex items-center justify-center gap-2 sm:gap-3 text-xs sm:text-base">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 group-hover:scale-110 transition-transform" />
                <span className="tracking-wide">Save scenario</span>
              </div>
            </button>
          </div>
        </div>
    </main>
  )

  return (
    <>
      {mode === 'subjects' ? subjectsPage : analyticsPage}
    </>
  )
}
