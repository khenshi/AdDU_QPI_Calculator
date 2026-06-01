import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { calculateMetrics } from './engine'
import { DEFAULT_SIMULATOR_RULES } from './constants'
import type {
  AcademicRecord,
  AcademicSubject,
  SimulatorScenarioDto,
  SimulatorRules,
} from './types'

type ProgressData = {
  programName?: string
  subjects?: Array<{
    id: string
    subjectPresetId?: string | null
    yearLevel?: number | null
    semester?: number | null
    code?: string
    name: string
    units?: number | null
    grade: string
    subjectPreset?: {
      yearLevel: number
      semester: number
      subject: {
        code: string
        name: string
        units: number
      }
    }
  }>
}

const toIsoString = (value: Date | string) => (value instanceof Date ? value.toISOString() : value)

export const buildAcademicRecordFromProgress = (
  progressId: string,
  programName: string,
  data: ProgressData,
  rules: SimulatorRules = DEFAULT_SIMULATOR_RULES,
): AcademicRecord => {
  const subjects: AcademicSubject[] = (data.subjects || []).map((subject) => {
    const baseYearLevel = subject.yearLevel ?? subject.subjectPreset?.yearLevel ?? 1
    const baseSemester = subject.semester ?? subject.subjectPreset?.semester ?? 1
    const baseCode = subject.code ?? subject.subjectPreset?.subject.code ?? subject.id
    const baseName = subject.name ?? subject.subjectPreset?.subject.name ?? 'Subject'
    const baseUnits = subject.units ?? subject.subjectPreset?.subject.units ?? 0

    return {
      id: subject.id,
      code: baseCode,
      name: baseName,
      units: baseUnits,
      grade: (subject.grade || '') as AcademicSubject['grade'],
      yearLevel: baseYearLevel,
      semester: baseSemester,
      completed: Boolean(subject.grade),
      attemptGroup: subject.subjectPresetId || baseCode || subject.id,
    }
  })

  const metrics = calculateMetrics(subjects, rules)

  return {
    id: progressId,
    title: programName || 'Academic Record',
    currentQpi: metrics.qpi,
    totalUnits: metrics.totalUnits,
    weightedPoints: metrics.weightedPoints,
    subjects,
  }
}

type ScenarioWithRelations = Prisma.SimulationScenarioGetPayload<{
  include: {
    projections: true
    plans: true
  }
}>

export const serializeScenario = (scenario: ScenarioWithRelations): SimulatorScenarioDto => ({
  id: scenario.id,
  userId: scenario.userId,
  baseProgressId: scenario.baseProgressId,
  name: scenario.name,
  description: scenario.description,
  status: scenario.status as SimulatorScenarioDto['status'],
  settings: scenario.settings as unknown as SimulatorScenarioDto['settings'],
  metadata: (scenario.metadata || {}) as unknown as SimulatorScenarioDto['metadata'],
  projectedGrades: (scenario.projections?.map((projection) => projection.payload) || []) as unknown as SimulatorScenarioDto['projectedGrades'],
  futurePlans: (scenario.plans?.map((plan) => plan.payload) || []) as unknown as SimulatorScenarioDto['futurePlans'],
  targetPlan: (scenario.targetPlan || null) as unknown as SimulatorScenarioDto['targetPlan'],
  createdAt: toIsoString(scenario.createdAt),
  updatedAt: toIsoString(scenario.updatedAt),
})

type ScenarioPreview = {
  id: string
  userId: string
  baseProgressId: string | null
  name: string
  description: string | null
  status: string
  createdAt: Date | string
  updatedAt: Date | string
}

const serializeScenarioPreview = (scenario: ScenarioPreview): SimulatorScenarioDto => ({
  id: scenario.id,
  userId: scenario.userId,
  baseProgressId: scenario.baseProgressId,
  name: scenario.name,
  description: scenario.description,
  status: scenario.status as SimulatorScenarioDto['status'],
  settings: DEFAULT_SIMULATOR_RULES,
  metadata: {},
  projectedGrades: [],
  futurePlans: [],
  targetPlan: null,
  createdAt: toIsoString(scenario.createdAt),
  updatedAt: toIsoString(scenario.updatedAt),
})

export const getSimulatorScenarioById = async (userId: string, scenarioId: string) => {
  const scenario = await prisma.simulationScenario.findFirst({
    where: { id: scenarioId, userId },
    include: {
      projections: true,
      plans: true,
    },
  })

  return scenario ? serializeScenario(scenario) : null
}

export const getSimulatorBootstrap = async (userId: string, scenarioId?: string | null) => {
  const [progress, scenarioPreviews] = await Promise.all([
    prisma.userProgress.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.simulationScenario.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        userId: true,
        baseProgressId: true,
        name: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ])

  const selectedScenarioId =
    (scenarioId && scenarioPreviews.some((scenario) => scenario.id === scenarioId) ? scenarioId : null) ||
    scenarioPreviews[0]?.id ||
    null

  const progressSubjectsPromise = progress
    ? prisma.userProgressSubject.findMany({
        where: { progressId: progress.id },
        orderBy: { orderIndex: 'asc' },
        include: {
          subjectPreset: {
            include: {
              subject: true,
            },
          },
        },
      })
    : Promise.resolve([])

  const selectedScenarioPromise = selectedScenarioId ? getSimulatorScenarioById(userId, selectedScenarioId) : Promise.resolve(null)

  const [progressSubjects, selectedScenario] = await Promise.all([progressSubjectsPromise, selectedScenarioPromise])

  const baseRecord = progress
    ? buildAcademicRecordFromProgress(
        progress.id,
        (progress.programName || (progress.data as ProgressData | null)?.programName || 'Academic Record') as string,
        progressSubjects.length
          ? {
              programName: progress.programName || undefined,
              subjects: progressSubjects.map((subject) => ({
                id: subject.id,
                subjectPresetId: subject.subjectPresetId,
                yearLevel: subject.yearLevel ?? null,
                semester: subject.semester ?? null,
                code: subject.code || subject.subjectPreset?.subject.code || subject.id,
                name: subject.name || subject.subjectPreset?.subject.name || 'Subject',
                units: subject.units ?? null,
                grade: subject.grade,
                subjectPreset: subject.subjectPreset || undefined,
              })),
            }
          : ((progress.data as ProgressData) || {}),
      )
    : null

  return {
    baseRecord,
    scenarios: [
      ...(selectedScenario ? [selectedScenario] : []),
      ...scenarioPreviews
        .filter((scenario) => scenario.id !== selectedScenarioId)
        .map(serializeScenarioPreview),
    ],
    progress,
  }
}
