import { getServerSession } from 'next-auth'
import { authOptions } from '../api/auth/[...nextauth]/route'
import { getSimulatorBootstrap } from '@/lib/simulator/server'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import { SimulatorClient } from './SimulatorClient'
import type { SimulatorBootstrap } from '@/lib/simulator/types'

export const dynamic = 'force-dynamic'

export default async function SimulatorPage() {
  const session = await getServerSession(authOptions)

  let bootstrap: SimulatorBootstrap = {
    baseRecord: null,
    scenarios: [],
    rules: DEFAULT_SIMULATOR_RULES,
  }

  if (session?.user?.id) {
    const data = await getSimulatorBootstrap(session.user.id)
    bootstrap = {
      baseRecord: data.baseRecord,
      scenarios: data.scenarios,
      rules: DEFAULT_SIMULATOR_RULES,
    }
  }

  return <SimulatorClient initialBootstrap={bootstrap} sessionAuthenticated={Boolean(session?.user?.id)} />
}
