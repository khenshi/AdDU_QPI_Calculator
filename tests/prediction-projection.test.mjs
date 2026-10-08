import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(specifier, context, next) {
  if (specifier === './academic' && context.parentURL?.endsWith('/prediction-projection.ts')) return next('./academic.ts', context)
  return next(specifier, context)
} })
const { getPredictionProjection } = await import('../src/lib/prediction-projection.ts')
const { calculateQPI, suggestGrades } = await import('../src/lib/academic.ts')
const subject = (id, grade, units = 3, code = 'CS 1') => ({ id, grade, units, code, name: code, yearLevel: 1, semester: 1 })

test('live projection matches the unchanged QPI engine for every grade', () => {
  const subjects = [subject('graded', 'A'), subject('pending', ''), subject('waiting', 'No Grade'), subject('excluded', 'F', 3, 'ASF 1000'), subject('withdrawn', 'WP')]
  const before = structuredClone(subjects)
  for (const grade of ['A', 'B+', 'B', 'C+', 'C', 'D', 'F', 'FD']) {
    const result = getPredictionProjection(calculateQPI(subjects), subjects, { pending: grade }, 3.5)
    assert.equal(result.projectedQpi, calculateQPI(subjects.map(entry => entry.id === 'pending' ? { ...entry, grade } : entry)).qpi)
    assert.equal(result.assigned, 1)
    assert.equal(result.remaining, 1)
    assert.equal(result.total, 2)
  }
  assert.deepEqual(subjects, before)
})

test('suggest, clear, and partial predictions retain correct ceilings and status', () => {
  const subjects = [subject('graded', 'A'), subject('pending', ''), subject('waiting', 'No Grade')]
  const current = calculateQPI(subjects)
  const suggested = suggestGrades(current, subjects, 3.5)
  const complete = getPredictionProjection(current, subjects, suggested, 3.5)
  assert.equal(complete.reached, true)
  assert.equal(complete.remaining, 0)
  assert.equal(complete.highestPossibleQpi, complete.projectedQpi)
  const cleared = getPredictionProjection(current, subjects, {}, 3.5)
  assert.equal(cleared.projectedQpi, current.qpi)
  assert.equal(cleared.assigned, 0)
  assert.equal(cleared.highestPossibleQpi, 4)
  assert.equal(getPredictionProjection(current, subjects, { pending: 'F' }, 3.5).possible, false)
  const empty = getPredictionProjection(calculateQPI([]), [], {}, 0)
  assert.equal(empty.reached, false)
  assert.equal(empty.possible, false)
  assert.ok(Object.values(empty).every(value => typeof value !== 'number' || Number.isFinite(value)))
})
