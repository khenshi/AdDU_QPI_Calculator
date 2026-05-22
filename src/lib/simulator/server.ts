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
    yearLevel: number
    semester: number
    code?: string
    name: string
    units: number
    grade: AcademicSubject['grade']
  }>
}

const toIsoString = (value: Date | string) => (value instanceof Date ? value.toISOString() : value)

export const buildAcademicRecordFromProgress = (
  progressId: string,
  programName: string,
  data: ProgressData,
  rules: SimulatorRules = DEFAULT_SIMULATOR_RULES,
): AcademicRecord => {
  const subjects: AcademicSubject[] = (data.subjects || []).map((subject) => ({
    id: subject.id,
    code: subject.code || subject.id,
    name: subject.name,
    units: subject.units,
    grade: (subject.grade || '') as AcademicSubject['grade'],
    yearLevel: subject.yearLevel,
    semester: subject.semester,
    completed: Boolean(subject.grade),
    attemptGroup: subject.code || subject.id,
  }))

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

export const getSimulatorBootstrap = async (userId: string) => {
  const [progress, scenarios] = await Promise.all([
    prisma.userProgress.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.simulationScenario.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        projections: true,
        plans: true,
      },
    }),
  ])

  const baseRecord = progress
    ? buildAcademicRecordFromProgress(
        progress.id,
        ((progress.data as ProgressData | null)?.programName || 'Academic Record') as string,
        (progress.data as ProgressData) || {},
      )
    : null

  return {
    baseRecord,
    scenarios: scenarios.map(serializeScenario),
    progress,
  }
}
