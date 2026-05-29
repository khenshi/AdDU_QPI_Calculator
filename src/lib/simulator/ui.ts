import { GRADE_ORDER } from './constants'
import type { Grade } from '@/store/useCurriculumStore'

export const gradeOptions = ['', ...GRADE_ORDER] as const

export const gradeLabel = (grade: string) => (grade === '' ? 'Unset' : grade)

export const gradeToIndex = (grade?: string) => {
  const index = gradeOptions.indexOf((grade || '') as never)
  return Math.max(0, index)
}

export const indexToGrade = (index: number): Grade | '' => gradeOptions[Math.max(0, Math.min(index, gradeOptions.length - 1))] as Grade | ''
