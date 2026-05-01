'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, ChevronDown, Check, GraduationCap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence, Variants } from 'framer-motion'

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
  const searchInputRef = useRef<HTMLInputElement>(null)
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

  // Focus search input after a short delay when opening
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus()
      }, 300)
      return () => clearTimeout(timer)
    } else {
      setSearch('')
    }
  }, [isOpen])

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

  const dropdownVariants: Variants = {
    hidden: { 
      opacity: 0, 
      y: -8,
      transition: {
        type: "spring",
        stiffness: 500,
        damping: 40
      }
    },
    visible: { 
      opacity: 1, 
      y: 4,
      transition: {
        type: "spring",
        stiffness: 500,
        damping: 40,
        mass: 1
      }
    }
  }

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
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            style={{ willChange: 'transform, opacity' }}
            className="absolute top-full left-0 right-0 z-[100] bg-white border border-border rounded-2xl shadow-xl shadow-primary/5 overflow-hidden"
          >
            {/* Search Input */}
            <div className="p-5 border-b border-border bg-muted/20">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search programs (e.g. Computer Science...)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-11 pl-11 pr-4 bg-white border border-border rounded-xl text-sm focus:outline-none focus:border-primary transition-all shadow-inner"
                />
              </div>
            </div>

            {/* List */}
            <div className="max-h-[320px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-border">
              {filteredPresets.length > 0 ? (
                <div className="flex flex-col gap-0.5">
                  {filteredPresets.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSelect(preset)}
                      className="w-full px-6 py-3.5 rounded-xl flex items-center justify-between hover:bg-primary/5 group transition-all text-left"
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                          {preset.programName}
                        </p>
                        <p className="text-[10px] font-medium text-muted-foreground">
                          {preset.yearVersion}
                        </p>
                      </div>
                      {selectedId === preset.id && (
                        <Check className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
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
