import { z } from 'zod'

export const progressPayloadSchema = z.object({
  progressId: z.string().min(1).max(200).nullable().optional(),
  presetId: z.string().regex(/^[A-Za-z0-9_-]+$/).max(200).nullable(),
  programName: z.string().max(240),
  subjects: z.array(z.object({
    id: z.string().min(1).max(200),
    subjectPresetId: z.string().max(200).nullable().optional(),
    code: z.string().max(100).optional(),
    name: z.string().min(1).max(500),
    units: z.number().finite().min(0).max(100),
    yearLevel: z.number().int().min(1).max(20),
    semester: z.number().int().min(1).max(3),
    grade: z.enum(['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD', 'WP', 'No Grade', '']),
  })).max(2000),
}).superRefine((payload, ctx) => {
  if (new Set(payload.subjects.map(subject => subject.id)).size !== payload.subjects.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['subjects'], message: 'Subject identities must be unique' })
})
