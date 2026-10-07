'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { DashboardHonorsWidget } from '@/components/dashboard/DashboardHonorsWidget'
import { DashboardQpiWidget } from '@/components/dashboard/DashboardQpiWidget'
import { calculateQPI, type AcademicRecord } from '@/lib/academic'
import { normalizeSubjects, type RawProgressSubject } from '@/lib/progress'

type Progress = { id: string; programName: string; coursePresetId: string | null; updatedAt: string | null; source: 'cloud' | 'local'; record: AcademicRecord }
function buildProgress(id: string, name: string, presetId: string | null, subjects: RawProgressSubject[], source: Progress['source'], updatedAt: string | null): Progress {
  const normalized = normalizeSubjects(subjects)
  const metrics = calculateQPI(normalized)
  return { id, programName: name, coursePresetId: presetId, updatedAt, source, record: { id, title: name, subjects: normalized, currentQpi: metrics.qpi, totalUnits: metrics.totalUnits, weightedPoints: metrics.weightedPoints } }
}

export function DashboardClient() {
  const { status } = useSession()
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        let result: Progress | null = null
        if (status === 'authenticated') {
          const response = await fetch('/api/progress', { cache: 'no-store' })
          if (!response.ok) throw new Error('Unable to load cloud progress. Please reload to try again.')
          const { progress: saved } = await response.json()
          if (saved) result = buildProgress(saved.id, saved.programName, saved.coursePresetId, saved.subjects.length ? saved.subjects : saved.data?.subjects || [], 'cloud', saved.updatedAt)
        } else {
          const raw = localStorage.getItem('addu-qpi-storage')
          if (raw) {
            const saved = JSON.parse(raw).state
            if (saved?.subjects?.length) result = buildProgress('local', saved.programName || 'Custom Program', saved.presetId || null, saved.subjects, 'local', null)
          }
        }
        if (!cancelled) { setProgress(result); setError(''); setLoading(false) }
      } catch (failure) {
        if (!cancelled) { setError(failure instanceof Error ? failure.message : 'Unable to load progress'); setLoading(false) }
      }
    }
    if (status !== 'loading') void load()
    return () => { cancelled = true }
  }, [status])
  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl font-black text-foreground">Your Dashboard</h1>
      {loading ? <p className="mt-6">Loading your progress…</p> : error ? <p role="alert" className="mt-6 text-red-600">{error}</p> : progress ? (
        <Link className="mt-6 block rounded-3xl border border-border p-6" href={progress.source === 'cloud' ? `/calculator?progressId=${encodeURIComponent(progress.id)}` : '/calculator'}>
          <h2 className="text-xl font-bold">{progress.programName || 'Custom Program'}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{progress.record.subjects.length} subjects · {progress.source === 'cloud' ? 'Cloud progress' : 'Local browser data'} · Resume grades</p>
        </Link>
      ) : <p className="mt-6">No saved progress yet. <Link href="/" className="text-primary underline">Choose a program</Link>.</p>}
      <div className="mt-8"><DashboardQpiWidget record={progress?.record || null} source={progress?.source || null} updatedAt={progress?.updatedAt || null} /></div>
      <div className="mt-8"><DashboardHonorsWidget record={progress?.record || null} /></div>
    </div>
  )
}
