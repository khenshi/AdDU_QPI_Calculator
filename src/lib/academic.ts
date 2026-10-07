export type Grade = 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F' | 'FD' | 'WP' | 'No Grade' | ''
export interface AcademicSubject {
  id: string
  subjectPresetId?: string | null
  code?: string
  name: string
  units: number
  grade: Grade
  yearLevel: number
  semester: number
}
export interface AcademicRecord {
  id: string
  title: string
  currentQpi: number
  totalUnits: number
  weightedPoints: number
  subjects: AcademicSubject[]
}
export type GradeScaleEntry = { grade: Grade; points: number }
export const gradingScale: GradeScaleEntry[] = [
  { grade: 'A', points: 4 }, { grade: 'B+', points: 3.5 }, { grade: 'B', points: 3 },
  { grade: 'C+', points: 2.5 }, { grade: 'C', points: 2 }, { grade: 'D', points: 1 },
  { grade: 'F', points: 0 }, { grade: 'FD', points: 0 }, { grade: 'No Grade', points: 0 },
]
export const academicRules = {
  precision: 4, gradingScale,
  honors: {
    semestral: [{ label: "President's List", minQpi: 3.7, minUnits: 15 }, { label: "Dean's List", minQpi: 3.4, minUnits: 15 }],
    graduation: [{ label: 'Summa cum laude', minQpi: 3.8, minUnits: 0 }, { label: 'Magna cum laude', minQpi: 3.6, minUnits: 0 }, { label: 'Cum laude', minQpi: 3.4, minUnits: 0 }],
  },
}
export type AcademicRules = typeof academicRules
export const roundQpi = (value: number) => Math.round((value + Number.EPSILON) * 10000) / 10000
export const isExcludedFromQPI = (subject: Pick<AcademicSubject, 'code'>) => /^(ASF|NSTP)/.test(subject.code?.trim().toUpperCase() || '')
export const isPendingGrade = (subject: AcademicSubject) => !isExcludedFromQPI(subject) && (!subject.grade || subject.grade === 'No Grade')
export const getQualityPoints = (grade: Grade): number | null => grade === 'WP' ? null : gradingScale.find(entry => entry.grade === grade)?.points ?? (grade === '' ? 0 : null)
export function calculateQPI(subjects: AcademicSubject[]) {
  let totalUnits = 0
  let weightedPoints = 0
  let hasFailingGrade = false
  let hasExcludedFailure = false
  for (const subject of subjects) {
    const failed = subject.grade === 'F' || subject.grade === 'FD'
    if (isExcludedFromQPI(subject)) { hasExcludedFailure ||= failed; continue }
    hasFailingGrade ||= failed
    const points = getQualityPoints(subject.grade)
    if (points === null) continue
    totalUnits += subject.units
    weightedPoints += points * subject.units
  }
  return { qpi: totalUnits ? roundQpi(weightedPoints / totalUnits) : 0, totalUnits, weightedPoints, totalWeightedPoints: weightedPoints, gradePoints: weightedPoints, hasFailingGrade, hasExcludedFailure }
}
export type QpiMetrics = ReturnType<typeof calculateQPI>
export const calculateMetrics = (subjects: AcademicSubject[], rules?: AcademicRules) => { void rules; return calculateQPI(subjects) }
export function getSemestralHonors(qpi: number, hasFailingGrade: boolean, units = 0) {
  if (hasFailingGrade || units < 15 || qpi > 4) return null
  return academicRules.honors.semestral.find(rule => qpi >= rule.minQpi)?.label ?? null
}
export function getGraduationHonors(qpi: number, hasFailingGrade = false) {
  if (hasFailingGrade || qpi > 4) return null
  return academicRules.honors.graduation.find(rule => qpi >= rule.minQpi)?.label ?? null
}
export function calculateAnnualQPI(subjects: AcademicSubject[]) {
  const groups: Record<number, AcademicSubject[]> = {}
  for (const subject of subjects) {
    const year = subject.yearLevel + (subject.semester === 3 ? 1 : 0)
    const entries = groups[year] || []
    entries.push(subject)
    groups[year] = entries
  }
  return Object.fromEntries(Object.entries(groups).map(([year, entries]) => [year, calculateQPI(entries)]))
}
export const computeAvailableYears = (subjects: AcademicSubject[]) => {
  const years = [...new Set(subjects.map(subject => subject.yearLevel))].sort((a, b) => a - b)
  return years.length ? years : [1]
}
export function calculateTargetAnalysis(current: QpiMetrics, target: number, remaining: number, rules?: AcademicRules) {
  void rules
  const valid = Number.isFinite(target) && target >= 0 && target <= 4 && Number.isFinite(remaining) && remaining >= 0 && remaining <= current.totalUnits
  const best = current.totalUnits ? roundQpi((current.weightedPoints + remaining * 4) / current.totalUnits) : 0
  const required = remaining > 0 ? Math.max(0, (target * current.totalUnits - current.weightedPoints) / remaining) : 0
  return { requiredAverage: roundQpi(required), achievable: valid && current.totalUnits > 0 && best >= target, bestCaseQpi: best, worstCaseQpi: current.qpi, deltaToTarget: roundQpi(target - current.qpi) }
}
export type TargetAnalysis = ReturnType<typeof calculateTargetAnalysis>

export function suggestGrades(current: QpiMetrics, subjects: AcademicSubject[], target: number): Record<string, Grade> | null {
  const pending = subjects.filter(isPendingGrade)
  const units = pending.reduce((sum, subject) => sum + subject.units, 0)
  if (!calculateTargetAnalysis(current, target, units).achievable) return null
  const predictions: Record<string, Grade> = Object.fromEntries(pending.map(subject => [subject.id, 'A']))
  let points = current.weightedPoints + units * 4
  const options = gradingScale.filter(entry => !['F', 'FD', 'No Grade'].includes(entry.grade)).slice().reverse()
  for (const subject of [...pending].sort((a, b) => b.units - a.units)) {
    for (const option of options) {
      const next = points - (4 - option.points) * subject.units
      if (roundQpi(next / current.totalUnits) >= target) {
        predictions[subject.id] = option.grade
        points = next
        break
      }
    }
  }
  return predictions
}
