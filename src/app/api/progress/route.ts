import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { handleApiError } from '@/lib/errors'
import { getPresetById } from '@/lib/curriculums'
import { Prisma } from '@prisma/client'
import type { Grade } from '@/store/useCurriculumStore'

type ProgressSubjectInput = {
  id: string
  subjectPresetId?: string | null
  yearLevel?: number
  semester?: number
  code?: string
  name?: string
  units?: number
  grade?: Grade | ''
}

type PresetLink = {
  subjectPresetId: string
  code: string
  name: string
  units: number
  yearLevel: number
  semester: number
  subject?: {
    code: string
    name: string
    units: number
  }
}

const isProgressSubjectInput = (value: unknown): value is ProgressSubjectInput => {
  if (!value || typeof value !== 'object') return false
  const subject = value as Record<string, unknown>
  return typeof subject.id === 'string'
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate Limiting
    const { success } = await rateLimit.limit(session.user.id)
    if (!success) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const body = await req.json()
    const { presetId, programName, subjects } = body

    const preset = presetId ? await getPresetById(presetId) : null
    const presetCatalog = preset
      ? await prisma.coursePreset.findFirst({
          where: {
            programName: preset.programName,
            yearVersion: preset.yearVersion,
          },
          include: {
            subjects: {
              include: {
                subject: true,
              },
            },
          },
        })
      : null

    const presetLookup = new Map<string, PresetLink>()

    presetCatalog?.subjects.forEach((entry) => {
      presetLookup.set(`${entry.yearLevel}-${entry.semester}-${entry.subject.code}`, {
        subjectPresetId: entry.id,
        code: entry.subject.code,
        name: entry.subject.name,
        units: entry.subject.units,
        yearLevel: entry.yearLevel,
        semester: entry.semester,
        subject: entry.subject,
      })
    })

    const normalizedSubjects = Array.isArray(subjects)
      ? subjects.filter(isProgressSubjectInput).map((subject, index: number) => {
          const matchedPreset: PresetLink | null = subject.subjectPresetId
            ? (() => {
                const entry = presetCatalog?.subjects.find((candidate) => candidate.id === subject.subjectPresetId)
                return entry
                  ? {
                      subjectPresetId: entry.id,
                      code: entry.subject.code,
                      name: entry.subject.name,
                      units: entry.subject.units,
                      yearLevel: entry.yearLevel,
                      semester: entry.semester,
                      subject: entry.subject,
                    }
                  : null
              })()
            : presetLookup.get(`${Number(subject.yearLevel) || 1}-${Number(subject.semester) || 1}-${subject.code || ''}`) || null

          const presetSubject = matchedPreset?.subject
          const baseYearLevel = matchedPreset?.yearLevel ?? null
          const baseSemester = matchedPreset?.semester ?? null
          const subjectPresetId = matchedPreset?.subjectPresetId || null

          const resolvedCode = subject.code || null
          const resolvedName = subject.name || null
          const resolvedUnits = Number(subject.units) || null
          const resolvedYearLevel = Number(subject.yearLevel) || null
          const resolvedSemester = Number(subject.semester) || null

          return {
            id: subject.id,
            subjectPresetId,
            orderIndex: index,
            code:
              subjectPresetId && presetSubject && resolvedCode === presetSubject.code
                ? null
                : resolvedCode,
            name:
              subjectPresetId && presetSubject && resolvedName === presetSubject.name
                ? null
                : resolvedName,
            units:
              subjectPresetId && presetSubject && resolvedUnits === presetSubject.units
                ? null
                : resolvedUnits,
            yearLevel:
              subjectPresetId && baseYearLevel !== null && resolvedYearLevel === baseYearLevel
                ? null
                : resolvedYearLevel,
            semester:
              subjectPresetId && baseSemester !== null && resolvedSemester === baseSemester
                ? null
                : resolvedSemester,
            grade: subject.grade || '',
          }
        })
      : []

    // Check if user already has a progress record
    const existingProgress = await prisma.userProgress.findFirst({
      where: {
        userId: session.user.id,
        coursePresetId: presetId || null,
      },
      select: {
        id: true,
      },
    })

    const progress = await prisma.$transaction(async (tx) => {
      const savedProgress = existingProgress
        ? await tx.userProgress.update({
            where: { id: existingProgress.id },
            data: {
              coursePresetId: presetId || null,
              programName: programName || '',
              data: Prisma.DbNull,
            },
          })
        : await tx.userProgress.create({
            data: {
              userId: session.user.id,
              coursePresetId: presetId || null,
              programName: programName || '',
              data: Prisma.DbNull,
            },
          })

      await tx.userProgressSubject.deleteMany({ where: { progressId: savedProgress.id } })

      if (normalizedSubjects.length > 0) {
        await tx.userProgressSubject.createMany({
          data: normalizedSubjects.map((subject) => ({
            progressId: savedProgress.id,
            subjectPresetId: subject.subjectPresetId,
            orderIndex: subject.orderIndex,
            code: subject.code,
            name: subject.name,
            units: subject.units,
            yearLevel: subject.yearLevel,
            semester: subject.semester,
            grade: subject.grade,
          })),
        })
      }

      return savedProgress
    })

    return NextResponse.json(progress)
  } catch (error) {
    return handleApiError(error, 'POST /api/progress')
  }
}

export async function GET(req: Request) {
  void req
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const progress = await prisma.userProgress.findFirst({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        programName: true,
        coursePresetId: true,
        updatedAt: true,
        data: true,
      },
    })

    const subjects = progress
      ? await prisma.userProgressSubject.findMany({
          where: { progressId: progress.id },
          orderBy: { orderIndex: 'asc' },
          include: {
            subjectPreset: {
              include: { subject: true },
            },
          },
        })
      : []

    return NextResponse.json({
      progress: progress ? { ...progress, subjects } : null,
    })
  } catch (error) {
    return handleApiError(error, 'GET /api/progress')
  }
}
