import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateQPI, getSemestralHonors, getGraduationHonors, calculateTargetAnalysis, calculateAnnualQPI, suggestGrades } from '../src/lib/academic.ts'

const subject = (grade, code = 'CS 100', units = 3) => ({ id: crypto.randomUUID(), code, name: code, grade, units, yearLevel: 1, semester: 1 })
test('pending grades contribute zero points and units; WP does not', () => {
  for (const grade of ['', 'No Grade']) {
    const metrics = calculateQPI([subject('A'), subject(grade)])
    assert.equal(metrics.qpi, 2)
    assert.equal(metrics.hasFailingGrade, false)
  }
  assert.equal(calculateQPI([subject('A'), subject('WP')]).qpi, 4)
})
test('ASF and NSTP are excluded and failures become warnings', () => {
  const metrics = calculateQPI([subject('A'), subject('F', 'ASF(NSTP)1102'), subject('FD', 'NSTP 100')])
  assert.equal(metrics.totalUnits, 3)
  assert.equal(metrics.qpi, 4)
  assert.equal(metrics.hasFailingGrade, false)
  assert.equal(metrics.hasExcludedFailure, true)
  assert.equal(getSemestralHonors(metrics.qpi, false, metrics.totalUnits), null)
})
test('both retake attempts count and failure remains', () => {
  const metrics = calculateQPI([subject('F'), subject('A')])
  assert.equal(metrics.qpi, 2)
  assert.equal(metrics.hasFailingGrade, true)
  assert.equal(getGraduationHonors(3.9, metrics.hasFailingGrade), null)
})
test('honors use continuous boundaries and minimum units', () => {
  assert.equal(getSemestralHonors(3.695, false, 15), "Dean's List")
  assert.equal(getSemestralHonors(3.7, false, 15), "President's List")
  assert.equal(getSemestralHonors(4, false, 14), null)
  assert.equal(getSemestralHonors(4, true, 15), null)
  assert.equal(getGraduationHonors(3.795), 'Magna cum laude')
  assert.equal(getGraduationHonors(3.595), 'Cum laude')
  assert.equal(getGraduationHonors(3.8), 'Summa cum laude')
})
test('target formulas use exact weighted points and a fixed denominator', () => {
  const metrics = calculateQPI([subject('A'), subject('')])
  const result = calculateTargetAnalysis(metrics, 3.5, 3)
  assert.equal(result.requiredAverage, 3)
  assert.equal(result.bestCaseQpi, 4)
  assert.equal(result.worstCaseQpi, 2)
  assert.equal(result.achievable, true)
  assert.equal(calculateTargetAnalysis(metrics, 4.1, 3).achievable, false)
  const empty = calculateTargetAnalysis(calculateQPI([]), 3.5, 0)
  assert.equal(empty.achievable, false)
  assert.ok(Object.values(empty).every(value => typeof value !== 'number' || Number.isFinite(value)))
})
test('rounding is four decimals and summer belongs to next year', () => {
  assert.equal(calculateQPI([subject('A', 'CS 1', 2), subject('D', 'CS 2', 7)]).qpi, 1.6667)
  assert.equal(calculateAnnualQPI([{ ...subject('A'), semester: 3 }])[2].qpi, 4)
})
test('suggested combinations meet the target using actual units', () => {
  const subjects = [subject('A'), subject('', 'CS 2', 5), subject('No Grade', 'CS 3', 2)]
  const predictions = suggestGrades(calculateQPI(subjects), subjects, 3.5)
  assert.ok(predictions)
  assert.ok(calculateQPI(subjects.map(entry => ({ ...entry, grade: predictions[entry.id] || entry.grade }))).qpi >= 3.5)
  assert.equal(suggestGrades(calculateQPI(subjects), subjects, 4.1), null)
})
