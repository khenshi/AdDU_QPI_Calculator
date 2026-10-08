import { getPresetById } from '@/lib/curriculums'
import { CurriculumTracker, type CurriculumTrackerInitialData } from './CurriculumTracker'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { normalizeSubjects, type RawProgressSubject } from '@/lib/progress'

export const dynamic = 'force-dynamic'

export default async function CalculatorPage({ searchParams }: { searchParams: Promise<{ presetId?: string; progressId?: string; new?: string; local?: string }> }) {
  const params = await searchParams
  const session = await getServerSession(authOptions)
  let initialData: CurriculumTrackerInitialData | null = null
  if (params.new !== 'true' && params.local !== 'true' && session?.user.id) {
    const saved = await prisma.userProgress.findFirst({
      where: { userId: session.user.id, ...(params.progressId ? { id: params.progressId } : params.presetId ? { coursePresetId: params.presetId } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: { subjects: { orderBy: { orderIndex: 'asc' }, include: { subjectPreset: { include: { subject: true } } } } },
    })
    if (saved) {
      const legacy = saved.data as { subjects?: RawProgressSubject[]; programName?: string } | null
      initialData = { progressId: saved.id, ownerId: session.user.id, source: 'cloud', presetId: saved.coursePresetId, programName: saved.programName || legacy?.programName || '', subjects: normalizeSubjects((saved.subjects.length ? saved.subjects : legacy?.subjects || []) as RawProgressSubject[]) }
    } else if (params.progressId) return <p className="p-8">Saved progress could not be found.</p>
  }
  if (!initialData && params.presetId && params.new !== 'true') {
    const preset = await getPresetById(params.presetId)
    if (preset) initialData = { presetId: preset.id, programName: preset.programName, source: 'preset', subjects: preset.subjects.map((subject, index) => ({ id: `${preset.id}-${index}`, subjectPresetId: null, code: subject.code, name: String(subject.name || 'Subject'), units: Number(subject.units) || 0, yearLevel: Number(subject.yearLevel) || 1, semester: Number(subject.semester) || 1, grade: '' })) }
  }
  return <div className="flex-1 flex flex-col bg-background pb-32 font-sans"><CurriculumTracker initialData={initialData} /></div>
}
