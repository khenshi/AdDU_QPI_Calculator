import { z } from 'zod'

export const gradeValueSchema = z.enum(['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD', 'WP', 'No Grade', ''])

export const simulationSubjectOverrideSchema = z.object({
  subjectId: z.string().min(1),
  grade: gradeValueSchema.optional(),
  units: z.number().positive().optional(),
  name: z.string().min(1).optional(),
  code: z.string().min(1).optional(),
  yearLevel: z.number().int().positive().optional(),
  semester: z.number().int().positive().optional(),
  isPlanned: z.boolean().optional(),
  attemptGroup: z.string().min(1).optional(),
})

export const futureSemesterPlanSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  yearLevel: z.number().int().positive(),
  semester: z.number().int().positive().max(3),
  status: z.enum(['planned', 'current', 'completed']),
  subjects: z.array(simulationSubjectOverrideSchema),
})

export const simulatorRulesSchema = z.object({
  gradingScale: z.array(
    z.object({
      grade: gradeValueSchema,
      points: z.number().min(0).max(4),
    })
  ),
  honors: z.object({
    semestral: z.array(
      z.object({
        label: z.string().min(1),
        minQpi: z.number().min(0).max(4),
        minUnits: z.number().min(0),
        disallowFailures: z.boolean(),
        requireResidencyUnits: z.number().min(0),
        requireDisciplinaryClearance: z.boolean(),
      })
    ),
    graduation: z.array(
      z.object({
        label: z.string().min(1),
        minQpi: z.number().min(0).max(4),
        minUnits: z.number().min(0),
        disallowFailures: z.boolean(),
        requireResidencyUnits: z.number().min(0),
        requireDisciplinaryClearance: z.boolean(),
      })
    ),
  }),
  retakeMode: z.enum(['replace_old_grade', 'average_attempts', 'highest_attempt_counts']),
  precision: z.number().int().min(0).max(4),
})

export const targetPlanSchema = z.object({
  targetQpi: z.number().min(0).max(4),
  remainingUnits: z.number().min(0),
})

export const simulatorScenarioPayloadSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).nullable().optional(),
  status: z.enum(['draft', 'saved', 'archived']).default('draft'),
  baseProgressId: z.string().nullable().optional(),
  settings: simulatorRulesSchema,
  metadata: z
    .object({
      color: z.string().max(32).optional(),
      note: z.string().max(240).optional(),
      lastCalculatedAt: z.string().datetime().optional(),
      compareOrder: z.number().int().optional(),
    })
    .default({}),
  projectedGrades: z.array(simulationSubjectOverrideSchema).default([]),
  futurePlans: z.array(futureSemesterPlanSchema).default([]),
  targetPlan: targetPlanSchema.nullable().optional(),
})

export const simulatorScenarioUpdateSchema = simulatorScenarioPayloadSchema.partial().extend({
  id: z.string().min(1),
})

export const simulatorScenarioDuplicateSchema = z.object({
  sourceScenarioId: z.string().min(1),
  name: z.string().min(1).max(120).optional(),
})
