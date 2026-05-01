'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, ChevronDown, Check, GraduationCap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'

interface Preset {
  id: string
  programName: string
  yearVersion: string
}

export function ProgramSelector({ presets }: { presets: Preset[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredPresets = presets.filter(p =>
    p.programName.toLowerCase().includes(search.toLowerCase()) ||
    p.yearVersion.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelect = (preset: Preset) => {
    setSelectedId(preset.id)
    setIsOpen(false)

    // Save to local storage for "Recent Activity"
    localStorage.setItem('recent_program', JSON.stringify({
      id: preset.id,
      name: preset.programName
    }))

    router.push(`/calculator?presetId=${preset.id}`)
  }

  const selectedPreset = presets.find(p => p.id === selectedId)

  return (
    <div className="w-full relative" ref={containerRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-16 px-5 bg-white border ${isOpen ? 'border-primary ring-4 ring-primary/5' : 'border-border'} rounded-2xl flex items-center justify-between transition-all shadow-sm hover:border-primary/30 group`}
      >
        <div className="flex items-center gap-4">
          <div className={`p-2 rounded-lg transition-colors ${isOpen ? 'bg-primary text-white' : 'bg-primary/5 text-primary'}`}>
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="text-left">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Select Program</p>
            <p className="text-sm font-bold text-foreground truncate max-w-[200px] sm:max-w-xs">
              {selectedPreset ? `${selectedPreset.programName} · ${selectedPreset.yearVersion}` : 'Choose your curriculum'}
            </p>
          </div>
        </div>
        <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 5, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full left-0 right-0 z-[100] bg-white border border-border rounded-2xl shadow-2xl shadow-primary/10 overflow-hidden"
          >
            {/* Search Input */}
            <div className="p-5 border-b border-border bg-muted/20">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search programs (e.g. Computer Science...)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                  className="w-full h-11 pl-11 pr-4 bg-white border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-all shadow-inner"
                />
              </div>
            </div>

            {/* List */}
            <div className="max-h-[320px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-border">
              {filteredPresets.length > 0 ? (
                filteredPresets.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handleSelect(preset)}
                    className="w-full px-8 py-4 rounded-xl flex items-center justify-between hover:bg-primary/5 group transition-colors text-left"
                  >
                    <div>
                      <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                        {preset.programName}
                      </p>
                      <p className="text-[10px] font-medium text-muted-foreground">
                        Curriculum Version: {preset.yearVersion}
                      </p>
                    </div>
                    {selectedId === preset.id && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </button>
                ))
              ) : (
                <div className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">No programs found matching "{search}"</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
