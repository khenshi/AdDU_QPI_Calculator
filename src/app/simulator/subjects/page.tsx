import { loadSimulatorBootstrap } from '../bootstrap'
import { SimulatorClient } from '../SimulatorClient'

export const dynamic = 'force-dynamic'

export default async function SimulatorSubjectsPage() {
  const { initialBootstrap, sessionAuthenticated } = await loadSimulatorBootstrap()

  return <SimulatorClient initialBootstrap={initialBootstrap} sessionAuthenticated={sessionAuthenticated} mode="subjects" />
}