import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'
import { getAllPresets } from '../src/lib/curriculums.ts'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })
async function main() {
  const presets = await getAllPresets()
  for (const preset of presets) {
    await prisma.$transaction(async tx => {
      const existing = await tx.coursePreset.findFirst({ where: { OR: [{ presetKey: preset.id }, { programName: preset.programName, yearVersion: preset.yearVersion }] } })
      const values = { presetKey: preset.id, programName: preset.programName, yearVersion: preset.yearVersion }
      const course = existing ? await tx.coursePreset.update({ where: { id: existing.id }, data: values }) : await tx.coursePreset.create({ data: values })
      for (const item of preset.subjects) {
        const subject = await tx.subject.upsert({ where: { code: item.code }, update: { name: String(item.name), units: Number(item.units) }, create: { code: item.code, name: String(item.name), units: Number(item.units) } })
        const yearLevel = Number(item.yearLevel) || 1
        const semester = Number(item.semester) || 1
        const link = await tx.subjectPreset.findFirst({ where: { coursePresetId: course.id, subjectId: subject.id, yearLevel, semester } })
        if (!link) await tx.subjectPreset.create({ data: { coursePresetId: course.id, subjectId: subject.id, yearLevel, semester } })
      }
    }, { timeout: 60000 })
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => prisma.$disconnect())
