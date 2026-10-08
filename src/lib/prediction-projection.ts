import { getQualityPoints, isPendingGrade, roundQpi, type AcademicSubject, type Grade, type QpiMetrics } from './academic'

export function getPredictionProjection(current: QpiMetrics, subjects: AcademicSubject[], predictions: Record<string, Grade | ''>, target: number) {
  const pending = subjects.filter(isPendingGrade)
  const assigned = pending.filter(subject => Boolean(predictions[subject.id]))
  const points = current.weightedPoints + assigned.reduce((sum, subject) => sum + subject.units * (getQualityPoints(predictions[subject.id]) || 0), 0)
  const remainingUnits = pending.filter(subject => !predictions[subject.id]).reduce((sum, subject) => sum + subject.units, 0)
  const projectedQpi = current.totalUnits ? roundQpi(points / current.totalUnits) : 0
  const highestPossibleQpi = current.totalUnits ? roundQpi((points + remainingUnits * 4) / current.totalUnits) : 0
  const reached = current.totalUnits > 0 && projectedQpi >= target
  const possible = current.totalUnits > 0 && highestPossibleQpi >= target
  return { projectedQpi, highestPossibleQpi, assigned: assigned.length, remaining: pending.length - assigned.length, total: pending.length, reached, possible, gap: roundQpi(Math.max(0, target - projectedQpi)) }
}
