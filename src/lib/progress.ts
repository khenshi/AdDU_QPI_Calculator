import type { AcademicSubject, Grade } from './academic'

export type RawProgressSubject = Partial<AcademicSubject> & {
  subjectPreset?: { yearLevel: number; semester: number; subject: { code: string; name: string; units: number } } | null
}
export function normalizeSubjects(subjects: RawProgressSubject[]): AcademicSubject[] {
  return subjects.map((subject, index) => ({
    id: subject.id || `subject-${index}`,
    subjectPresetId: subject.subjectPresetId ?? null,
    code: subject.code ?? subject.subjectPreset?.subject.code ?? '',
    name: subject.name ?? subject.subjectPreset?.subject.name ?? 'Subject',
    units: subject.units ?? subject.subjectPreset?.subject.units ?? 0,
    grade: (subject.grade || '') as Grade,
    yearLevel: subject.yearLevel ?? subject.subjectPreset?.yearLevel ?? 1,
    semester: subject.semester ?? subject.subjectPreset?.semester ?? 1,
  }))
}
export function progressFingerprint(record: { presetId: string | null; programName: string; subjects: AcademicSubject[] }) {
  return JSON.stringify({ presetId: record.presetId, programName: record.programName, subjects: record.subjects.map(({ code, name, units, grade, yearLevel, semester }) => ({ code: code || '', name, units, grade, yearLevel, semester })) })
}
