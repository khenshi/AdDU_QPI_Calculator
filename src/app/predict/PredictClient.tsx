'use client'

import Link from 'next/link'
import { useAcademicProgress } from '@/hooks/useAcademicProgress'
import { PredictWorkspace } from '@/components/predict/PredictWorkspace'
import PageLoading from '@/components/layout/PageLoading'

export function PredictClient() {
  const { progress, loading, error } = useAcademicProgress()
  return <div className="container mx-auto max-w-5xl px-5 py-5 font-sans sm:px-4 sm:py-8">
    {loading ? <PageLoading /> : error ? <p role="alert" className="mt-6 text-red-600">{error}</p> : progress ? <PredictWorkspace record={progress.record} source={progress.source} updatedAt={progress.updatedAt} /> : <p className="mt-6">No subjects to predict yet. <Link className="text-primary underline underline-offset-4" href="/calculator">Add your grades</Link> or <Link className="text-primary underline underline-offset-4" href="/">choose a program</Link>.</p>}
  </div>
}
