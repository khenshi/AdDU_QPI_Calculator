import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { AcademicSubject } from '@/lib/academic'
export type { Grade } from '@/lib/academic'
export type CurriculumSubject = AcademicSubject

export interface CurriculumState {
  progressId: string | null
  ownerId: string | null
  presetId: string | null
  programName: string
  subjects: CurriculumSubject[]
  setPreset: (presetId: string | null, programName: string, subjects: CurriculumSubject[]) => void
  setIdentity: (progressId: string | null, ownerId: string | null) => void
  addSubject: (subject: CurriculumSubject) => void
  updateSubject: (id: string, updates: Partial<CurriculumSubject>) => void
  removeSubject: (id: string) => void
  updateProgramName: (name: string) => void
  reset: () => void
}

export const useCurriculumStore = create<CurriculumState>()(
  persist(
    (set) => ({
      progressId: null,
      ownerId: null,
      presetId: null,
      programName: '',
      subjects: [],
      setPreset: (presetId, programName, subjects) =>
        set({ presetId, programName, subjects, progressId: null, ownerId: null }),
      setIdentity: (progressId, ownerId) => set({ progressId, ownerId }),
      addSubject: (subject) =>
        set((state) => ({ subjects: [...state.subjects, subject] })),
      updateSubject: (id, updates) =>
        set((state) => ({
          subjects: state.subjects.map((sub) =>
            sub.id === id ? { ...sub, ...updates } : sub
          ),
        })),
      removeSubject: (id) =>
        set((state) => ({
          subjects: state.subjects.filter((sub) => sub.id !== id),
        })),
      updateProgramName: (name) =>
        set({ programName: name }),
      reset: () =>
        set({ presetId: null, programName: '', subjects: [], progressId: null, ownerId: null }),
    }),
    {
      name: 'addu-qpi-storage', // saves to local storage so progress isn't lost on refresh for unauthenticated users
    }
  )
)
