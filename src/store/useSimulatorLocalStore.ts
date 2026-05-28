import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_SIMULATOR_RULES } from '@/lib/simulator/constants'
import type { SimulatorRules, SimulatorScenarioDto } from '@/lib/simulator/types'

type SimulatorLocalSnapshot = {
  scenarios: SimulatorScenarioDto[]
  activeScenarioId: string
  rules: SimulatorRules
}

type SimulatorLocalState = SimulatorLocalSnapshot & {
  hasHydrated: boolean
  setHasHydrated: (hasHydrated: boolean) => void
  setSnapshot: (snapshot: SimulatorLocalSnapshot) => void
  reset: () => void
}

const initialSnapshot: SimulatorLocalSnapshot = {
  scenarios: [],
  activeScenarioId: '',
  rules: DEFAULT_SIMULATOR_RULES,
}

export const useSimulatorLocalStore = create<SimulatorLocalState>()(
  persist(
    (set) => ({
      ...initialSnapshot,
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setSnapshot: (snapshot) => set(snapshot),
      reset: () => set({ ...initialSnapshot }),
    }),
    {
      name: 'qpi-simulator-local-scenarios',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        scenarios: state.scenarios,
        activeScenarioId: state.activeScenarioId,
        rules: state.rules,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)

export type { SimulatorLocalSnapshot }