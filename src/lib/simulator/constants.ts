import type { SimulatorRules } from './types'

export const DEFAULT_GRADING_SCALE: SimulatorRules['gradingScale'] = [
  { grade: 'A', points: 4 },
  { grade: 'B+', points: 3.5 },
  { grade: 'B', points: 3 },
  { grade: 'C+', points: 2.5 },
  { grade: 'C', points: 2 },
  { grade: 'D', points: 1 },
  { grade: 'F', points: 0 },
  { grade: 'FD', points: 0 },
  { grade: 'WP', points: 0 },
  { grade: 'No Grade', points: 0 },
]

export const DEFAULT_SIMULATOR_RULES: SimulatorRules = {
  gradingScale: DEFAULT_GRADING_SCALE,
  retakeMode: 'replace_old_grade',
  precision: 3,
  honors: {
    semestral: [
      {
        label: "President's List",
        minQpi: 3.7,
        minUnits: 15,
        disallowFailures: true,
        requireResidencyUnits: 0,
        requireDisciplinaryClearance: true,
      },
      {
        label: "Dean's List",
        minQpi: 3.4,
        minUnits: 15,
        disallowFailures: true,
        requireResidencyUnits: 0,
        requireDisciplinaryClearance: true,
      },
    ],
    graduation: [
      {
        label: 'Summa Cum Laude',
        minQpi: 3.8,
        minUnits: 150,
        disallowFailures: true,
        requireResidencyUnits: 30,
        requireDisciplinaryClearance: true,
      },
      {
        label: 'Magna Cum Laude',
        minQpi: 3.6,
        minUnits: 150,
        disallowFailures: true,
        requireResidencyUnits: 30,
        requireDisciplinaryClearance: true,
      },
      {
        label: 'Cum Laude',
        minQpi: 3.4,
        minUnits: 150,
        disallowFailures: true,
        requireResidencyUnits: 30,
        requireDisciplinaryClearance: true,
      },
    ],
  },
}

export const GRADE_ORDER: readonly string[] = ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD', 'WP', 'No Grade']
