import { loadSimulatorBootstrap } from '../utils/bootstrap'
import { SimulatorClient } from '../client/SimulatorClient'

export const dynamic = 'force-dynamic'

export default async function SimulatorSubjectsPage() {
  const { initialBootstrap, sessionAuthenticated } = await loadSimulatorBootstrap()

  return <SimulatorClient initialBootstrap={initialBootstrap} sessionAuthenticated={sessionAuthenticated} mode="subjects" />
}