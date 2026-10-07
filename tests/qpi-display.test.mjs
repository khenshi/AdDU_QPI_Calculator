import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatQpi } from '../src/lib/qpi-display.ts'

test('QPI displays truncate to two decimals without rounding up', () => {
  for (const [value, display] of [[3.695, '3.69'], [3.9999, '3.99'], [3.7, '3.70'], [1.13, '1.13'], [0, '0.00'], [4, '4.00'], [1e-7, '0.00']]) {
    assert.equal(formatQpi(value), display)
  }
})
