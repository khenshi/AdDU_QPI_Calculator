import { prisma } from '@/lib/prisma'
import { CurriculumTracker } from './CurriculumTracker'

export const dynamic = 'force-dynamic'

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: { presetId?: string }
}) {
  const { presetId } = await searchParams

  let initialData = null

  if (presetId) {
    const preset = await prisma.coursePreset.findUnique({
      where: { id: presetId },
      include: {
        subjects: {
          include: {
            subject: true // Fetch the details from the Library
          },
          orderBy: [
            { yearLevel: 'asc' },
            { semester: 'asc' }
          ]
        }
      }
    })

    if (preset) {
      initialData = {
        presetId: preset.id,
        programName: preset.programName,
        subjects: preset.subjects.map(s => ({
          id: s.id,
          yearLevel: s.yearLevel,
          semester: s.semester,
          code: s.subject.code,
          name: s.subject.name,
          units: s.subject.units,
          grade: '' as any
        }))
      }
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-background pb-32">
      <CurriculumTracker initialData={initialData} />
    </div>
  )
}
