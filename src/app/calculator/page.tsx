import { getPresetById } from '@/lib/curriculums'
import { CurriculumTracker } from './CurriculumTracker'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import type { Grade } from '@/store/useCurriculumStore'
import type { CurriculumTrackerInitialData, CurriculumTrackerSubject } from './CurriculumTracker'

type LegacyProgressData = {
  programName?: string
  subjects?: Array<{
    id: string
    subjectPresetId?: string | null
    yearLevel?: number
    semester?: number
    code?: string
    name?: string
    units?: number
    grade?: Grade | ''
  }>
}

export const dynamic = 'force-dynamic'

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ presetId?: string; new?: string }>
}) {
  const { presetId, new: isNew } = await searchParams
  const [session, preset] = await Promise.all([
    getServerSession(authOptions),
    isNew === 'true' || !presetId ? Promise.resolve(null) : getPresetById(presetId),
  ])

  let initialData: CurriculumTrackerInitialData | null = null

  const normalizeSubject = (
    subject: {
      id: string
      subjectPresetId?: string | null
      yearLevel?: number
      semester?: number
      code?: string
      name?: string
      units?: number
      grade?: Grade | ''
    }
  ): CurriculumTrackerSubject => ({
    id: subject.id,
    subjectPresetId: subject.subjectPresetId ?? null,
    yearLevel: subject.yearLevel ?? 1,
    semester: subject.semester ?? 1,
    code: subject.code,
    name: subject.name || 'Subject',
    units: subject.units ?? 0,
    grade: subject.grade ?? '',
  })

  const resolvePresetSubjectLinks = async (programName: string, yearVersion: string) => {
    const coursePreset = await prisma.coursePreset.findFirst({
      where: {
        programName,
        yearVersion,
      },
      include: {
        subjects: {
          include: {
            subject: true,
          },
        },
      },
    })

    if (!coursePreset) return new Map<string, { subjectPresetId: string; code: string; name: string; units: number; yearLevel: number; semester: number }>()

    const links = new Map<string, { subjectPresetId: string; code: string; name: string; units: number; yearLevel: number; semester: number }>()

    coursePreset.subjects.forEach((entry) => {
      links.set(`${entry.yearLevel}-${entry.semester}-${entry.subject.code}`, {
        subjectPresetId: entry.id,
        code: entry.subject.code,
        name: entry.subject.name,
        units: entry.subject.units,
        yearLevel: entry.yearLevel,
        semester: entry.semester,
      })
    })

    return links
  }

  // If "new=true" is passed, we force a clean slate for a custom program
  if (isNew === 'true') {
    initialData = {
      presetId: null,
      programName: '',
      subjects: []
    }
  } else if (presetId) {
    // 1. Try to find saved progress first if logged in
    if (session?.user?.id) {
      const savedProgress = await prisma.userProgress.findFirst({
        where: { 
          userId: session.user.id,
          coursePresetId: presetId
        },
        orderBy: { updatedAt: 'desc' },
      })

      const savedSubjects = savedProgress
        ? await prisma.userProgressSubject.findMany({
            where: { progressId: savedProgress.id },
            orderBy: { orderIndex: 'asc' },
            include: {
              subjectPreset: {
                include: {
                  subject: true,
                },
              },
            },
          })
        : []

      if (savedProgress) {
        const legacyProgress = savedProgress.data as LegacyProgressData | null
        initialData = {
          presetId: savedProgress.coursePresetId,
          programName: savedProgress.programName || legacyProgress?.programName || '',
          subjects: savedSubjects.length > 0
            ? savedSubjects.map((subject) => {
                const linked = subject.subjectPreset?.subject
                return {
                  id: subject.id,
                  subjectPresetId: subject.subjectPresetId || null,
                  yearLevel: subject.yearLevel ?? subject.subjectPreset?.yearLevel ?? 1,
                  semester: subject.semester ?? subject.subjectPreset?.semester ?? 1,
                  code: subject.code ?? linked?.code ?? undefined,
                  name: subject.name ?? linked?.name ?? 'Subject',
                  units: subject.units ?? linked?.units ?? 0,
                  grade: subject.grade as Grade | '',
                    } satisfies CurriculumTrackerSubject
              })
            : legacyProgress?.subjects?.map(normalizeSubject) || []
        }
      }
    }

    // 2. Fallback to default preset if no saved progress or not logged in
    if (!initialData) {
      if (preset) {
        const presetLinks = await resolvePresetSubjectLinks(preset.programName, preset.yearVersion)
        initialData = {
          presetId: preset.id,
          programName: preset.programName,
          subjects: preset.subjects.map((s, index) => {
            const link = presetLinks.get(`${s.yearLevel}-${s.semester}-${s.code}`)
            const yearLevel = Number(s.yearLevel) || 1
            const semester = Number(s.semester) || 1
            const code = String(s.code || '')
            const name = String(s.name || 'Subject')
            const units = Number(s.units) || 0
            return {
              id: link?.subjectPresetId || `${preset.id}-${index}`,
              subjectPresetId: link?.subjectPresetId || null,
              yearLevel,
              semester,
              code,
              name,
              units,
              grade: '' as Grade | '',
            } satisfies CurriculumTrackerSubject
          })
        }
      }
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-background pb-32">
      <CurriculumTracker initialData={initialData} />
    </div>
  )
}
