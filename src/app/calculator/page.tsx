import { getPresetById } from '@/lib/curriculums'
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

  return (
    <div className="flex-1 flex flex-col bg-background pb-32">
      <CurriculumTracker initialData={initialData} />
    </div>
  )
}
