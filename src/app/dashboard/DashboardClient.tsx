'use client'

import Link from 'next/link'
import { DashboardHonorsWidget } from '@/components/dashboard/DashboardHonorsWidget'
import { DashboardQpiWidget } from '@/components/dashboard/DashboardQpiWidget'
import { useAcademicProgress } from '@/hooks/useAcademicProgress'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import PageLoading from '@/components/layout/PageLoading'

export function DashboardClient() {
  const { progress, error, loading } = useAcademicProgress()
  const localProgressId = useCurriculumStore(state => state.progressId)
  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl font-black text-foreground">Your Dashboard</h1>
      {loading ? <PageLoading /> : error ? <p role="alert" className="mt-6 text-red-600">{error}</p> : progress ? (
        <Link className="mt-6 block rounded-2xl border border-border p-6" href={progress.source === 'cloud' || localProgressId ? `/calculator?progressId=${encodeURIComponent(progress.source === 'cloud' ? progress.id : localProgressId!)}` : '/calculator?local=true'}>
          <h2 className="text-xl font-bold">{progress.programName || 'Custom Program'}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{progress.record.subjects.length} subjects · {progress.source === 'cloud' ? 'Cloud progress' : 'Local browser data'} · Resume grades</p>
        </Link>
      ) : <p className="mt-6">No saved progress yet. <Link href="/" className="text-primary underline">Choose a program</Link>.</p>}
      <div className="mt-8"><DashboardQpiWidget record={progress?.record || null} source={progress?.source || null} updatedAt={progress?.updatedAt || null} /></div>
      <div className="mt-8"><DashboardHonorsWidget record={progress?.record || null} /></div>
    </div>
  )
}
