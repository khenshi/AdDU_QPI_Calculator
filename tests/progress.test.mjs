import { test } from 'node:test'
import assert from 'node:assert/strict'
import { progressPayloadSchema } from '../src/lib/progress-schema.ts'
import { progressFingerprint, normalizeSubjects } from '../src/lib/progress.ts'

const subject = { id: 'one', code: 'CS 1', name: 'Subject', units: 0, yearLevel: 1, semester: 1, grade: '' }
const record = { presetId: null, programName: 'Custom', subjects: [subject] }
test('progress rejects invalid records before mutation', () => {
  assert.equal(progressPayloadSchema.safeParse(record).success, true)
  for (const patch of [{ units: -1 }, { units: Infinity }, { grade: 'Z' }, { semester: 4 }, { yearLevel: 0 }]) assert.equal(progressPayloadSchema.safeParse({ ...record, subjects: [{ ...subject, ...patch }] }).success, false)
  assert.equal(progressPayloadSchema.safeParse({ ...record, subjects: [subject, subject] }).success, false)
  assert.equal(progressPayloadSchema.safeParse({ ...record, presetId: '../subjects' }).success, false)
})
test('equivalent local and cloud data do not conflict over generated identities', () => {
  assert.equal(progressFingerprint(record), progressFingerprint({ ...record, subjects: [{ ...subject, id: 'database-id' }] }))
  assert.notEqual(progressFingerprint(record), progressFingerprint({ ...record, subjects: [{ ...subject, grade: 'A' }] }))
})
test('normalization preserves explicit zero units and fills legacy catalog fields', () => {
  const normalized = normalizeSubjects([{ ...subject, subjectPreset: { yearLevel: 2, semester: 2, subject: { code: 'CS 2', name: 'Catalog', units: 3 } } }])
  assert.equal(normalized[0].units, 0)
  assert.equal(normalized[0].name, 'Subject')
})
