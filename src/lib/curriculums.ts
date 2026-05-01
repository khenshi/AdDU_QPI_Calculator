import fs from 'fs'
import path from 'path'
import { cache } from 'react'

export interface CurriculumPreset {
  id: string
  programName: string
  yearVersion: string
  subjects: any[]
}

const DATA_DIR = path.join(process.cwd(), 'src/data/curriculums')

export const getAllPresets = cache(async (): Promise<CurriculumPreset[]> => {
  if (!fs.existsSync(DATA_DIR)) return []
  
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))
  
  const presets = files.map(file => {
    const filePath = path.join(DATA_DIR, file)
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return {
      id: file.replace('.json', ''),
      programName: content.programName,
      yearVersion: content.yearVersion,
      subjects: content.subjects
    }
  })
  
  return presets.sort((a, b) => a.programName.localeCompare(b.programName))
})

export const getPresetById = cache(async (id: string): Promise<CurriculumPreset | null> => {
  const filePath = path.join(DATA_DIR, `${id}.json`)
  
  if (!fs.existsSync(filePath)) return null
  
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  return {
    id,
    programName: content.programName,
    yearVersion: content.yearVersion,
    subjects: content.subjects
  }
})
