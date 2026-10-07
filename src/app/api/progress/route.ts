import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { handleApiError } from '@/lib/errors'
import { progressPayloadSchema } from '@/lib/progress-schema'
import { saveProgress } from '@/lib/save-progress'
import { getPresetById } from '@/lib/curriculums'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    let body: unknown
    try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }
    const parsed = progressPayloadSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid progress', issues: parsed.error.flatten() }, { status: 400 })
    const payload = parsed.data
    if (payload.presetId && !await getPresetById(payload.presetId)) return NextResponse.json({ error: 'Unknown curriculum' }, { status: 400 })
    const { success } = await rateLimit.limit(session.user.id)
    if (!success) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    const userId = session.user.id
    const result = await saveProgress(userId, payload)
    if (!result) return NextResponse.json({ error: 'Progress not found' }, { status: 404 })
    return NextResponse.json(result)
  } catch (error) { return handleApiError(error, 'POST /api/progress') }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const id = new URL(req.url).searchParams.get('progressId')
    const progress = await prisma.userProgress.findFirst({
      where: { userId: session.user.id, ...(id ? { id } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: { subjects: { orderBy: { orderIndex: 'asc' }, include: { subjectPreset: { include: { subject: true } } } } },
    })
    return NextResponse.json({ progress })
  } catch (error) { return handleApiError(error, 'GET /api/progress') }
}
