import { loadSimulatorBootstrap } from './utils/bootstrap'
import { SimulatorClient } from './client/SimulatorClient'

export const dynamic = 'force-dynamic'

export default async function SimulatorPage({
  searchParams,
}: {
  searchParams: Promise<{ scenarioId?: string }>
}) {
  const { scenarioId } = await searchParams
  const { initialBootstrap, sessionAuthenticated } = await loadSimulatorBootstrap()

  return <SimulatorClient initialBootstrap={initialBootstrap} sessionAuthenticated={sessionAuthenticated} initialScenarioId={scenarioId} />
}
