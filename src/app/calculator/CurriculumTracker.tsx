'use client'

import { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import { useCurriculumStore, Grade } from '@/store/useCurriculumStore'
import { calculateQPI, getSemestralHonors, getGraduationHonors, calculateAnnualQPI } from '@/lib/qpi'
import { Plus, Trash2, Edit2, Save, Check, Calendar, ChevronDown, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSession, signIn } from 'next-auth/react'
import { useSearchParams, useRouter } from 'next/navigation'
import { ConfirmationModal } from '@/components/modals/ConfirmationModal'

export type CurriculumTrackerSubject = {
  id: string
  subjectPresetId?: string | null
  yearLevel: number
  semester: number
  code?: string
  name: string
  units: number
  grade: Grade | ''
}

export type CurriculumTrackerInitialData = {
  presetId: string | null
  programName: string
  subjects: CurriculumTrackerSubject[]
}

export function CurriculumTracker({ initialData }: { initialData: CurriculumTrackerInitialData | null }) {
  const store = useCurriculumStore()
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [activeYear, setActiveYear] = useState<number>(1)
  const [activeSem, setActiveSem] = useState<number>(1)
  const [isEditingUnits, setIsEditingUnits] = useState<string | null>(null)
  const [isYearOpen, setIsYearOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isAutosaveReady, setIsAutosaveReady] = useState(false)
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  )
  const [pendingDeleteSubject, setPendingDeleteSubject] = useState<{ id: string; name: string } | null>(null)
  const yearRef = useRef<HTMLDivElement>(null)
  const autosaveTimeoutRef = useRef<number | null>(null)
  const lastSavedPayloadRef = useRef('')
  const saveInFlightRef = useRef(false)

  const savePayload = useMemo(
    () =>
      JSON.stringify({
        presetId: store.presetId,
        programName: store.programName,
        subjects: store.subjects,
      }),
    [store.presetId, store.programName, store.subjects]
  )

  const handleSaveProgress = useCallback(async () => {
    if (saveInFlightRef.current) return

    if (!session) {
      localStorage.setItem('pending_save', 'true')
      signIn('google', { callbackUrl: window.location.href + (window.location.search ? '&save=true' : '?save=true') })
      return
    }

    setIsSaving(true)
    saveInFlightRef.current = true
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetId: store.presetId,
          programName: store.programName,
          subjects: store.subjects,
        }),
      })

      if (res.ok) {
        lastSavedPayloadRef.current = savePayload
      } else {
        alert('Failed to save progress.')
      }
    } catch (e) {
      console.error(e)
      alert('An error occurred while saving.')
    } finally {
      setIsSaving(false)
      saveInFlightRef.current = false
    }
  }, [savePayload, session, store.programName, store.presetId, store.subjects])

  const handleManualSave = useCallback(() => {
    if (autosaveTimeoutRef.current) {
      window.clearTimeout(autosaveTimeoutRef.current)
      autosaveTimeoutRef.current = null
    }

    void handleSaveProgress()
  }, [handleSaveProgress])

  useEffect(() => {
    // Viewport detection for responsive text rendering
    const mediaQuery = window.matchMedia('(max-width: 639px)')
    const handler = (e: MediaQueryListEvent) => setIsMobileView(e.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    const isNew = searchParams.get('new') === 'true'

    if (isNew) {
      store.reset()
      // Clean up URL to avoid constant resetting
      router.replace('/calculator')
    } else if (initialData?.presetId && store.presetId !== initialData.presetId) {
      store.setPreset(initialData.presetId, initialData.programName, initialData.subjects)
      lastSavedPayloadRef.current = JSON.stringify({
        presetId: initialData.presetId,
        programName: initialData.programName,
        subjects: initialData.subjects,
      })
    }

    // Handle auto-save after login
    if (session && searchParams.get('save') === 'true') {
      const pendingSave = localStorage.getItem('pending_save')
      if (pendingSave) {
        queueMicrotask(() => {
          void handleSaveProgress()
        })
        localStorage.removeItem('pending_save')
        // Clean up URL
        router.replace('/calculator' + (store.presetId ? `?presetId=${store.presetId}` : ''))
      }
    }

    const readyTimeout = window.setTimeout(() => {
      setIsAutosaveReady(true)
    }, 0)

    const handleClickOutside = (event: MouseEvent) => {
      if (yearRef.current && !yearRef.current.contains(event.target as Node)) {
        setIsYearOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.clearTimeout(readyTimeout)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [initialData, session, searchParams, handleSaveProgress, router, store])

  useEffect(() => {
    if (!isAutosaveReady) return

    if (!session || isSaving) {
      if (autosaveTimeoutRef.current) {
        window.clearTimeout(autosaveTimeoutRef.current)
        autosaveTimeoutRef.current = null
      }
      return
    }

    if (!lastSavedPayloadRef.current) {
      lastSavedPayloadRef.current = savePayload
      return
    }

    if (savePayload === lastSavedPayloadRef.current) return

    if (autosaveTimeoutRef.current) {
      window.clearTimeout(autosaveTimeoutRef.current)
    }

    autosaveTimeoutRef.current = window.setTimeout(() => {
      autosaveTimeoutRef.current = null
      void handleSaveProgress()
    }, 2000)

    return () => {
      if (autosaveTimeoutRef.current) {
        window.clearTimeout(autosaveTimeoutRef.current)
      }
    }
  }, [handleSaveProgress, isAutosaveReady, isSaving, savePayload, session])

  const subjects = store.subjects

  const years = Array.from(new Set(subjects.map(s => s.yearLevel))).sort((a, b) => a - b)
  if (years.length === 0) years.push(1)

  const currentSubjects = subjects.filter(s => s.yearLevel === activeYear && s.semester === activeSem)

  // Calculate specific semester QPI
  const currentSemQpiData = calculateQPI(currentSubjects)
  const semHonors = getSemestralHonors(currentSemQpiData.qpi, currentSemQpiData.hasFailingGrade)

  // Calculate Cumulative QPI
  const cumulativeQpiData = calculateQPI(subjects)
  const gradHonors = getGraduationHonors(cumulativeQpiData.qpi)

  const handleGradeChange = (id: string, grade: Grade) => {
    store.updateSubject(id, { grade })
  }

  const handleAddSubject = () => {
    store.addSubject({
      id: Math.random().toString(36).substring(7),
      subjectPresetId: null,
      yearLevel: activeYear,
      semester: activeSem,
      code: '',
      name: 'New Subject',
      units: 3,
      grade: ''
    })
  }

  const handleConfirmDeleteSubject = () => {
    if (!pendingDeleteSubject) return

    store.removeSubject(pendingDeleteSubject.id)
    setPendingDeleteSubject(null)
  }



  return (
    <div className="flex-1 flex flex-col w-full relative">
      {/* Sticky Header */}
      <div className="bg-background/80 backdrop-blur-md sticky top-16 z-40 border-b border-border px-4 py-3 sm:py-6">
        <div className="container mx-auto max-w-4xl">
          <div className="flex flex-col md:flex-row justify-between items-center md:items-center gap-4 sm:gap-6">
            <div className="text-center md:text-left flex-1 min-w-0 w-full">
              <input
                type="text"
                value={store.programName}
                onChange={(e) => store.updateProgramName(e.target.value)}
                placeholder="Name your academic journey..."
                className="w-full text-xl sm:text-3xl font-bold bg-transparent border-none focus:ring-0 text-foreground placeholder:text-muted-foreground/30 tracking-tight leading-tight p-0 outline-none truncate text-center md:text-left"
              />
              <p className="text-[12px] sm:text-sm text-neutral-500 mt-0.5 sm:mt-1">Track your grades and calculate your QPI</p>
            </div>

            {/* Year & Sem Selector */}
            <div className="flex flex-row items-center justify-center md:justify-end w-full md:w-auto gap-2 sm:gap-3">
              <div className="relative" ref={yearRef}>
                <button
                  onClick={() => setIsYearOpen(!isYearOpen)}
                  className="flex items-center gap-2 px-3 py-2 bg-muted hover:bg-muted/80 rounded-xl border border-border transition-all min-w-[90px] sm:min-w-[120px] justify-between"
                >
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs sm:text-sm font-bold text-foreground">
                      {isMobileView ? `Y${activeYear}` : `Year ${activeYear}`}
                    </span>
                  </div>
                  <ChevronDown className={`h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground transition-transform ${isYearOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {isYearOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 4, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-xl shadow-xl z-50 overflow-hidden p-1 min-w-[90px]"
                    >
                      {[1, 2, 3, 4, 5].filter(y => years.includes(y) || y === activeYear).map(y => (
                        <button
                          key={y}
                          onClick={() => {
                            setActiveYear(y)
                            setIsYearOpen(false)
                          }}
                          className={`w-full px-3 py-2 text-xs font-bold rounded-lg transition-all text-left flex items-center justify-between ${activeYear === y ? 'bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-primary'}`}
                        >
                          Year {y}
                          {activeYear === y && <Check className="h-3 w-3" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex bg-muted p-0.5 sm:p-1 rounded-xl">
                <button onClick={() => setActiveSem(1)} className={`px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${activeSem === 1 ? 'bg-background shadow-sm text-primary border border-border' : 'text-muted-foreground hover:text-primary'}`}>
                  {isMobileView ? '1st' : '1st Sem'}
                </button>
                <button onClick={() => setActiveSem(2)} className={`px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${activeSem === 2 ? 'bg-background shadow-sm text-primary border border-border' : 'text-muted-foreground hover:text-primary'}`}>
                  {isMobileView ? '2nd' : '2nd Sem'}
                </button>
                <button onClick={() => setActiveSem(3)} className={`px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${activeSem === 3 ? 'bg-background shadow-sm text-primary border border-border' : 'text-muted-foreground hover:text-primary'}`}>
                  {isMobileView ? 'Sum' : 'Summer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subjects List */}
      <div className="container mx-auto max-w-4xl px-4 max-[390px]:px-3 py-8 flex-1">
        <div className="space-y-4">
          <AnimatePresence>
            {currentSubjects.map((sub) => (
              <motion.div
                key={sub.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-background p-6 max-[390px]:p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center gap-4 max-[390px]:gap-3 hover:border-primary/30 transition-colors group relative"
              >
                <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
                  <input
                    type="text"
                    value={sub.code || ''}
                    onChange={(e) => store.updateSubject(sub.id, { code: e.target.value })}
                    placeholder="ASF 1102"
                    className="w-24 max-[390px]:w-20 bg-transparent text-[10px] max-[390px]:text-[9px] font-bold text-primary border-none p-0 focus:ring-0 outline-none"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 max-[390px]:mb-0.5">
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => store.updateSubject(sub.id, { name: e.target.value })}
                      className="font-bold text-foreground bg-transparent border-none p-0 focus:ring-0 w-full hover:bg-muted/50 rounded-lg px-2 -ml-2 truncate"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-sm max-[390px]:text-xs text-muted-foreground">
                    {isEditingUnits === sub.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.5"
                          value={sub.units}
                          onChange={(e) => store.updateSubject(sub.id, { units: parseFloat(e.target.value) || 0 })}
                          className="w-16 p-1 border border-border rounded-lg text-sm max-[390px]:text-xs bg-background font-bold"
                        />
                        <button onClick={() => setIsEditingUnits(null)} className="text-neutral-900"><Check className="h-4 w-4" /></button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 cursor-pointer hover:text-primary transition-colors px-2 -ml-2" onClick={() => setIsEditingUnits(sub.id)}>
                        <span>{sub.units} Units</span>
                        <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 max-[390px]:gap-2 justify-between sm:justify-end">
                  <select
                    value={sub.grade}
                    onChange={(e) => handleGradeChange(sub.id, e.target.value as Grade)}
                    className={`p-2 max-[390px]:p-1.5 rounded-xl border-2 ${sub.grade ? 'bg-background border-primary text-primary font-bold shadow-sm shadow-primary/10' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted/80'} focus:ring-0 focus:border-primary outline-none transition-all w-32 max-[390px]:w-28 text-sm max-[390px]:text-xs`}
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

                  <button
                    onClick={() => setPendingDeleteSubject({ id: sub.id, name: sub.name || 'this subject' })}
                    className="text-red-400 text-red-600 p-2 opacity-0 opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <button
            onClick={handleAddSubject}
            className="w-full py-4 border-2 border-dashed border-border rounded-2xl text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all flex items-center justify-center gap-2 font-bold"
          >
            <Plus className="h-5 w-5" />
            Add Subject to this Semester
          </button>
        </div>
      </div>

      <ConfirmationModal
        isOpen={pendingDeleteSubject !== null}
        title="Delete subject?"
        message={pendingDeleteSubject ? `This will permanently delete "${pendingDeleteSubject.name}" from your curriculum.` : 'This will permanently delete this subject from your curriculum.'}
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        onConfirm={handleConfirmDeleteSubject}
        onCancel={() => setPendingDeleteSubject(null)}
      />

      {/* Fixed Bottom Bar Dashboard */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 shadow-2xl backdrop-blur-lg bg-background/90">
        <div className="container mx-auto px-4 py-2 sm:py-4 max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="grid grid-cols-3 w-full sm:flex sm:w-auto gap-2 sm:gap-8 items-center pb-1 sm:pb-0">
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Semester</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{currentSemQpiData.qpi.toFixed(2)}</p>
                {semHonors && <span className="text-[8px] sm:text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full">{semHonors}</span>}
              </div>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left border-x border-border sm:border-none px-2">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Yearly</p>
              <p className="text-lg sm:text-3xl font-black text-foreground mt-0.5">
                {(calculateAnnualQPI(store.subjects)[activeYear]?.qpi || 0).toFixed(2)}
              </p>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Cumulative</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{cumulativeQpiData.qpi.toFixed(2)}</p>
                {gradHonors && <span className="text-[8px] sm:text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full">{gradHonors}</span>}
              </div>
            </div>
          </div>

          <button
            onClick={handleManualSave}
            disabled={isSaving}
            className="w-full sm:w-80 bg-primary hover:bg-primary/90 text-white h-10 sm:h-14 rounded-xl sm:rounded-2xl font-bold shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-80 disabled:cursor-not-allowed overflow-hidden group"
          >
            <div className="flex items-center justify-center gap-2 sm:gap-3 text-xs sm:text-base">
              {isSaving ? (
                <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
              ) : (
                <Save className="h-4 w-4 sm:h-5 sm:w-5 group-hover:scale-110 transition-transform" />
              )}
              <span className="tracking-wide">
                {isSaving ? 'Saving...' : 'Save to Cloud'}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
