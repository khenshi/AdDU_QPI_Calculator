'use client'

import Link from 'next/link'
import { useAcademicProgress } from '@/hooks/useAcademicProgress'
import { PredictWorkspace } from '@/components/predict/PredictWorkspace'

export function PredictClient() {
  const { progress, loading, error } = useAcademicProgress()
  return <div className="container mx-auto max-w-5xl px-4 py-8 sm:py-12">
    <h1 className="text-4xl font-black tracking-tight text-foreground">Predict your QPI</h1>
    <p className="mt-3 text-sm text-muted-foreground">Explore possible grades without changing your academic record.</p>
    {loading ? <p role="status" className="mt-8">Loading your progress…</p> : error ? <p role="alert" className="mt-8 text-red-600">{error}</p> : progress ? <div className="mt-8"><PredictWorkspace record={progress.record} source={progress.source} updatedAt={progress.updatedAt} /></div> : <p className="mt-8">No subjects to predict yet. <Link className="text-primary underline underline-offset-4" href="/calculator">Add your grades</Link> or <Link className="text-primary underline underline-offset-4" href="/">choose a program</Link>.</p>}
  </div>
}
