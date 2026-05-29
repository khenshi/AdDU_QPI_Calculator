// @ts-nocheck
import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ 
  connectionString: connectionString + (connectionString?.includes('?') ? '&' : '?') + 'sslmode=verify-full',
  ssl: { rejectUnauthorized: false } 
})
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

const normalizeSemester = (value: unknown) => {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower.includes('summer')) return 3
    if (lower.includes('1')) return 1
    if (lower.includes('2')) return 2
  }
  return 1
}

async function main() {
  console.log('🌱 Starting Dynamic Database Seed...')

  const scriptDir = path.dirname(fileURLToPath(import.meta.url))
  const dataDir = path.join(scriptDir, '..', 'src', 'data', 'curriculums')
  const subjectsFile = path.join(scriptDir, '..', 'src', 'data', 'subjects.json')

  const subjectsMaster = fs.existsSync(subjectsFile)
    ? JSON.parse(fs.readFileSync(subjectsFile, 'utf8')) as Record<string, { name: string; units: number }>
    : {}
  
  if (!fs.existsSync(dataDir)) {
    console.error('❌ Data directory not found at:', dataDir)
    return
  }

  const files = fs.readdirSync(dataDir).filter(file => file.endsWith('.json'))
  
  console.log(`📂 Found ${files.length} curriculum files.`)

  for (const file of files) {
    const filePath = path.join(dataDir, file)
    const content = fs.readFileSync(filePath, 'utf-8')
    const curriculum = JSON.parse(content)
    const presetKey = file.replace('.json', '')

    console.log(`📦 Seeding: ${curriculum.programName} (${curriculum.yearVersion})...`)

    const existingCourse = await prisma.coursePreset.findFirst({
      where: {
        OR: [
          { presetKey },
          {
            programName: curriculum.programName,
            yearVersion: curriculum.yearVersion,
          },
        ],
      },
    })

    const course = existingCourse
      ? await prisma.coursePreset.update({
          where: { id: existingCourse.id },
          data: {
            presetKey,
            programName: curriculum.programName,
            yearVersion: curriculum.yearVersion,
          },
        })
      : await prisma.coursePreset.create({
          data: {
            presetKey,
            programName: curriculum.programName,
            yearVersion: curriculum.yearVersion,
          },
        })

    await prisma.subjectPreset.deleteMany({
      where: { coursePresetId: course.id },
    })

    for (const item of curriculum.subjects) {
      const details = subjectsMaster[item.code] || { name: item.name || 'Unknown Subject', units: item.units || 0 }

      // 1. Create or Find the Subject in the Library
      const subject = await prisma.subject.upsert({
        where: { code: item.code },
        update: { name: details.name, units: details.units },
        create: { code: item.code, name: details.name, units: details.units }
      })

      // 2. Link it to the Course via SubjectPreset
      await prisma.subjectPreset.create({
        data: {
          coursePresetId: course.id,
          subjectId: subject.id,
          yearLevel: item.yearLevel,
          semester: normalizeSemester(item.semester)
        }
      })
    }
    console.log(`✅ Finished seeding ${curriculum.programName}`)
  }

  console.log('✨ All curricula seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
