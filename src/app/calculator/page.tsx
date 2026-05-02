import { getPresetById } from '@/lib/curriculums'
import { CurriculumTracker } from './CurriculumTracker'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: { presetId?: string; new?: string }
}) {
  const { presetId, new: isNew } = await searchParams
  const session = await getServerSession(authOptions)

  let initialData = null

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
        orderBy: { updatedAt: 'desc' }
      })

      if (savedProgress) {
        const data = savedProgress.data as any
        initialData = {
          presetId: savedProgress.coursePresetId,
          programName: data.programName,
          subjects: data.subjects
        }
      }
    }

    // 2. Fallback to default preset if no saved progress or not logged in
    if (!initialData) {
      const preset = await getPresetById(presetId)

      if (preset) {
        initialData = {
          presetId: preset.id,
          programName: preset.programName,
          subjects: preset.subjects.map((s, index) => ({
            id: `${preset.id}-${index}`, // Unique ID for state
            yearLevel: s.yearLevel,
            semester: s.semester,
            code: s.code,
            name: s.name,
            units: s.units,
            grade: '' as any
          }))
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
