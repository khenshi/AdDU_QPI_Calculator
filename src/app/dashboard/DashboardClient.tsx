'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { ArrowRight, BookOpen, Calendar, GraduationCap, Plus } from 'lucide-react'
import { DashboardHonorsWidget } from '@/components/dashboard/DashboardHonorsWidget'
import { DashboardSimulationsWidget } from '@/components/dashboard/DashboardSimulationsWidget'
import { DashboardQpiWidget } from '@/components/dashboard/DashboardQpiWidget'
import type { AcademicRecord, AcademicSubject, SimulatorScenarioDto } from '@/lib/simulator/types'

type DashboardProgress = {
  id: string
  programName: string
  coursePresetId: string | null
  updatedAt: string
  subjectsCount: number
  source: 'cloud' | 'local'
  record: AcademicRecord | null
}

type DashboardSimulation = {
  id: string
  name: string
  status: SimulatorScenarioDto['status']
  updatedAt: string
  projectedSubjects: number
  plannedSemesters: number
  description: string | null
}

const STORAGE_KEY = 'addu-qpi-storage'

type RawProgressSubject = {
  id: string
  subjectPresetId?: string | null
  yearLevel?: number | null
  semester?: number | null
  code?: string
  name?: string
  units?: number | null
  grade?: string
  subjectPreset?: {
    yearLevel: number
    semester: number
    subject: {
      code: string
      name: string
      units: number
    }
  }
}

const normalizeSubjects = (subjects: RawProgressSubject[]): AcademicSubject[] =>
  subjects.map((subject, index) => {
    const presetSubject = subject.subjectPreset?.subject
    const code = subject.code || presetSubject?.code || subject.id || `subject-${index + 1}`

    return {
      id: subject.id || code,
      code,
      name: subject.name || presetSubject?.name || 'Subject',
      units: Number(subject.units ?? presetSubject?.units ?? 0),
      grade: (subject.grade || '') as AcademicSubject['grade'],
      yearLevel: Number(subject.yearLevel ?? subject.subjectPreset?.yearLevel ?? 1),
      semester: Number(subject.semester ?? subject.subjectPreset?.semester ?? 1),
      completed: Boolean(subject.grade),
      attemptGroup: subject.subjectPresetId || code,
    }
  })

const buildRecord = (id: string, programName: string, subjects: RawProgressSubject[] | undefined): AcademicRecord | null => {
  const normalizedSubjects = normalizeSubjects(subjects || [])
  if (!normalizedSubjects.length) return null

  const totalUnits = normalizedSubjects.reduce((total, subject) => total + subject.units, 0)
  const weightedPoints = normalizedSubjects.reduce((total, subject) => {
    if (!subject.grade || subject.grade === 'WP') return total

    const points: Record<string, number> = {
      A: 4,
      'B+': 3.5,
      B: 3,
      'C+': 2.5,
      C: 2,
      D: 1,
      F: 0,
      FD: 0,
      WP: 0,
      'No Grade': 0,
    }

    return total + (points[subject.grade] || 0) * subject.units
  }, 0)

  const currentQpi = totalUnits > 0 ? Number((weightedPoints / totalUnits).toFixed(2)) : 0

  return {
    id,
    title: programName,
    currentQpi,
    totalUnits,
    weightedPoints: Number(weightedPoints.toFixed(2)),
    subjects: normalizedSubjects,
  }
}

const normalizeSimulations = (scenarios: SimulatorScenarioDto[] | undefined): DashboardSimulation[] =>
  (scenarios || []).map((scenario) => ({
    id: scenario.id,
    name: scenario.name,
    status: scenario.status,
    updatedAt: scenario.updatedAt,
    projectedSubjects: scenario.projectedGrades.length,
    plannedSemesters: scenario.futurePlans.length,
    description: scenario.description,
  }))

const readLocalSimulations = (): DashboardSimulation[] => {
  if (typeof window === 'undefined') return []

  try {
    const raw = localStorage.getItem('qpi-simulator-local-scenarios')
    if (!raw) return []

    const parsed = JSON.parse(raw) as { scenarios?: SimulatorScenarioDto[]; state?: { scenarios?: SimulatorScenarioDto[] } }
    return normalizeSimulations(parsed.state?.scenarios || parsed.scenarios)
  } catch {
    return []
  }
}

const getLatestUpdatedAt = (simulations: DashboardSimulation[]) =>
  simulations.length ? simulations.reduce((latest, item) => (item.updatedAt > latest ? item.updatedAt : latest), simulations[0].updatedAt) : null

const readLocalProgress = (): DashboardProgress | null => {
  if (typeof window === 'undefined') return null

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as { state?: { presetId?: string | null; programName?: string; subjects?: RawProgressSubject[] } }
    const subjects = parsed.state?.subjects || []

    if (!subjects.length) return null

    const record = buildRecord(parsed.state?.presetId || 'local-progress', parsed.state?.programName || 'Custom Program', subjects)
    if (!record) return null

    return {
      id: parsed.state?.presetId || 'local-progress',
      programName: parsed.state?.programName || 'Custom Program',
      coursePresetId: parsed.state?.presetId || null,
      updatedAt: new Date().toISOString(),
      subjectsCount: record.subjects.length,
      source: 'local',
      record,
    }
  } catch {
    return null
  }
}

export function DashboardClient() {
  const { status } = useSession()
  const [progress, setProgress] = useState<DashboardProgress | null>(null)
  const [simulations, setSimulations] = useState<DashboardSimulation[]>([])
  const [simulationsSource, setSimulationsSource] = useState<'cloud' | 'local' | null>(null)
  const [simulationsUpdatedAt, setSimulationsUpdatedAt] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const loadDashboard = async () => {
      setIsLoading(true)

      if (status === 'authenticated') {
        let nextProgress: DashboardProgress | null = null
        let nextSimulations: DashboardSimulation[] = []

        try {
          const response = await fetch('/api/progress', { cache: 'no-store' })
          if (response.ok) {
            const data = (await response.json()) as {
              progress: {
                id: string
                programName?: string
                coursePresetId?: string | null
                updatedAt: string
                data?: unknown
                subjects?: RawProgressSubject[]
              } | null
            }

            if (data.progress) {
              const record = buildRecord(data.progress.id, data.progress.programName || 'Academic Record', data.progress.subjects)

              nextProgress = {
                id: data.progress.id,
                programName: data.progress.programName || 'Custom Program',
                coursePresetId: data.progress.coursePresetId || null,
                updatedAt: data.progress.updatedAt,
                subjectsCount: record?.subjects.length || 0,
                source: 'cloud',
                record,
              }
            }
          }
        } catch {
          nextProgress = null
        }

        try {
          const response = await fetch('/api/qpi-simulator', { cache: 'no-store' })
          if (response.ok) {
            const data = (await response.json()) as { scenarios?: SimulatorScenarioDto[] }
            nextSimulations = normalizeSimulations(data.scenarios)
          }
        } catch {
          nextSimulations = []
        } finally {
          if (!cancelled) {
            setProgress(nextProgress)
            setSimulations(nextSimulations)
            setSimulationsSource('cloud')
            setSimulationsUpdatedAt(getLatestUpdatedAt(nextSimulations))
            setIsLoading(false)
          }
        }
        return
      }

      const localProgress = readLocalProgress()
      const localSimulations = readLocalSimulations()
      if (!cancelled) {
        setProgress(localProgress)
        setSimulations(localSimulations)
        setSimulationsSource('local')
        setSimulationsUpdatedAt(getLatestUpdatedAt(localSimulations))
        setIsLoading(false)
      }
    }

    if (status !== 'loading') {
      void loadDashboard()
    }

    return () => {
      cancelled = true
    }
  }, [status])

  return (
    <main className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tight">Your Dashboard</h1>
          <p className="text-muted-foreground mt-2 font-medium">
            {status === 'authenticated'
              ? 'Manage your saved academic journey from the cloud'
              : 'View the curriculum saved in your local browser storage'}
          </p>
        </div>

        <Link
          href="/"
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
        >
          <Plus className="h-5 w-5" />
          New Calculation
        </Link>
      </div>


      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        {isLoading ? (
          <div className="bg-background border border-border rounded-4xl p-10 animate-pulse">
            <div className="h-5 w-40 bg-muted rounded mb-4" />
            <div className="h-4 w-64 bg-muted rounded mb-10" />
            <div className="h-40 bg-muted/50 rounded-3xl" />
          </div>
        ) : progress ? (
          <Link
            href={`/calculator${progress.coursePresetId ? `?presetId=${progress.coursePresetId}` : '?new=true'}`}
            className="group relative block bg-background border border-border rounded-4xl p-8 hover:border-primary/30 transition-all hover:shadow-2xl hover:shadow-primary/5 cursor-pointer"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="bg-primary/5 p-4 rounded-2xl text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <GraduationCap className="h-8 w-8" />
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted px-3 py-1.5 rounded-full">
                <Calendar className="h-3 w-3" />
                {new Date(progress.updatedAt).toLocaleDateString()}
              </div>
            </div>

            <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {progress.programName}
            </h3>

            <div className="flex items-center gap-4 mt-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Subjects</span>
                <span className="text-lg font-black text-foreground">{progress.subjectsCount}</span>
              </div>
              <div className="w-px h-8 bg-border" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Source</span>
                <span className="text-xs font-bold text-primary italic">
                  {progress.source === 'cloud' ? 'Saved & Synced' : 'Local Browser Data'}
                </span>
              </div>
            </div>

            <div className="absolute bottom-8 right-8 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all">
              <div className="bg-primary text-white p-2 rounded-full shadow-lg">
                <ArrowRight className="h-5 w-5" />
              </div>
            </div>
          </Link>
        ) : (
          <div className="bg-muted/30 border-2 border-dashed border-border rounded-[2.5rem] p-16 text-center">
            <div className="bg-background w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-border">
              <BookOpen className="h-10 w-10 text-primary/40" />
            </div>
            <h3 className="text-xl font-bold text-foreground">
              {status === 'authenticated' ? 'No cloud progress found yet' : 'No local progress saved yet'}
            </h3>
            <p className="text-muted-foreground mt-2 max-w-xs mx-auto text-sm">
              {status === 'authenticated'
                ? 'Start a calculation and save it to see your cloud course here.'
                : 'Start a new calculation in this browser to create your local dashboard entry.'}
            </p>
            <Link href="/" className="inline-flex items-center gap-2 mt-8 text-primary font-bold hover:underline">
              Get started now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <DashboardSimulationsWidget simulations={simulations} source={simulationsSource} updatedAt={simulationsUpdatedAt} />
      </div>

      <div className="mt-10 ">
        <DashboardQpiWidget
          record={progress?.record || null}
          source={progress?.source || null}
          updatedAt={progress?.updatedAt || null}
        />
      </div>

      <div className="mt-10">
        <DashboardHonorsWidget record={progress?.record || null} />
      </div>
    </main>
  )
}