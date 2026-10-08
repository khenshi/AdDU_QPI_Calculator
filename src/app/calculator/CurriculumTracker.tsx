'use client'

import { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import { useCurriculumStore, Grade } from '@/store/useCurriculumStore'
import { calculateQPI, getSemestralHonors, getGraduationHonors, calculateAnnualQPI } from '@/lib/qpi'
import { Plus, Trash2, Edit2, Save, Check, Calendar, ChevronDown, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSession, signIn } from 'next-auth/react'
import { useSearchParams, useRouter } from 'next/navigation'
import { progressFingerprint } from '@/lib/progress'
import { formatQpi } from '@/lib/qpi-display'
import { ConfirmationModal } from '@/components/modals/ConfirmationModal'
import { PredictDropdown } from '@/components/predict/PredictDropdown'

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
  progressId?: string | null
  ownerId?: string | null
  source?: 'cloud' | 'preset'
  presetId: string | null
  programName: string
  subjects: CurriculumTrackerSubject[]
}

const gradeOptions = [
  { value: '', label: 'Grade...', mobileLabel: '-' },
  { value: 'A', label: 'A (4.0)' },
  { value: 'B+', label: 'B+ (3.5)' },
  { value: 'B', label: 'B (3.0)' },
  { value: 'C+', label: 'C+ (2.5)' },
  { value: 'C', label: 'C (2.0)' },
  { value: 'D', label: 'D (1.0)' },
  { value: 'F', label: 'F (0.0)' },
  { value: 'FD', label: 'FD (0.0)' },
  { value: 'WP', label: 'WP' },
  { value: 'No Grade', label: 'No Grade' },
]

export function CurriculumTracker({ initialData }: { initialData: CurriculumTrackerInitialData | null }) {
  const store = useCurriculumStore()
  const { data: session, status: sessionStatus } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [activeYear, setActiveYear] = useState<number>(1)
  const [activeSem, setActiveSem] = useState<number>(1)
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null)
  const [isYearOpen, setIsYearOpen] = useState(false)
  const [showCloudSavePrompt, setShowCloudSavePrompt] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isAutosaveReady, setIsAutosaveReady] = useState(false)
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  )
  const [pendingDeleteSubject, setPendingDeleteSubject] = useState<{ id: string; name: string } | null>(null)
  const [conflict, setConflict] = useState<CurriculumTrackerInitialData | null>(null)
  const [saveStatus, setSaveStatus] = useState('Local changes')
  const initializedRef = useRef('')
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
    if (saveInFlightRef.current || conflict || !isAutosaveReady) return

    if (!session) {
      setShowCloudSavePrompt(true)
      return
    }

    setIsSaving(true)
    setSaveStatus('Saving…')
    saveInFlightRef.current = true
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          progressId: store.progressId,
          presetId: store.presetId,
          programName: store.programName,
          subjects: store.subjects,
        }),
      })

      if (res.ok) {
        const saved = await res.json()
        const current = useCurriculumStore.getState()
        if (current.ownerId !== session.user.id) return
        current.setIdentity(saved.id, session.user.id)
        lastSavedPayloadRef.current = savePayload
        setSaveStatus('Saved to cloud')
      } else {
        setSaveStatus('Save failed. Your edits remain in this browser; retry Save to Cloud.')
      }
    } catch (e) {
      console.error(e)
      setSaveStatus('Save failed. Your edits remain in this browser; retry Save to Cloud.')
    } finally {
      setIsSaving(false)
      saveInFlightRef.current = false
    }
  }, [conflict, isAutosaveReady, savePayload, session, store.programName, store.presetId, store.progressId, store.subjects])

  const handleManualSave = useCallback(() => {
    if (autosaveTimeoutRef.current) {
      window.clearTimeout(autosaveTimeoutRef.current)
      autosaveTimeoutRef.current = null
    }

    void handleSaveProgress()
  }, [handleSaveProgress])

  const continueToCloudSave = useCallback(() => {
    setShowCloudSavePrompt(false)
    localStorage.setItem('pending_save', 'true')
    const callback = new URL(window.location.href)
    callback.searchParams.delete('new')
    callback.searchParams.set('save', 'true')
    signIn('google', { callbackUrl: callback.toString() })
  }, [])

  useEffect(() => {
    // Viewport detection for responsive text rendering
    const mediaQuery = window.matchMedia('(max-width: 639px)')
    const handler = (e: MediaQueryListEvent) => setIsMobileView(e.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  const applyRecord = useCallback((record: CurriculumTrackerInitialData) => {
    const current = useCurriculumStore.getState()
    current.setPreset(record.presetId, record.programName, record.subjects)
    current.setIdentity(record.progressId || null, record.ownerId || session?.user.id || null)
    lastSavedPayloadRef.current = JSON.stringify({ presetId: record.presetId, programName: record.programName, subjects: record.subjects })
  }, [session?.user.id])

  useEffect(() => {
    if (sessionStatus === 'loading') return
    const key = JSON.stringify([initialData, searchParams.toString(), session?.user.id])
    if (initializedRef.current === key) return
    const timer = window.setTimeout(() => {
      initializedRef.current = key
      setIsAutosaveReady(false)
      const current = useCurriculumStore.getState()
      if (searchParams.get('new') === 'true') {
        current.reset()
        current.setIdentity(null, session?.user.id || null)
        lastSavedPayloadRef.current = ''
        setIsAutosaveReady(true)
        return
      }
      const crossAccount = Boolean(current.ownerId && current.ownerId !== session?.user.id && session)
      const different = initialData && progressFingerprint(current) !== progressFingerprint(initialData)
      if ((initialData?.source === 'cloud' && current.subjects.length && different) || crossAccount) {
        setConflict(initialData || { presetId: null, programName: '', subjects: [], ownerId: session?.user.id || null, source: 'cloud' })
        localStorage.setItem('addu-qpi-conflict-backup', JSON.stringify({ local: current, cloud: initialData }))
        return
      }
      if (initialData && (!current.subjects.length || initialData.source === 'cloud' || current.presetId !== initialData.presetId)) applyRecord(initialData)
      else current.setIdentity(current.progressId, session?.user.id || current.ownerId)
      const initialized = useCurriculumStore.getState()
      lastSavedPayloadRef.current = JSON.stringify({ presetId: initialized.presetId, programName: initialized.programName, subjects: initialized.subjects })
      setIsAutosaveReady(true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [initialData, searchParams, session, sessionStatus, router, applyRecord])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!yearRef.current?.contains(event.target as Node)) setIsYearOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const chooseRecord = (keepLocal: boolean) => {
    if (!conflict) return
    if (keepLocal) {
      const current = useCurriculumStore.getState()
      current.setIdentity(current.presetId === conflict.presetId ? conflict.progressId || null : null, session?.user.id || null)
      lastSavedPayloadRef.current = ''
    } else applyRecord(conflict)
    localStorage.removeItem('pending_save')
    setConflict(null)
    setIsAutosaveReady(true)
    setSaveStatus(keepLocal ? 'Local version selected. Use Save to Cloud to confirm upload.' : 'Cloud version selected')
  }

  useEffect(() => {
    if (!isAutosaveReady || conflict || !session || searchParams.get('save') !== 'true' || !localStorage.getItem('pending_save')) return
    const timer = window.setTimeout(() => {
      localStorage.removeItem('pending_save')
      void handleSaveProgress()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [isAutosaveReady, conflict, session, searchParams, handleSaveProgress])

  useEffect(() => {
    if (!isAutosaveReady || conflict || saveStatus.startsWith('Save failed')) return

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
  }, [conflict, handleSaveProgress, isAutosaveReady, isSaving, savePayload, saveStatus, session])

  const subjects = store.subjects

  useEffect(() => {
    if (!isAutosaveReady || conflict || isSaving || saveStatus.startsWith('Save failed') || !lastSavedPayloadRef.current || savePayload === lastSavedPayloadRef.current) return
    const timer = window.setTimeout(() => setSaveStatus('Changes pending; saved locally in this browser.'), 0)
    return () => window.clearTimeout(timer)
  }, [isAutosaveReady, conflict, isSaving, savePayload, saveStatus])

  const years = Array.from(new Set(subjects.map(s => s.yearLevel))).sort((a, b) => a - b)
  if (years.length === 0) years.push(1)

  const currentSubjects = subjects.filter(s => s.yearLevel === activeYear && s.semester === activeSem)

  // Calculate specific semester QPI
  const currentSemQpiData = calculateQPI(currentSubjects)
  const semHonors = getSemestralHonors(currentSemQpiData.qpi, currentSemQpiData.hasFailingGrade, currentSemQpiData.totalUnits)

  // Calculate Cumulative QPI
  const cumulativeQpiData = calculateQPI(subjects)
  const gradHonors = getGraduationHonors(cumulativeQpiData.qpi, cumulativeQpiData.hasFailingGrade)

  const handleGradeChange = (id: string, grade: Grade) => {
    store.updateSubject(id, { grade })
  }

  const handleAddSubject = () => {
    store.addSubject({
      id: crypto.randomUUID(),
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
      {conflict && <section role="dialog" aria-label="Choose saved progress" className="m-4 rounded-xl border border-border bg-background p-6">
        <h2 className="text-xl font-bold">Choose which progress to keep</h2>
        <p className="mt-2">Local: {store.programName || 'Custom Program'} ({store.subjects.length} subjects). Cloud: {conflict.programName || 'Custom Program'} ({conflict.subjects.length} subjects).</p>
        <p className="mt-2 text-sm">Saving is paused until you choose. A backup of both versions remains in this browser.</p>
        <div className="mt-4 flex gap-4"><button onClick={() => chooseRecord(true)} className="rounded-lg bg-primary px-4 py-2 text-white">Keep local</button><button onClick={() => chooseRecord(false)} className="rounded-lg border px-4 py-2">Keep cloud</button><button onClick={() => router.push('/dashboard')} className="px-4 py-2">Cancel</button></div>
      </section>}
      {/* Sticky Header */}
      <div className="bg-background/80 backdrop-blur-md top-28 z-30 border-b border-border px-4 py-3 sm:py-6">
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
                className="bg-background p-6 max-[390px]:p-4 rounded-xl border border-border flex flex-row items-center gap-4 max-[390px]:gap-3 hover:border-primary/30 transition-colors group relative"
              >
                <div className="absolute -top-3 left-6 flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 shadow-sm">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Code</span>
                  {editingSubjectId === sub.id ? (
                    <input
                      type="text"
                      value={sub.code || ''}
                      onChange={(e) => store.updateSubject(sub.id, { code: e.target.value })}
                      placeholder="ASF 1102"
                      className="w-24 max-[390px]:w-20 rounded-md border border-border bg-background px-1 py-0.5 text-[10px] font-bold text-primary outline-none focus:ring-2 focus:ring-primary/40 max-[390px]:text-[9px]"
                    />
                  ) : (
                    <span className="w-24 truncate text-[10px] font-bold text-primary max-[390px]:w-20 max-[390px]:text-[9px]">{sub.code || 'No code'}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 max-[390px]:mb-0.5">
                    {editingSubjectId === sub.id ? (
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) => store.updateSubject(sub.id, { name: e.target.value })}
                        className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1 text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-primary/40 sm:text-base"
                      />
                    ) : (
                      <p className="w-full truncate text-xs font-bold text-foreground sm:text-base">{sub.name}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs leading-5 text-muted-foreground sm:text-sm">
                    {editingSubjectId === sub.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={sub.units}
                          onChange={(e) => store.updateSubject(sub.id, { units: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)) })}
                          className="w-16 rounded-lg border border-border bg-background p-1 text-xs font-bold outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm"
                        />
                        <span>Units</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 px-2 -ml-2">
                        <span>{sub.units} Units</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 max-[390px]:gap-2">
                  <PredictDropdown
                    label={`Grade for ${sub.code || 'subject'} ${sub.name}`}
                    ariaLabel={`Grade for ${sub.code || 'subject'} ${sub.name}`}
                    value={sub.grade}
                    options={gradeOptions}
                    onChange={(value) => handleGradeChange(sub.id, value as Grade)}
                    className="w-20 shrink-0 sm:w-32"
                    triggerClassName="!min-h-9 sm:!min-h-11"
                    menuClassName="!left-auto min-w-[9rem]"
                    showLabel={false}
                  />
                  <button
                    type="button"
                    onClick={() => setEditingSubjectId(editingSubjectId === sub.id ? null : sub.id)}
                    aria-label={editingSubjectId === sub.id ? `Save ${sub.name}` : `Edit ${sub.name}`}
                    title={editingSubjectId === sub.id ? 'Save subject details' : 'Edit subject details'}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {editingSubjectId === sub.id ? <Check className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
                  </button>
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

      <ConfirmationModal
        isOpen={showCloudSavePrompt}
        title="Continue with Google?"
        message="Your changes are saved automatically in this browser. Continue with Google to save a cloud copy and access your progress on other devices."
        confirmText="Continue"
        cancelText="Cancel"
        onConfirm={continueToCloudSave}
        onCancel={() => setShowCloudSavePrompt(false)}
      />

      {(currentSemQpiData.hasExcludedFailure || cumulativeQpiData.hasExcludedFailure) && <p role="status" className="px-4 pb-4 text-sm text-amber-700">An F or FD in ASF/NSTP might block honors.</p>}
      <p className="px-4 pb-4 text-sm text-muted-foreground flex justify-center">Graduation honors are estimates; residency and University requirements are not verified.</p>
      {/* Fixed Bottom Bar Dashboard */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50 shadow-2xl backdrop-blur-lg bg-background/90">
        <div className="container mx-auto px-4 py-2 sm:py-4 max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="grid grid-cols-3 w-full sm:flex sm:w-auto gap-2 sm:gap-8 items-center pb-1 sm:pb-0">
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Semester</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{formatQpi(currentSemQpiData.qpi)}</p>
                {semHonors && <span className="text-[8px] sm:text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full">{semHonors}</span>}
              </div>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left border-x border-border sm:border-none px-2">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Yearly</p>
              <p className="text-lg sm:text-3xl font-black text-foreground mt-0.5">
                {formatQpi(calculateAnnualQPI(store.subjects)[activeYear]?.qpi || 0)}
              </p>
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <p className="text-[8px] sm:text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Cumulative</p>
              <div className="flex flex-col sm:flex-row items-center sm:items-baseline gap-0.5 sm:gap-1 mt-0.5">
                <p className="text-lg sm:text-3xl font-black text-foreground">{formatQpi(cumulativeQpiData.qpi)}</p>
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
