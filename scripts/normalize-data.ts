import fs from 'fs'
import path from 'path'

const CURRICULUMS_DIR = path.join(process.cwd(), 'src/data/curriculums')
const SUBJECTS_FILE = path.join(process.cwd(), 'src/data/subjects.json')

async function normalize() {
  if (!fs.existsSync(CURRICULUMS_DIR)) {
    console.error('Curriculums directory not found')
    return
  }

  const files = fs.readdirSync(CURRICULUMS_DIR).filter(f => f.endsWith('.json'))
  
  // 1. Load existing subjects as baseline
  let masterSubjects: Record<string, { name: string, units: number }> = {}
  if (fs.existsSync(SUBJECTS_FILE)) {
    masterSubjects = JSON.parse(fs.readFileSync(SUBJECTS_FILE, 'utf8'))
  }

  for (const file of files) {
    const filePath = path.join(CURRICULUMS_DIR, file)
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    
    console.log(`Processing ${file}...`)

    const normalizedSubjects = content.subjects.map((s: { code: string; name?: string; units?: number; yearLevel: number; semester: number }) => {
      // Only update/add to master list if new info is actually provided
      if (s.code && s.name !== undefined && s.units !== undefined) {
        masterSubjects[s.code] = {
          name: s.name,
          units: s.units
        }
      } else if (s.code && !masterSubjects[s.code]) {
        // If it's a new code but no info, add a placeholder or warn
        masterSubjects[s.code] = {
          name: s.name || 'Unknown Subject',
          units: s.units || 0
        }
      }

      // Return minimal structure for curriculum file
      return {
        yearLevel: s.yearLevel,
        semester: s.semester,
        code: s.code
      }
    })

    // Update curriculum file
    const newContent = {
      ...content,
      subjects: normalizedSubjects
    }

    fs.writeFileSync(filePath, JSON.stringify(newContent, null, 2))
    console.log(`Updated ${file}`)
  }

  // Write master subjects list
  fs.writeFileSync(SUBJECTS_FILE, JSON.stringify(masterSubjects, null, 2))
  console.log(`Successfully generated ${SUBJECTS_FILE} with ${Object.keys(masterSubjects).length} subjects.`)
}

normalize().catch(console.error)
