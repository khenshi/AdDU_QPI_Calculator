'use client'

import Link from 'next/link'
import { Edit3 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { ProgressReplacementModal } from './ProgressReplacementModal'

export function CustomProgramLink({ hasServerProgress = false }: { hasServerProgress?: boolean }) {
  const router = useRouter()
  const subjectCount = useCurriculumStore(state => state.subjects.length)
  const [isPromptOpen, setIsPromptOpen] = useState(false)
  const hasSavedProgress = hasServerProgress || subjectCount > 0

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (hasSavedProgress) {
      event.preventDefault()
      setIsPromptOpen(true)
    }
  }

  return <>
    <Link href="/calculator?new=true" onClick={handleClick} className="flex h-14 items-center justify-center gap-2 rounded-xl border border-border bg-muted/20 text-sm font-semibold text-foreground transition-all hover:border-primary/30 hover:bg-muted/30">
      <Edit3 className="h-4 w-4 text-primary" />
      Custom Program
    </Link>
    <ProgressReplacementModal isOpen={isPromptOpen} onConfirm={() => { setIsPromptOpen(false); router.push('/calculator?new=true') }} onCancel={() => setIsPromptOpen(false)} />
  </>
}
