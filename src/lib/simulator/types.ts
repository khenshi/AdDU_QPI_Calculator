import type { Grade } from '@/store/useCurriculumStore'

export type RetakeMode = 'replace_old_grade' | 'average_attempts' | 'highest_attempt_counts'

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Difficult' | 'Nearly Impossible'

export type AcademicStanding = 'Good Standing' | 'Warning' | 'Probation' | 'Disqualified'

export type ScenarioStatus = 'draft' | 'saved' | 'archived'

export interface AcademicSubject {
  id: string
  code: string
  name: string
  units: number
  grade: Grade | ''
  yearLevel: number
  semester: number
  completed?: boolean
  isPlanned?: boolean
  attemptGroup?: string
  sourceId?: string
}

export interface AcademicRecord {
  id: string
  title: string
  currentQpi: number
  totalUnits: number
  weightedPoints: number
  subjects: AcademicSubject[]
}

export interface GradeScaleEntry {
  grade: Grade
  points: number
}

export interface HonorRule {
  label: string
  minQpi: number
  minUnits: number
  disallowFailures: boolean
  requireResidencyUnits: number
  requireDisciplinaryClearance: boolean
}

export interface HonorRuleSet {
  semestral: HonorRule[]
  graduation: HonorRule[]
}

export interface SimulatorRules {
  gradingScale: GradeScaleEntry[]
  honors: HonorRuleSet
  retakeMode: RetakeMode
  precision: number
}

export interface SimulationSubjectOverride {
  subjectId: string
  grade?: Grade | ''
  units?: number
  name?: string
  code?: string
  yearLevel?: number
  semester?: number
  isPlanned?: boolean
  attemptGroup?: string
}

export interface FutureSemesterPlan {
  id: string
  label: string
  yearLevel: number
  semester: number
  status: 'planned' | 'current' | 'completed'
  subjects: SimulationSubjectOverride[]
}

export interface TargetQpiPlan {
  targetQpi: number
  remainingUnits: number
}

export interface ScenarioMetadata {
  color?: string
  note?: string
  lastCalculatedAt?: string
  compareOrder?: number
}

export interface SimulatorScenarioDto {
  id: string
  userId: string
  baseProgressId: string | null
  name: string
  description: string | null
  status: ScenarioStatus
  settings: SimulatorRules
  metadata: ScenarioMetadata
  projectedGrades: SimulationSubjectOverride[]
  futurePlans: FutureSemesterPlan[]
  targetPlan: TargetQpiPlan | null
  createdAt: string
  updatedAt: string
}

export interface QpiMetrics {
  qpi: number
  totalUnits: number
  weightedPoints: number
  gradePoints: number
  hasFailingGrade: boolean
  standing: AcademicStanding
}

export interface SubjectImpact {
  subjectId: string
  subjectLabel: string
  currentGrade: Grade | ''
  targetGrade: Grade
  currentQpi: number
  projectedQpi: number
  qpiDelta: number
  impactScore: number
}

export interface TargetAnalysis {
  requiredAverage: number
  achievable: boolean
  difficulty: DifficultyLevel
  bestCaseQpi: number
  worstCaseQpi: number
  deltaToTarget: number
}

export interface SimulatorSummary {
  current: QpiMetrics
  projected: QpiMetrics
  semesterQpi: number
  cumulativeQpi: number
  honors: string[]
  target: TargetAnalysis | null
  impact: SubjectImpact[]
}

export interface SimulatorBootstrap {
  baseRecord: AcademicRecord | null
  scenarios: SimulatorScenarioDto[]
  rules: SimulatorRules
}
