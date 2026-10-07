import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { spawnSync } from 'node:child_process'

const databaseUrl = process.env.TEST_DATABASE_URL
test('repeated saves, owner isolation, and reseeding preserve data', { skip: !databaseUrl }, async () => {
  const url = new URL(databaseUrl)
  assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname) && url.pathname === '/qpi_test', 'Only the disposable qpi_test database is allowed')
  process.env.DATABASE_URL = databaseUrl
  registerHooks({ resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.includes('/src/lib/') && !/\.[a-z]+$/.test(specifier)) return nextResolve(specifier + '.ts', context)
    return nextResolve(specifier, context)
  } })
  const { saveProgress } = await import('../src/lib/save-progress.ts')
  const { prisma } = await import('../src/lib/prisma.ts')
  const user = await prisma.user.create({ data: { email: `test-${crypto.randomUUID()}@example.test` } })
  const other = await prisma.user.create({ data: { email: `other-${crypto.randomUUID()}@example.test` } })
  const subject = { id: 'attempt-1', code: 'CS 1130', name: 'Custom override', units: 0, yearLevel: 1, semester: 1, grade: 'F' }
  const payload = { presetId: 'bscs', programName: 'Test progress', subjects: [subject, { ...subject, id: 'attempt-2', grade: 'A' }] }
  try {
    const seed = () => {
      const result = spawnSync(process.execPath, ['scripts/seed.ts'], { cwd: process.cwd(), env: { ...process.env, DATABASE_URL: databaseUrl }, encoding: 'utf8', timeout: 120000 })
      assert.equal(result.status, 0, result.stderr)
    }
    seed()
    const progress = await saveProgress(user.id, payload)
    const rows = await prisma.userProgressSubject.findMany({ where: { progressId: progress.id }, orderBy: { orderIndex: 'asc' } })
    assert.equal(rows.length, 2)
    await saveProgress(user.id, { ...payload, progressId: progress.id, subjects: [payload.subjects[1], { ...subject, grade: 'B' }] })
    const updated = await prisma.userProgressSubject.findMany({ where: { progressId: progress.id } })
    assert.deepEqual(updated.map(row => row.id).sort(), rows.map(row => row.id).sort())
    assert.equal(await saveProgress(other.id, { ...payload, progressId: progress.id }), null)
    const catalogIds = (await prisma.subjectPreset.findMany()).map(row => row.id).sort()
    seed()
    assert.deepEqual((await prisma.subjectPreset.findMany()).map(row => row.id).sort(), catalogIds)
    const afterSeed = await prisma.userProgressSubject.findMany({ where: { progressId: progress.id } })
    assert.deepEqual(afterSeed.map(row => row.id).sort(), rows.map(row => row.id).sort())
    assert.ok(afterSeed.every(row => row.name === 'Custom override' && row.units === 0 && row.subjectPresetId))
    await saveProgress(user.id, { ...payload, progressId: progress.id, subjects: [payload.subjects[0]] })
    assert.equal(await prisma.userProgressSubject.count({ where: { progressId: progress.id } }), 1)
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: [user.id, other.id] } } })
    await prisma.$disconnect()
  }
})
