'use client'

/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { Plus, Sparkles } from 'lucide-react'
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
import { SimulatorHeroSection } from '@/components/simulator/SimulatorHeroSection'
import { SimulatorScenarioRail } from '@/components/simulator/SimulatorScenarioRail'
import { SimulatorControlsCard } from '@/components/simulator/SimulatorControlsCard'
import { SimulatorRecordSection, type SimulatorTerm } from '@/components/simulator/SimulatorRecordSection'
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

const groupByTerm = (subjects: AcademicRecord['subjects'], rules: SimulatorRules) => {
  const buckets = new Map<string, AcademicRecord['subjects']>()

  subjects.forEach((subject) => {
    const key = `${subject.yearLevel}-${subject.semester}`
    const items = buckets.get(key) || []
    items.push(subject)
    buckets.set(key, items)
  })

  return [...buckets.entries()]
    .map(([key, items]) => {
      const [yearLevel, semester] = key.split('-').map(Number)
      return {
        key,
        yearLevel,
        semester,
        subjects: items,
        metrics: calculateMetrics(items, rules),
      }
    })
    .sort((left, right) => (left.yearLevel - right.yearLevel) || (left.semester - right.semester))
}

export function SimulatorClient({ initialBootstrap, sessionAuthenticated }: Props) {
  const { status: sessionStatus } = useSession()
  const queryClient = useQueryClient()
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
  const projectedRecord = activeScenario ? buildProjectedRecord(base, activeScenario.projectedGrades, activeScenario.futurePlans, rules) : { current: calculateMetrics(base.subjects, rules), projected: calculateMetrics(base.subjects, rules), subjects: base.subjects }
  const summary = activeScenario ? resolveSimulatorSummary(base, activeScenario.projectedGrades, activeScenario.futurePlans, activeScenario.targetPlan, rules) : null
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

  const timeline = useMemo(() => groupByTerm(projectedRecord.subjects, rules), [projectedRecord.subjects, rules])
  const latestTerm = timeline[timeline.length - 1] || null

  const targetAnalysis = useMemo(() => {
    if (!activeScenario) return null
    const target = activeScenario.targetPlan || { targetQpi: Number(targetInput) || 0, remainingUnits: Number(remainingUnitsInput) || 0 }
    return calculateTargetAnalysis(summary?.projected || projectedRecord.projected, target.targetQpi, target.remainingUnits, rules)
  }, [activeScenario, remainingUnitsInput, projectedRecord.projected, rules, summary?.projected, targetInput])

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

  const addPlannedSemesterButton = activeScenario ? (
    <button
      type="button"
      onClick={addFutureSemester}
      className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3 text-sm font-semibold text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
    >
      <Plus className="h-4 w-4" />
      Add future semester
    </button>
  ) : null

  if (!hydratedLocal && !baseRecord && scenarios.length === 0) {
    return (
      <div className="container mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <div className="animate-pulse space-y-4">
          <div className="h-10 w-64 rounded-full bg-muted" />
          <div className="h-40 rounded-4xl bg-muted/70" />
          <div className="h-80 rounded-4xl bg-muted/70" />
        </div>
      </div>
    )
  }

  if (!activeScenario) {
    return (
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
    )
  }

  return (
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

        <section className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <SimulatorRecordSection
              baseRecord={base}
              activeScenario={activeScenario}
              timeline={timeline as SimulatorTerm[]}
              latestTerm={latestTerm as SimulatorTerm | null}
              onUpdateSubjectProjection={updateSubjectProjection}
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
            {addPlannedSemesterButton}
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
}
