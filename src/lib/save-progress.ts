import { createHash } from 'node:crypto'
import { Prisma } from '@prisma/client'
import type { z } from 'zod'
import { prisma } from './prisma'
import type { progressPayloadSchema } from './progress-schema'

export async function saveProgress(userId: string, payload: z.infer<typeof progressPayloadSchema>) {
  return prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`
      const existing = await tx.userProgress.findFirst({
        where: payload.progressId ? { id: payload.progressId, userId } : { userId, coursePresetId: payload.presetId },
        orderBy: { updatedAt: 'desc' },
      })
      if (payload.progressId && !existing) return null
      const data = { programName: payload.programName, coursePresetId: payload.presetId, data: Prisma.DbNull }
      const progress = existing ? await tx.userProgress.update({ where: { id: existing.id }, data }) : await tx.userProgress.create({ data: { ...data, userId } })
      const catalog = payload.presetId ? await tx.coursePreset.findUnique({ where: { presetKey: payload.presetId }, include: { subjects: { include: { subject: true } } } }) : null
      const previous = await tx.userProgressSubject.findMany({ where: { progressId: progress.id } })
      const retained: string[] = []
      for (const [orderIndex, subject] of payload.subjects.entries()) {
        const generatedId = createHash('sha256').update(progress.id + ':' + subject.id).digest('hex')
        const saved = previous.find(row => row.id === subject.id || row.id === generatedId)
        const id = saved?.id || generatedId
        retained.push(id)
        const link = catalog?.subjects.find(entry => entry.id === subject.subjectPresetId) ||
          catalog?.subjects.find(entry => entry.subject.code === subject.code && entry.yearLevel === subject.yearLevel && entry.semester === subject.semester)
        const values = { progressId: progress.id, subjectPresetId: link?.id || null, orderIndex, code: subject.code || '', name: subject.name, units: subject.units, yearLevel: subject.yearLevel, semester: subject.semester, grade: subject.grade }
        if (saved) await tx.userProgressSubject.update({ where: { id }, data: values })
        else await tx.userProgressSubject.create({ data: { id, ...values } })
      }
      await tx.userProgressSubject.deleteMany({ where: { progressId: progress.id, id: { notIn: retained } } })
      return progress
    }, { timeout: 60_000 })
}
