import { CurriculumSubject, Grade } from '@/store/useCurriculumStore'

export const isExcludedFromQPI = (subject: CurriculumSubject) => {
  const code = subject.code?.trim().toUpperCase()
  return Boolean(code && code.startsWith('ASF'))
}

export const getQualityPoints = (grade: Grade): number | null => {
  switch (grade) {
    case 'A': return 4.0
    case 'B+': return 3.5
    case 'B': return 3.0
    case 'C+': return 2.5
    case 'C': return 2.0
    case 'D': return 1.0
    case 'F': return 0.0
    case 'FD': return 0.0
    case 'No Grade': return 0.0
    case 'WP': return null // Not counted in QPI or total units
    default: return null
  }
}

export const calculateQPI = (subjects: CurriculumSubject[]) => {
  let totalUnits = 0
  let totalWeightedPoints = 0
  let hasFailingGrade = false

  subjects.forEach(subject => {
    if (isExcludedFromQPI(subject)) return
    if (subject.grade === 'WP') return

    const qp = subject.grade ? getQualityPoints(subject.grade) : 0
    
    if (qp !== null) {
      totalUnits += subject.units
      totalWeightedPoints += qp * subject.units
      
      if (subject.grade === 'F' || subject.grade === 'FD') {
        hasFailingGrade = true
      }
    }
  })

  if (totalUnits === 0) return { qpi: 0, totalUnits, totalWeightedPoints, hasFailingGrade }

  // Round off to two decimal places
  const qpi = Math.round((totalWeightedPoints / totalUnits) * 100) / 100

  return { qpi, totalUnits, totalWeightedPoints, hasFailingGrade }
}

export const getSemestralHonors = (qpi: number, hasFailingGrade: boolean): string | null => {
  if (hasFailingGrade) return null
  if (qpi >= 3.70 && qpi <= 4.00) return "President's List"
  if (qpi >= 3.40 && qpi <= 3.69) return "Dean's List"
  return null
}

export const getGraduationHonors = (cumulativeQpi: number): string | null => {
  if (cumulativeQpi >= 3.80 && cumulativeQpi <= 4.00) return "Summa cum laude"
  if (cumulativeQpi >= 3.60 && cumulativeQpi <= 3.79) return "Magna cum laude"
  if (cumulativeQpi >= 3.40 && cumulativeQpi <= 3.59) return "Cum laude"
  return null
}

export const calculateAnnualQPI = (subjects: CurriculumSubject[]) => {
  const years: Record<number, CurriculumSubject[]> = {}

  subjects.forEach(subject => {
    // If it's summer (semester 3), it belongs to the NEXT academic year
    // Except for Year 1 Summer which belongs to Year 2 Annual QPI
    let academicYear = subject.yearLevel
    if (subject.semester === 3) {
      academicYear = subject.yearLevel + 1
    }

    if (!years[academicYear]) years[academicYear] = []
    years[academicYear].push(subject)
  })

  const results: Record<number, ReturnType<typeof calculateQPI>> = {}
  Object.keys(years).forEach(year => {
    results[Number(year)] = calculateQPI(years[Number(year)])
  })

  return results
}
