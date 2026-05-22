import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { handleApiError } from '@/lib/errors'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { getSimulatorBootstrap, serializeScenario } from '@/lib/simulator/server'
import {
  simulatorScenarioDuplicateSchema,
  simulatorScenarioPayloadSchema,
} from '@/lib/simulator/schemas'

const toJsonInput = (value: unknown) => value as Prisma.InputJsonValue

const createScenarioPayload = (payload: ReturnType<typeof simulatorScenarioPayloadSchema.parse>) => ({
  userId: '',
  baseProgressId: payload.baseProgressId ?? null,
  name: payload.name,
  description: payload.description ?? null,
  status: payload.status,
  settings: toJsonInput(payload.settings),
  metadata: toJsonInput(payload.metadata),
  targetPlan: payload.targetPlan ? toJsonInput(payload.targetPlan) : Prisma.JsonNull,
  projections: {
    create: payload.projectedGrades.map((projection) => ({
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
    create: payload.futurePlans.map((plan) => ({
      label: plan.label,
      yearLevel: plan.yearLevel,
      semester: plan.semester,
      status: plan.status,
      payload: toJsonInput(plan),
    })),
  },
})

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const bootstrap = await getSimulatorBootstrap(session.user.id)

    return NextResponse.json({
      baseRecord: bootstrap.baseRecord,
      scenarios: bootstrap.scenarios,
      rules: DEFAULT_SIMULATOR_RULES,
    })
  } catch (error) {
    return handleApiError(error, 'GET /api/qpi-simulator')
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()

    if (body?.sourceScenarioId) {
      const duplicateInput = simulatorScenarioDuplicateSchema.parse(body)
      const source = await prisma.simulationScenario.findFirst({
        where: {
          id: duplicateInput.sourceScenarioId,
          userId: session.user.id,
        },
        include: {
          projections: true,
          plans: true,
        },
      })

      if (!source) {
        return NextResponse.json({ error: 'Scenario not found' }, { status: 404 })
      }

      const created = await prisma.simulationScenario.create({
        data: {
          userId: session.user.id,
          baseProgressId: source.baseProgressId,
          name: duplicateInput.name || `${source.name} Copy`,
          description: source.description,
          status: 'draft',
          settings: toJsonInput(source.settings),
          metadata: toJsonInput(source.metadata),
          targetPlan: source.targetPlan ? toJsonInput(source.targetPlan) : Prisma.JsonNull,
          projections: {
            create: source.projections.map((projection) => ({
              subjectId: projection.subjectId,
              subjectCode: projection.subjectCode,
              subjectName: projection.subjectName,
              grade: projection.grade,
              units: projection.units,
              yearLevel: projection.yearLevel,
              semester: projection.semester,
              attemptGroup: projection.attemptGroup,
              payload: toJsonInput(projection.payload),
            })),
          },
          plans: {
            create: source.plans.map((plan) => ({
              label: plan.label,
              yearLevel: plan.yearLevel,
              semester: plan.semester,
              status: plan.status,
              payload: toJsonInput(plan.payload),
            })),
          },
        },
        include: {
          projections: true,
          plans: true,
        },
      })

      return NextResponse.json({ scenario: serializeScenario(created) })
    }

    const payload = simulatorScenarioPayloadSchema.parse(body)
    const created = await prisma.simulationScenario.create({
      data: {
        ...createScenarioPayload(payload),
        userId: session.user.id,
      },
      include: {
        projections: true,
        plans: true,
      },
    })

    return NextResponse.json({ scenario: serializeScenario(created) })
  } catch (error) {
    return handleApiError(error, 'POST /api/qpi-simulator')
  }
}
