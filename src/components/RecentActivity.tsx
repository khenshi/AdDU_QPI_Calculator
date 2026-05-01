'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'

export function RecentActivity() {
  const [recent, setRecent] = useState<{ id: string, name: string } | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem('recent_program')
    if (saved) {
      try {
        setRecent(JSON.parse(saved))
      } catch (e) {
        console.error("Failed to parse recent program", e)
      }
    }
  }, [])

  if (!recent) return null

  return (
    <Link
      href={`/calculator?presetId=${recent.id}`}
      className="w-full bg-muted/30 border border-border rounded-xl p-4 flex items-center justify-between group hover:bg-muted/40 hover:border-accent/30 transition-all cursor-pointer"
    >
      <div className="flex items-center gap-4">
        <div className="bg-accent/10 p-2.5 rounded-lg">
          <Sparkles className="h-5 w-5 text-accent" />
        </div>
        <div className="text-left">
          <p className="text-sm font-semibold text-foreground">Your progress is saved</p>
          <p className="text-xs text-muted-foreground">{recent.name}</p>
        </div>
      </div>
      <span className="text-xs font-semibold text-accent group-hover:underline">Resume</span>
    </Link>
  )
}
