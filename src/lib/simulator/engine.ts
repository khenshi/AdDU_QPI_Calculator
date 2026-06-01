import { getQualityPoints, isExcludedFromQPI } from '@/lib/qpi'
import type {
  AcademicRecord,
  AcademicStanding,
  DifficultyLevel,
  FutureSemesterPlan,
  SimulationSubjectOverride,
  GradeScaleEntry,
  HonorRule,
  QpiMetrics,
  SimulatorRules,
  SubjectImpact,
  TargetAnalysis,
} from './types'

const round = (value: number, precision: number) => {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

const normalizeUnits = (units: number) => Math.max(0, Math.round(units * 1000))

const normalizePoints = (points: number) => Math.round(points * 1000)

const scaleToPoints = (grade: string, gradingScale: GradeScaleEntry[]) => {
  const entry = gradingScale.find((item) => item.grade === grade)
  return entry?.points ?? null
}

const resolveStanding = (metrics: Pick<QpiMetrics, 'qpi' | 'hasFailingGrade'>): AcademicStanding => {
  if (metrics.hasFailingGrade) return 'Probation'
  if (metrics.qpi >= 3) return 'Good Standing'
  if (metrics.qpi >= 2.5) return 'Warning'
  return 'Probation'
}

const applyRetakeRule = (subjects: AcademicRecord['subjects'], retakeMode: SimulatorRules['retakeMode']) => {
  const grouped = new Map<string, AcademicRecord['subjects']>()

  subjects.forEach((subject) => {
    const groupKey = subject.attemptGroup || subject.code || subject.id
    const entries = grouped.get(groupKey) || []
    entries.push(subject)
    grouped.set(groupKey, entries)
  })

  const resolved: AcademicRecord['subjects'] = []

  grouped.forEach((entries) => {
    if (entries.length === 1 || retakeMode === 'replace_old_grade') {
      resolved.push(entries[entries.length - 1])
      return
    }

    if (retakeMode === 'highest_attempt_counts') {
      resolved.push(
        entries.reduce((best, current) => {
          const bestPoints = best.grade ? getQualityPoints(best.grade) ?? -1 : -1
          const currentPoints = current.grade ? getQualityPoints(current.grade) ?? -1 : -1
          return currentPoints > bestPoints ? current : best
        }, entries[0])
      )
      return
    }

    const totalPoints = entries.reduce((sum, subject) => {
      const subjectPoints = subject.grade ? getQualityPoints(subject.grade) ?? 0 : 0
      return sum + subjectPoints
    }, 0)

    const blendedPoints = totalPoints / entries.length
    const closest = entries.find((subject) => getQualityPoints(subject.grade) === blendedPoints) || entries[entries.length - 1]
    resolved.push(closest)
  })

  return resolved
}

export const calculateMetrics = (subjects: AcademicRecord['subjects'], rules: SimulatorRules): QpiMetrics => {
  const resolvedSubjects = applyRetakeRule(subjects, rules.retakeMode)
  let overallTotalUnits = 0
  let totalUnitsScaled = 0
  let weightedPointsScaled = 0
  let gradePointsTotal = 0
  let hasFailingGrade = false

  resolvedSubjects.forEach((subject) => {
    // Exclude ASF subjects from simulator QPI calculations
    if (isExcludedFromQPI(subject)) return
    if (subject.grade === 'WP') return

    overallTotalUnits += subject.units

    const points = subject.grade ? scaleToPoints(subject.grade, rules.gradingScale) : 0
    if (points === null) return

    const unitsScaled = normalizeUnits(subject.units)
    const pointsScaled = normalizePoints(points)

    totalUnitsScaled += unitsScaled
    weightedPointsScaled += unitsScaled * pointsScaled
    gradePointsTotal += points * subject.units

    if (subject.grade === 'F' || subject.grade === 'FD') {
      hasFailingGrade = true
    }
  })

  const qpi = overallTotalUnits === 0 ? 0 : round((weightedPointsScaled / 1_000_000) / overallTotalUnits, rules.precision)
  const totalUnits = round(overallTotalUnits, rules.precision)
  const weightedPoints = round(weightedPointsScaled / 1_000_000, rules.precision)

  return {
    qpi,
    totalUnits,
    weightedPoints,
    gradePoints: round(gradePointsTotal, rules.precision),
    hasFailingGrade,
    standing: resolveStanding({ qpi, hasFailingGrade }),
  }
}

export const buildProjectedRecord = (
  record: AcademicRecord,
  overrides: SimulationSubjectOverride[],
  futurePlans: FutureSemesterPlan[],
  rules: SimulatorRules,
) => {
  const plannedSubjects = futurePlans.flatMap((plan) =>
    plan.subjects.map((subject) => ({
      id: `${plan.id}-${subject.subjectId}`,
      code: subject.code || subject.subjectId,
      name: subject.name || subject.subjectId,
      units: subject.units ?? 3,
      grade: (subject.grade || '') as AcademicRecord['subjects'][number]['grade'],
      yearLevel: subject.yearLevel ?? plan.yearLevel,
      semester: subject.semester ?? plan.semester,
      completed: Boolean(subject.grade && subject.grade !== 'WP'),
      isPlanned: true,
      attemptGroup: subject.attemptGroup || subject.code || subject.subjectId,
      sourceId: subject.subjectId,
    }))
  )

  const projectedSubjects = record.subjects.map((subject) => {
    const override = overrides.find((item) => item.subjectId === subject.id)
    if (!override) return subject

    return {
      ...subject,
      code: override.code ?? subject.code,
      name: override.name ?? subject.name,
      units: override.units ?? subject.units,
      grade: (override.grade ?? subject.grade) as AcademicRecord['subjects'][number]['grade'],
      yearLevel: override.yearLevel ?? subject.yearLevel,
      semester: override.semester ?? subject.semester,
      isPlanned: override.isPlanned ?? subject.isPlanned,
      attemptGroup: override.attemptGroup ?? subject.attemptGroup,
    }
  })

  const allSubjects = [...projectedSubjects, ...plannedSubjects]
  const current = calculateMetrics(record.subjects, rules)
  const projected = calculateMetrics(allSubjects, rules)

  return {
    current,
    projected,
    subjects: allSubjects,
  }
}

export const calculateTargetAnalysis = (
  current: QpiMetrics,
  targetQpi: number,
  remainingUnits: number,
  rules: SimulatorRules,
): TargetAnalysis => {

  const requiredAverage = ((targetQpi * current.totalUnits) - current.gradePoints) / remainingUnits
  const bestCaseWeighted = (current.totalUnits * current.qpi) + remainingUnits * 4
  const worstCaseWeighted = (current.totalUnits - remainingUnits) * current.qpi + remainingUnits * 0
  const bestCaseQpi = round(bestCaseWeighted / current.totalUnits, rules.precision)
  const worstCaseQpi = round(worstCaseWeighted / current.totalUnits, rules.precision)

  if (remainingUnits <= 0) {
    return {
      requiredAverage: 0,
      achievable: current.qpi >= targetQpi,
      difficulty: current.qpi >= targetQpi ? 'Easy' : 'Nearly Impossible',
      bestCaseQpi: current.qpi,
      worstCaseQpi: current.qpi,
      deltaToTarget: round(targetQpi - current.qpi, rules.precision),
    }
  }

  let difficulty: DifficultyLevel = 'Nearly Impossible'
  if (requiredAverage <= 2.5) difficulty = 'Easy'
  else if (requiredAverage <= 3) difficulty = 'Moderate'
  else if (requiredAverage <= 3.5) difficulty = 'Difficult'

  return {
    requiredAverage: round(requiredAverage, rules.precision),
    achievable: bestCaseQpi >= targetQpi,
    difficulty,
    bestCaseQpi,
    worstCaseQpi,
    deltaToTarget: round(targetQpi - current.qpi, rules.precision),
  }
}

export const evaluateHonors = (metrics: QpiMetrics, rules: SimulatorRules) => {
  const honors: string[] = []

  const evaluate = (rule: HonorRule) => {
    if (metrics.qpi < rule.minQpi) return false
    if (metrics.totalUnits < rule.minUnits) return false
    if (rule.disallowFailures && metrics.hasFailingGrade) return false
    if (rule.requireResidencyUnits > metrics.totalUnits) return false
    return true
  }

  rules.honors.semestral.forEach((rule) => {
    if (evaluate(rule)) honors.push(rule.label)
  })

  rules.honors.graduation.forEach((rule) => {
    if (evaluate(rule)) honors.push(rule.label)
  })

  return honors
}

export const calculateImpactAnalysis = (subjects: AcademicRecord['subjects'], rules: SimulatorRules) => {
  const current = calculateMetrics(subjects, rules)
  return subjects
    .filter((subject) => subject.grade && subject.grade !== 'WP')
    .map((subject) => {
      const currentPoints = subject.grade ? scaleToPoints(subject.grade, rules.gradingScale) ?? 0 : 0
      const bestPoints = scaleToPoints('A', rules.gradingScale) ?? 4
      const qpiDelta = round(((bestPoints - currentPoints) * subject.units) / Math.max(current.totalUnits, 1), rules.precision)
      const projectedQpi = round(current.qpi + qpiDelta, rules.precision)

      return {
        subjectId: subject.id,
        subjectLabel: `${subject.code || subject.id} · ${subject.name}`,
        currentGrade: subject.grade,
        targetGrade: 'A' as const,
        currentQpi: current.qpi,
        projectedQpi,
        qpiDelta,
        impactScore: round(Math.abs(qpiDelta) * subject.units, rules.precision),
      } satisfies SubjectImpact
    })
    .sort((left, right) => right.impactScore - left.impactScore)
}

export const resolveSimulatorSummary = (
  record: AcademicRecord,
  overrides: SimulationSubjectOverride[],
  futurePlans: FutureSemesterPlan[],
  targetPlan: { targetQpi: number; remainingUnits: number } | null,
  rules: SimulatorRules,
) => {
  const projection = buildProjectedRecord(record, overrides, futurePlans, rules)
  const target = targetPlan ? calculateTargetAnalysis(projection.current, targetPlan.targetQpi, targetPlan.remainingUnits, rules) : null

  return {
    current: projection.current,
    projected: projection.projected,
    semesterQpi: projection.projected.qpi,
    cumulativeQpi: projection.projected.qpi,
    honors: evaluateHonors(projection.projected, rules),
    target,
    impact: calculateImpactAnalysis(projection.subjects, rules),
  }
}
