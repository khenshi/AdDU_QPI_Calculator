 'use client'

import type { SimulatorBootstrap } from '@/lib/simulator/types'

import { SimulatorSubjectsPage } from '../SimulatorSubjectsPage'
import { useSimulatorState } from '../hooks/useSimulatorState'

type Props = {
  initialBootstrap: SimulatorBootstrap
  sessionAuthenticated: boolean
}

export function SimulatorClient({ initialBootstrap, sessionAuthenticated }: Props) {
  const state = useSimulatorState(initialBootstrap, sessionAuthenticated)

  return <SimulatorSubjectsPage {...state} />
}
