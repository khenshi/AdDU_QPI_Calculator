import { test } from 'node:test'
import assert from 'node:assert/strict'
import { usePredictionStore } from '../src/store/usePredictionStore.ts'
import { calculateQPI } from '../src/lib/academic.ts'

test('prediction drafts retain scope and targets independently of recorded grades', () => {
  const subjects = [{ id: 'pending', name: 'Course', code: 'CS 1', grade: '', units: 3, yearLevel: 1, semester: 1 }]
  const before = structuredClone(subjects)
  const store = usePredictionStore.getState()
  store.setView({ targetScope: 'semestral', activeYear: 2, activeSem: 3, targetInput: '3.70' })
  store.setPredictions('record-1:semester', { pending: 'A' })
  store.setPredictions('record-1:cumulative', { pending: 'B+' })
  const resumed = usePredictionStore.getState()
  assert.equal(resumed.targetInput, '3.70')
  assert.equal(resumed.activeSem, 3)
  assert.equal(resumed.drafts['record-1:semester'].pending, 'A')
  assert.equal(resumed.drafts['record-1:cumulative'].pending, 'B+')
  assert.deepEqual(subjects, before)
  assert.equal(calculateQPI(subjects).qpi, 0)
  store.setView({ stage: 'grades' })
  assert.equal(usePredictionStore.getState().stage, 'grades')
  store.setView({ stage: 'grades' })
  assert.equal(usePredictionStore.getState().stage, 'grades')
  assert.equal(usePredictionStore.getState().drafts['record-1:semester'].pending, 'A')
  assert.equal(usePredictionStore.getState().targetInput, '3.70')
})
