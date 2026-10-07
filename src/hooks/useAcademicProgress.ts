'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { calculateQPI, type AcademicRecord } from '@/lib/academic'
import { normalizeSubjects, type RawProgressSubject } from '@/lib/progress'

export type Progress = { id: string; programName: string; source: 'cloud' | 'local'; updatedAt: string | null; record: AcademicRecord }
function buildProgress(id: string, programName: string, subjects: RawProgressSubject[], source: Progress['source'], updatedAt: string | null): Progress {
  const normalized = normalizeSubjects(subjects)
  const metrics = calculateQPI(normalized)
  return { id, programName, source, updatedAt, record: { id, title: programName, subjects: normalized, currentQpi: metrics.qpi, totalUnits: metrics.totalUnits, weightedPoints: metrics.weightedPoints } }
}

export function useAcademicProgress() {
  const { data: session, status } = useSession()
  const local = useCurriculumStore()
  const [cloud, setCloud] = useState<{ ownerId: string; progress: Progress | null } | null>(null)
  const [error, setError] = useState('')
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setHydrated(true), 0)
    return () => window.clearTimeout(timer)
  }, [])
  const ownerId = session?.user.id
  const requestedId = local.ownerId === ownerId ? local.progressId : null
  useEffect(() => {
    if (status !== 'authenticated' || !ownerId) return
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(`/api/progress${requestedId ? `?progressId=${encodeURIComponent(requestedId)}` : ''}`, { cache: 'no-store' })
        if (!response.ok) throw new Error('Unable to load cloud progress. Please reload to try again.')
        const { progress: saved } = await response.json()
        const progress = saved ? buildProgress(saved.id, saved.programName || 'Custom Program', saved.subjects.length ? saved.subjects : saved.data?.subjects || [], 'cloud', saved.updatedAt) : null
        if (!cancelled) { setCloud({ ownerId: ownerId!, progress }); setError('') }
      } catch (failure) {
        if (!cancelled) { setCloud({ ownerId: ownerId!, progress: null }); setError(failure instanceof Error ? failure.message : 'Unable to load progress') }
      }
    }
    void load()
    return () => { cancelled = true }
  }, [ownerId, requestedId, status])
  const useLocal = hydrated && local.subjects.length > 0 && (status === 'unauthenticated' || local.ownerId === ownerId)
  const progress = useLocal ? buildProgress(local.progressId || `local:${local.presetId || 'custom'}`, local.programName || 'Custom Program', local.subjects, 'local', null) : cloud?.ownerId === ownerId ? cloud?.progress || null : null
  return { progress, error: useLocal ? '' : error, loading: !hydrated || status === 'loading' || (status === 'authenticated' && !useLocal && cloud?.ownerId !== ownerId) }
}
