import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Grade = 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F' | 'FD' | 'WP' | 'No Grade' | ''

export interface CurriculumSubject {
  id: string
  subjectPresetId?: string | null
  yearLevel: number
  semester: number
  code?: string
  name: string
  units: number
  grade: Grade
}

export interface CurriculumState {
  presetId: string | null
  programName: string
  subjects: CurriculumSubject[]
  setPreset: (presetId: string, programName: string, subjects: CurriculumSubject[]) => void
  addSubject: (subject: CurriculumSubject) => void
  updateSubject: (id: string, updates: Partial<CurriculumSubject>) => void
  removeSubject: (id: string) => void
  updateProgramName: (name: string) => void
  reset: () => void
}

export const useCurriculumStore = create<CurriculumState>()(
  persist(
    (set) => ({
      presetId: null,
      programName: '',
      subjects: [],
      setPreset: (presetId, programName, subjects) =>
        set({ presetId, programName, subjects }),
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
        set({ presetId: null, programName: '', subjects: [] }),
    }),
    {
      name: 'addu-qpi-storage', // saves to local storage so progress isn't lost on refresh for unauthenticated users
    }
  )
)
