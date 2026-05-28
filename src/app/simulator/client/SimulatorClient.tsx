 'use client'

import type { SimulatorBootstrap } from '@/lib/simulator/types'

import { SimulatorSubjectsPage } from '../SimulatorSubjectsPage'
import { useSimulatorState } from '../hooks/useSimulatorState'

type Props = {
  initialBootstrap: SimulatorBootstrap
  sessionAuthenticated: boolean
  initialScenarioId?: string | null
}

export function SimulatorClient({ initialBootstrap, sessionAuthenticated, initialScenarioId }: Props) {
  const state = useSimulatorState(initialBootstrap, sessionAuthenticated, initialScenarioId)

  return <SimulatorSubjectsPage {...state} />
}
