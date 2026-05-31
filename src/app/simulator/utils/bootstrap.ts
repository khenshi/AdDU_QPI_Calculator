import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getSimulatorBootstrap } from '@/lib/simulator/server'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { SimulatorBootstrap } from '@/lib/simulator/types'

export async function loadSimulatorBootstrap(scenarioId?: string | null): Promise<{ initialBootstrap: SimulatorBootstrap; sessionAuthenticated: boolean }> {
  const session = await getServerSession(authOptions)

  let initialBootstrap: SimulatorBootstrap = {
    baseRecord: null,
    scenarios: [],
    rules: DEFAULT_SIMULATOR_RULES,
  }

  if (session?.user?.id) {
    const data = await getSimulatorBootstrap(session.user.id, scenarioId)
    initialBootstrap = {
      baseRecord: data.baseRecord,
      scenarios: data.scenarios,
      rules: DEFAULT_SIMULATOR_RULES,
    }
  }

  return {
    initialBootstrap,
    sessionAuthenticated: Boolean(session?.user?.id),
  }
}
