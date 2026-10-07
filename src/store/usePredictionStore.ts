import { create } from 'zustand'
import type { Grade } from '@/lib/academic'

export type PredictionScope = 'semestral' | 'yearly' | 'cumulative'
type Predictions = Record<string, Grade | ''>
type PredictionState = {
  targetScope: PredictionScope
  activeYear: number
  activeSem: number
  targetInput: string
  selectedPreset: string
  drafts: Record<string, Predictions>
  setView: (view: Partial<Pick<PredictionState, 'targetScope' | 'activeYear' | 'activeSem' | 'targetInput' | 'selectedPreset'>>) => void
  setPredictions: (key: string, predictions: Predictions) => void
}

export const usePredictionStore = create<PredictionState>()(set => ({
  targetScope: 'cumulative', activeYear: 1, activeSem: 1, targetInput: '3.5', selectedPreset: '', drafts: {},
  setView: view => set(view),
  setPredictions: (key, predictions) => set(state => ({ drafts: { ...state.drafts, [key]: predictions } })),
}))
