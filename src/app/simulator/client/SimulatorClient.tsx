 'use client'

import type { SimulatorBootstrap } from '@/lib/simulator/types'

import { SimulatorAnalyticsPage } from '../SimulatorAnalyticsPage'
import { SimulatorSubjectsPage } from '../SimulatorSubjectsPage'
import { useSimulatorState } from '../hooks/useSimulatorState'

type Props = {
  initialBootstrap: SimulatorBootstrap
  sessionAuthenticated: boolean
  mode?: 'analytics' | 'subjects'
}

export function SimulatorClient({ initialBootstrap, sessionAuthenticated, mode = 'analytics' }: Props) {
  const state = useSimulatorState(initialBootstrap, sessionAuthenticated, mode)

  return <>{mode === 'subjects' ? <SimulatorSubjectsPage {...state} /> : <SimulatorAnalyticsPage {...state} />}</>
}
