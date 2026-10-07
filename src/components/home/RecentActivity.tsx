'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'

type RecentActivityEntry = {
  progressId?: string
  id: string
  name: string
  isServer?: boolean
}

type ServerRecent = RecentActivityEntry | null

export function RecentActivity({ serverRecent }: { serverRecent: ServerRecent }) {
  const [recent, setRecent] = useState<RecentActivityEntry | null>(serverRecent)

  useEffect(() => {
    // If we already have server recent, don't bother with local storage
    if (serverRecent) return

    const schedule = window.requestIdleCallback || ((callback: IdleRequestCallback) => window.setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 1))
    const cancel = window.cancelIdleCallback || window.clearTimeout

    const handle = schedule(() => {
      const saved = localStorage.getItem('addu-qpi-storage') // Use the zustand storage key
      if (!saved) return

      try {
        const parsed = JSON.parse(saved)
        if (parsed.state?.subjects?.length > 0) {
          setRecent({
            id: parsed.state.presetId || '',
            name: parsed.state.programName || 'Custom Program',
            isServer: false,
          })
        }
      } catch (e) {
        console.error('Failed to parse local storage', e)
      }
    })

    return () => cancel(handle)
  }, [serverRecent])

  if (!recent) return null

  return (
    <Link
      href={recent.progressId ? `/calculator?progressId=${encodeURIComponent(recent.progressId)}` : '/calculator'}
      className="w-full h-16 px-5 bg-muted/20 border border-border rounded-2xl flex items-center justify-between group hover:bg-muted/40 hover:border-primary/30 transition-all cursor-pointer shadow-sm"
    >
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-2 rounded-lg">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>
        <div className="text-left">
          <p className="text-sm font-bold text-foreground">Continue where you left off</p>
          <p className="text-xs text-muted-foreground font-medium mt-0.5 truncate max-w-55">{recent.name || 'Untitled Journey'}</p>
        </div>
      </div>
      <div className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-md ${recent.isServer !== false ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'}`}>
        {recent.isServer !== false ? 'Cloud' : 'Local'}
      </div>
    </Link>
  )
}
