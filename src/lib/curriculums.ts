import fs from 'fs'
import path from 'path'
import { cache } from 'react'

type SubjectDetails = {
  name: string
  units: number
}

type SubjectsMaster = Record<string, SubjectDetails>

type RawSubject = {
  code: string
  [key: string]: unknown
}

type RawCurriculum = {
  programName: string
  yearVersion: string
  subjects: RawSubject[]
}

export interface CurriculumPreset {
  id: string
  programName: string
  yearVersion: string
  subjects: RawSubject[]
}

const DATA_DIR = path.join(process.cwd(), 'src/data/curriculums')
const SUBJECTS_FILE = path.join(process.cwd(), 'src/data/subjects.json')
const normalizeSemester = (value: unknown) => typeof value === 'string' && /summer/i.test(value) ? 3 : Number(value) || 1

const getMasterSubjects = cache((): SubjectsMaster => {
  if (!fs.existsSync(SUBJECTS_FILE)) return {}
  return JSON.parse(fs.readFileSync(SUBJECTS_FILE, 'utf8')) as SubjectsMaster
})

export const getAllPresets = cache(async (): Promise<CurriculumPreset[]> => {
  if (!fs.existsSync(DATA_DIR)) return []
  
  const subjectsMaster = getMasterSubjects()
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))
  
  const presets = files.map(file => {
    const filePath = path.join(DATA_DIR, file)
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawCurriculum
    
    // Join subject data
    const enrichedSubjects = content.subjects.map((s) => {
      const details = subjectsMaster[s.code] || { name: 'Unknown Subject', units: 0 }
      return {
        ...s,
        semester: normalizeSemester(s.semester),
        name: details.name,
        units: details.units
      }
    })

    return {
      id: file.replace('.json', ''),
      programName: content.programName,
      yearVersion: content.yearVersion,
      subjects: enrichedSubjects
    }
  })
  
  return presets.sort((a, b) => a.programName.localeCompare(b.programName))
})

export const getPresetById = cache(async (id: string): Promise<CurriculumPreset | null> => {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return null
  const filePath = path.join(DATA_DIR, `${id}.json`)
  
  if (!fs.existsSync(filePath)) return null
  
  const subjectsMaster = getMasterSubjects()
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawCurriculum

  // Join subject data
  const enrichedSubjects = content.subjects.map((s) => {
    const details = subjectsMaster[s.code] || { name: 'Unknown Subject', units: 0 }
    return {
      ...s,
      semester: normalizeSemester(s.semester),
      name: details.name,
      units: details.units
    }
  })

  return {
    id,
    programName: content.programName,
    yearVersion: content.yearVersion,
    subjects: enrichedSubjects
  }
})
