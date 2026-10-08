'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { Search, ChevronDown, Check, GraduationCap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { ProgressReplacementModal } from './ProgressReplacementModal'

interface Preset {
  id: string
  programName: string
  yearVersion: string
}

export function ProgramSelector({ presets, hasServerProgress = false }: { presets: Preset[]; hasServerProgress?: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const subjectCount = useCurriculumStore(state => state.subjects.length)
  const [pendingPreset, setPendingPreset] = useState<Preset | null>(null)
  const hasSavedProgress = hasServerProgress || subjectCount > 0

  // Close on outside click (faster event)
  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [])

  // Memoized filtering (important for performance)
  const filteredPresets = useMemo(() => {
    const q = search.toLowerCase()
    return presets.filter(p =>
      p.programName.toLowerCase().includes(q) ||
      p.yearVersion.toLowerCase().includes(q)
    )
  }, [search, presets])

  const navigateToPreset = (preset: Preset) => {
    setSelectedId(preset.id)
    setPendingPreset(null)

    localStorage.setItem(
      'recent_program',
      JSON.stringify({ id: preset.id, name: preset.programName })
    )

    router.push(`/calculator?presetId=${preset.id}`)
  }

  const handleSelect = (preset: Preset) => {
    setIsOpen(false)
    setSearch('')
    if (hasSavedProgress) {
      setPendingPreset(preset)
      return
    }
    navigateToPreset(preset)
  }

  const selectedPreset = presets.find(p => p.id === selectedId)

  return (
    <>
      <div className="w-full relative" ref={containerRef}>

      {/* Trigger */}
      <button
        onClick={() => setIsOpen((v) => {
          const next = !v
          if (!next) setSearch('')
          return next
        })}
        className={`
          w-full h-16 px-5 bg-background border rounded-2xl flex items-center justify-between shadow-sm
          transition-colors duration-150
          border-border group hover:bg-muted/40 hover:border-primary/30
          ${isOpen ? 'border-primary ring-2 ring-primary/20' : ''}
        `}
      >
        <div className="flex items-center gap-4">
          <div className={`p-2 rounded-lg transition-all duration-300 ${isOpen ? 'bg-primary text-white' : 'bg-primary/5 text-primary'
            }`}>
            <GraduationCap className="h-5 w-5" />
          </div>

          <div className="text-left">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              Select Program
            </p>
            <p className="text-sm font-bold truncate max-w-[200px] sm:max-w-xs">
              {selectedPreset
                ? `${selectedPreset.programName} · ${selectedPreset.yearVersion}`
                : 'Choose your curriculum'}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`h-5 w-5 text-muted-foreground transition-transform duration-300 ease-in-out ${isOpen ? 'rotate-180 text-primary' : ''
            }`}
        />
      </button>

      {/* Dropdown */}
      <div
        className={`absolute top-full left-0 w-full z-[100] mt-2 transform-gpu origin-top transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${isOpen
          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 scale-[0.98] -translate-y-2 pointer-events-none'
          }`}
      >
        <div className="bg-background border border-border rounded-2xl shadow-md overflow-hidden">

          {/* Search */}
          <div className="p-4 border-b border-border bg-muted/20">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                ref={searchInputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search programs..."
                className="w-full h-10 pl-10 pr-3 border border-border bg-background rounded-lg text-sm focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>

          {/* List */}
          <div className="max-h-[300px] overflow-y-auto p-2">
            {filteredPresets.length > 0 ? (
              filteredPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleSelect(preset)}
                  className="w-full px-4 py-3 rounded-xl flex items-center justify-between hover:bg-primary/5 hover:translate-x-0.5 transition-all duration-200 text-left group/item"
                >
                  <div className="truncate pr-3">
                    <p className="text-sm font-semibold truncate">
                      {preset.programName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {preset.yearVersion}
                    </p>
                  </div>

                  {selectedId === preset.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </button>
              ))
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No results for &quot;{search}&quot;
              </div>
            )}
          </div>

        </div>
      </div>
      </div>
      <ProgressReplacementModal isOpen={pendingPreset !== null} onConfirm={() => pendingPreset && navigateToPreset(pendingPreset)} onCancel={() => setPendingPreset(null)} />
    </>
  )
}
