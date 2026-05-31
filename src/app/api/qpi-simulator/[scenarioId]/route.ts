import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { handleApiError } from '@/lib/errors'
import { simulatorScenarioUpdateSchema } from '@/lib/simulator/schemas'
import type { FutureSemesterPlan, SimulationSubjectOverride } from '@/lib/simulator/types'
import { getSimulatorScenarioById } from '@/lib/simulator/server'

const toJsonInput = (value: unknown) => value as Prisma.InputJsonValue

const isSameProjection = (existing: Prisma.SimulationProjectionGetPayload<{}>, next: SimulationSubjectOverride) =>
  existing.subjectCode === (next.code ?? null) &&
  existing.subjectName === (next.name ?? null) &&
  existing.grade === (next.grade ?? null) &&
  existing.units === (next.units ?? null) &&
  existing.yearLevel === (next.yearLevel ?? null) &&
  existing.semester === (next.semester ?? null) &&
  existing.attemptGroup === (next.attemptGroup ?? null) &&
  JSON.stringify(existing.payload) === JSON.stringify(next)

const isSamePlan = (existing: Prisma.SimulationPlanGetPayload<{}>, next: FutureSemesterPlan) =>
  existing.label === next.label &&
  existing.yearLevel === next.yearLevel &&
  existing.semester === next.semester &&
  existing.status === next.status &&
  JSON.stringify(existing.payload) === JSON.stringify(next)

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

    const nextProjectionIds = new Set(nextProjectedGrades.map((projection) => projection.subjectId))
    const nextPlanIds = new Set(nextFuturePlans.map((plan) => plan.id))

    const projectionCreates = nextProjectedGrades.filter((projection) => !existing.projections.some((current) => current.subjectId === projection.subjectId))
    const projectionUpdates = nextProjectedGrades.filter((projection) => {
      const current = existing.projections.find((item) => item.subjectId === projection.subjectId)
      return current ? !isSameProjection(current, projection) : false
    })
    const projectionDeletes = existing.projections.filter((projection) => !nextProjectionIds.has(projection.subjectId))

    const planCreates = nextFuturePlans.filter((plan) => !existing.plans.some((current) => current.id === plan.id))
    const planUpdates = nextFuturePlans.filter((plan) => {
      const current = existing.plans.find((item) => item.id === plan.id)
      return current ? !isSamePlan(current, plan) : false
    })
    const planDeletes = existing.plans.filter((plan) => !nextPlanIds.has(plan.id))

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
      },
    })

    await prisma.$transaction([
      ...(projectionCreates.length
        ? [
            prisma.simulationProjection.createMany({
              data: projectionCreates.map((projection) => ({
                scenarioId,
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
            }),
          ]
        : []),
      ...(projectionUpdates.length
        ? projectionUpdates.map((projection) =>
            prisma.simulationProjection.updateMany({
              where: { scenarioId, subjectId: projection.subjectId },
              data: {
                subjectCode: projection.code ?? null,
                subjectName: projection.name ?? null,
                grade: projection.grade ?? null,
                units: projection.units ?? null,
                yearLevel: projection.yearLevel ?? null,
                semester: projection.semester ?? null,
                attemptGroup: projection.attemptGroup ?? null,
                payload: toJsonInput(projection),
              },
            })
          )
        : []),
      ...(projectionDeletes.length
        ? [
            prisma.simulationProjection.deleteMany({
              where: {
                scenarioId,
                subjectId: { in: projectionDeletes.map((projection) => projection.subjectId) },
              },
            }),
          ]
        : []),
      ...(planCreates.length
        ? [
            prisma.simulationPlan.createMany({
              data: planCreates.map((plan) => ({
                id: plan.id,
                scenarioId,
                label: plan.label,
                yearLevel: plan.yearLevel,
                semester: plan.semester,
                status: plan.status,
                payload: toJsonInput(plan),
              })),
            }),
          ]
        : []),
      ...(planUpdates.length
        ? planUpdates.map((plan) =>
            prisma.simulationPlan.updateMany({
              where: { id: plan.id, scenarioId },
              data: {
                label: plan.label,
                yearLevel: plan.yearLevel,
                semester: plan.semester,
                status: plan.status,
                payload: toJsonInput(plan),
              },
            })
          )
        : []),
      ...(planDeletes.length
        ? [
            prisma.simulationPlan.deleteMany({
              where: {
                scenarioId,
                id: { in: planDeletes.map((plan) => plan.id) },
              },
            }),
          ]
        : []),
    ])

    return NextResponse.json({
      scenario: {
        id: updated.id,
        userId: updated.userId,
        baseProgressId: updated.baseProgressId,
        name: updated.name,
        description: updated.description,
        status: updated.status as 'draft' | 'saved' | 'archived',
        settings: updated.settings,
        metadata: updated.metadata,
        projectedGrades: nextProjectedGrades,
        futurePlans: nextFuturePlans,
        targetPlan: updated.targetPlan,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    })
  } catch (error) {
    return handleApiError(error, 'PATCH /api/qpi-simulator/[scenarioId]')
  }
}

export async function GET(_req: Request, context: { params: Promise<{ scenarioId: string }> }) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { scenarioId } = await context.params
    const scenario = await getSimulatorScenarioById(session.user.id, scenarioId)

    if (!scenario) {
      return NextResponse.json({ error: 'Scenario not found' }, { status: 404 })
    }

    return NextResponse.json({ scenario })
  } catch (error) {
    return handleApiError(error, 'GET /api/qpi-simulator/[scenarioId]')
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
