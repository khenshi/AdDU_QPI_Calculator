'use client'

import Link from 'next/link'
import { useAcademicProgress } from '@/hooks/useAcademicProgress'
import { PredictWorkspace } from '@/components/predict/PredictWorkspace'

export function PredictClient() {
  const { progress, loading, error } = useAcademicProgress()
  return <div className="container mx-auto max-w-5xl px-4 py-5 sm:py-8">
    {loading ? <p role="status" className="mt-6">Loading your progress…</p> : error ? <p role="alert" className="mt-6 text-red-600">{error}</p> : progress ? <PredictWorkspace record={progress.record} source={progress.source} updatedAt={progress.updatedAt} /> : <p className="mt-6">No subjects to predict yet. <Link className="text-primary underline underline-offset-4" href="/calculator">Add your grades</Link> or <Link className="text-primary underline underline-offset-4" href="/">choose a program</Link>.</p>}
  </div>
}
