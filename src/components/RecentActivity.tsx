'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Sparkles } from 'lucide-react'

export function RecentActivity({ serverRecent }: { serverRecent: any }) {
  const [recent, setRecent] = useState<{ id: string, name: string, isServer?: boolean } | null>(serverRecent || null)

  useEffect(() => {
    // If we already have server recent, don't bother with local storage
    if (serverRecent) return

    const saved = localStorage.getItem('addu-qpi-storage') // Use the zustand storage key
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.state?.subjects?.length > 0) {
          setRecent({
            id: parsed.state.presetId || '',
            name: parsed.state.programName || 'Custom Program',
            isServer: false
          })
        }
      } catch (e) {
        console.error("Failed to parse local storage", e)
      }
    }
  }, [serverRecent])

  if (!recent) return null

  return (
    <Link
      href={`/calculator?presetId=${recent.id}`}
      className="w-full bg-muted/20 border border-border rounded-2xl p-5 flex items-center justify-between group hover:bg-muted/40 hover:border-primary/30 transition-all cursor-pointer shadow-sm"
    >
      <div className="flex items-center gap-5">
        <div className="bg-primary/10 p-3 rounded-xl">
          <Sparkles className="h-6 w-6 text-primary" />
        </div>
        <div className="text-left">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-foreground">Continue where you left off</p>
            <span className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-md ${recent.isServer !== false ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'}`}>
              {recent.isServer !== false ? 'Cloud' : 'Local'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">{recent.name || 'Untitled Journey'}</p>
        </div>
      </div>
      <div className="relative flex items-center gap-2 text-primary font-bold text-sm">
        Resume
        <span className="absolute -bottom-1 left-0 h-[2px] w-0 bg-primary transition-all duration-300 group-hover:w-full"></span>
      </div>
    </Link>
  )
}
