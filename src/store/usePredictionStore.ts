import { create } from 'zustand'
import type { Grade } from '@/lib/academic'

export type PredictionScope = 'semestral' | 'yearly' | 'cumulative'
export type PredictionStage = 'goal' | 'grades'
type Predictions = Record<string, Grade | ''>
type PredictionState = {
  stage: PredictionStage
  targetScope: PredictionScope
  activeYear: number
  activeSem: number
  targetInput: string
  selectedPreset: string
  drafts: Record<string, Predictions>
  setView: (view: Partial<Pick<PredictionState, 'stage' | 'targetScope' | 'activeYear' | 'activeSem' | 'targetInput' | 'selectedPreset'>>) => void
  setPredictions: (key: string, predictions: Predictions) => void
}

export const usePredictionStore = create<PredictionState>()(set => ({
  stage: 'goal', targetScope: 'cumulative', activeYear: 1, activeSem: 1, targetInput: '3.5', selectedPreset: '', drafts: {},
  setView: view => set(view),
  setPredictions: (key, predictions) => set(state => ({ drafts: { ...state.drafts, [key]: predictions } })),
}))
