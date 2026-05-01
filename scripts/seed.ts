// @ts-nocheck
import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'
import * as fs from 'fs'
import * as path from 'path'

const connectionString = process.env.DATABASE_URL
const pool = new Pool({ 
  connectionString: connectionString + (connectionString?.includes('?') ? '&' : '?') + 'sslmode=verify-full',
  ssl: { rejectUnauthorized: false } 
})
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Starting Dynamic Database Seed...')

  // Clean up existing data
  console.log('🧹 Cleaning up old data...')
  await prisma.userProgress.deleteMany({})
  await prisma.subjectPreset.deleteMany({})
  await prisma.subject.deleteMany({})
  await prisma.coursePreset.deleteMany({})

  const dataDir = path.join(__dirname, 'data')
  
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

    console.log(`📦 Seeding: ${curriculum.programName} (${curriculum.yearVersion})...`)

    const course = await prisma.coursePreset.create({
      data: {
        programName: curriculum.programName,
        yearVersion: curriculum.yearVersion
      }
    })

    for (const item of curriculum.subjects) {
      // 1. Create or Find the Subject in the Library
      const subject = await prisma.subject.upsert({
        where: { code: item.code },
        update: { name: item.name, units: item.units },
        create: { code: item.code, name: item.name, units: item.units }
      })

      // 2. Link it to the Course via SubjectPreset
      await prisma.subjectPreset.create({
        data: {
          coursePresetId: course.id,
          subjectId: subject.id,
          yearLevel: item.yearLevel,
          semester: item.semester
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
