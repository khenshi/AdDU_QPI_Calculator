'use client'

import { useState } from 'react'
import { Calendar, Lock, Unlock } from 'lucide-react'
import type { Grade } from '@/store/useCurriculumStore'
import type { AcademicRecord } from '@/lib/simulator/types'

type Props = {
  subject: AcademicRecord['subjects'][number]
  currentGradeLabel: string
  projectedGradeLabel: string
  projectedGrade: Grade | ''
  onChangeProjectedGrade: (grade: Grade | '') => void
}

export function SubjectCard({ subject, currentGradeLabel, projectedGradeLabel, projectedGrade, onChangeProjectedGrade }: Props) {
  const [isProjectedLocked, setIsProjectedLocked] = useState(() => Boolean(subject.grade))

  return (
    <div className="bg-background p-6 max-[390px]:p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center gap-4 max-[390px]:gap-3 hover:border-primary/30 transition-colors group relative">
      <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
        <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
        <span className="w-24 max-[390px]:w-20 truncate bg-transparent text-[10px] max-[390px]:text-[9px] font-bold text-primary">{subject.code || subject.id}</span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 max-[390px]:mb-0.5">
          <h3 className="font-bold text-foreground bg-transparent border-none p-0 w-full hover:bg-muted/50 rounded-lg px-2 -ml-2 truncate">{subject.name}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm max-[390px]:text-xs text-muted-foreground">
          <div className="flex items-center gap-1 cursor-default px-2 -ml-2">
            <Calendar className="h-3 w-3" />
            <span>{subject.units.toFixed(1)} Units</span>
          </div>
          <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Current grade: {currentGradeLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:w-64 w-full">
        <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
          <span>Projected grade</span>
          <button
            type="button"
            onClick={() => setIsProjectedLocked((locked) => !locked)}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 transition-colors ${isProjectedLocked ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/50'}`}
            aria-label={isProjectedLocked ? 'Unlock projected grade' : 'Lock projected grade'}
            title={isProjectedLocked ? 'Unlock projected grade' : 'Lock projected grade'}
          >
            {isProjectedLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            <span>{isProjectedLocked ? 'Locked' : 'Unlocked'}</span>
          </button>
        </div>
        <select
          value={projectedGrade}
          disabled={isProjectedLocked}
          onChange={(event) => onChangeProjectedGrade(event.target.value as Grade)}
          className={`p-2 max-[390px]:p-1.5 rounded-xl border-2 ${projectedGrade ? 'bg-background border-primary text-primary font-bold shadow-sm shadow-primary/10' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted/80'} focus:ring-0 focus:border-primary outline-none transition-all w-full text-sm max-[390px]:text-xs disabled:cursor-not-allowed disabled:opacity-70`}
        >
          <option value="">Grade...</option>
          <option value="A">A (4.0)</option>
          <option value="B+">B+ (3.5)</option>
          <option value="B">B (3.0)</option>
          <option value="C+">C+ (2.5)</option>
          <option value="C">C (2.0)</option>
          <option value="D">D (1.0)</option>
          <option value="F">F (0.0)</option>
          <option value="FD">FD (0.0)</option>
          <option value="WP">WP</option>
          <option value="No Grade">No Grade</option>
        </select>
      </div>
    </div>
  )
}

export default SubjectCard
