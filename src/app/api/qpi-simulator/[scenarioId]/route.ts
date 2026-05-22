import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { handleApiError } from '@/lib/errors'
import { simulatorScenarioUpdateSchema } from '@/lib/simulator/schemas'
import { serializeScenario } from '@/lib/simulator/server'
import type { FutureSemesterPlan, SimulationSubjectOverride } from '@/lib/simulator/types'

const toJsonInput = (value: unknown) => value as Prisma.InputJsonValue

export async function PATCH(req: Request, context: { params: Promise<{ scenarioId: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { scenarioId } = await context.params
    const body = await req.json()
    const payload = simulatorScenarioUpdateSchema.parse({ ...body, id: scenarioId })

    const existing = await prisma.simulationScenario.findFirst({
      where: {
        id: scenarioId,
        userId: session.user.id,
      },
      include: {
        projections: true,
        plans: true,
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 })
    }

    const nextProjectedGrades = (payload.projectedGrades ?? existing.projections.map((projection) => projection.payload)) as unknown as SimulationSubjectOverride[]
    const nextFuturePlans = (payload.futurePlans ?? existing.plans.map((plan) => plan.payload)) as unknown as FutureSemesterPlan[]

    const updated = await prisma.simulationScenario.update({
      where: { id: scenarioId },
      data: {
        name: payload.name ?? existing.name,
        description: payload.description === undefined ? existing.description : payload.description,
        status: payload.status ?? existing.status,
        settings: toJsonInput(payload.settings ?? existing.settings),
        metadata: toJsonInput(payload.metadata ?? existing.metadata),
        targetPlan:
          payload.targetPlan === undefined
            ? existing.targetPlan ?? Prisma.JsonNull
            : payload.targetPlan
              ? toJsonInput(payload.targetPlan)
              : Prisma.JsonNull,
        baseProgressId: payload.baseProgressId ?? existing.baseProgressId,
        projections: {
          deleteMany: {},
          create: nextProjectedGrades.map((projection) => ({
            subjectId: projection.subjectId,
            subjectCode: projection.code ?? null,
            subjectName: projection.name ?? null,
            grade: projection.grade ?? null,
            units: projection.units ?? null,
            yearLevel: projection.yearLevel ?? null,
            semester: projection.semester ?? null,
            attemptGroup: projection.attemptGroup ?? null,
            payload: toJsonInput(projection),
          })),
        },
        plans: {
          deleteMany: {},
          create: nextFuturePlans.map((plan) => ({
            label: plan.label,
            yearLevel: plan.yearLevel,
            semester: plan.semester,
            status: plan.status,
            payload: toJsonInput(plan),
          })),
        },
      },
      include: {
        projections: true,
        plans: true,
      },
    })

    return NextResponse.json({ scenario: serializeScenario(updated) })
  } catch (error) {
    return handleApiError(error, 'PATCH /api/qpi-simulator/[scenarioId]')
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ scenarioId: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { scenarioId } = await context.params

    const existing = await prisma.simulationScenario.findFirst({
      where: {
        id: scenarioId,
        userId: session.user.id,
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 })
    }

    await prisma.simulationScenario.delete({
      where: { id: scenarioId },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleApiError(error, 'DELETE /api/qpi-simulator/[scenarioId]')
  }
}
