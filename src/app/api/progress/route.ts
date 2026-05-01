import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { handleApiError } from '@/lib/errors'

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

    const progressData = {
      presetId,
      programName,
      subjects
    }

    // Check if user already has a progress record
    const existingProgress = await prisma.userProgress.findFirst({
      where: { userId: session.user.id }
    })

    if (existingProgress) {
      const updated = await prisma.userProgress.update({
        where: { id: existingProgress.id },
        data: {
          coursePresetId: presetId || null,
          data: progressData as any
        }
      })
      return NextResponse.json(updated)
    } else {
      const created = await prisma.userProgress.create({
        data: {
          userId: session.user.id,
          coursePresetId: presetId || null,
          data: progressData as any
        }
      })
      return NextResponse.json(created)
    }
  } catch (error) {
    return handleApiError(error, 'POST /api/progress')
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const progress = await prisma.userProgress.findFirst({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' }
    })

    return NextResponse.json({ progress })
  } catch (error) {
    return handleApiError(error, 'GET /api/progress')
  }
}
