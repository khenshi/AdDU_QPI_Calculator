'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Calendar, ChevronDown, Check } from 'lucide-react'

type SimulatorTermNavigationValue = {
  activeYear: number
  setActiveYear: (year: number) => void
  activeSem: number
  setActiveSem: (semester: number) => void
  isMobileView: boolean
}

const SimulatorTermNavigationContext = createContext<SimulatorTermNavigationValue | null>(null)

export function useSimulatorTermNavigation() {
  const context = useContext(SimulatorTermNavigationContext)

  if (!context) {
    throw new Error('useSimulatorTermNavigation must be used within SimulatorSharedHeader')
  }

  return context
}

export function SimulatorSharedHeader({ children }: { children: React.ReactNode }) {
  const [activeYear, setActiveYear] = useState(1)
  const [activeSem, setActiveSem] = useState(1)
  const [isYearOpen, setIsYearOpen] = useState(false)
  const [isMobileView, setIsMobileView] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)')
    const syncView = () => setIsMobileView(mediaQuery.matches)

    syncView()
    mediaQuery.addEventListener('change', syncView)

    return () => mediaQuery.removeEventListener('change', syncView)
  }, [])

  const contextValue = useMemo(
    () => ({ activeYear, setActiveYear, activeSem, setActiveSem, isMobileView }),
    [activeSem, activeYear, isMobileView]
  )

  return (
    <SimulatorTermNavigationContext.Provider value={contextValue}>
      <div className="sticky top-16 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="container mx-auto max-w-7xl px-4 py-4 sm:py-5 space-y-3">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsYearOpen((current) => !current)}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted px-2.5 py-2 transition-all hover:bg-muted/80 sm:min-w-30 sm:px-3"
              >
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[11px] font-bold text-foreground sm:text-sm">
                    {isMobileView ? `Y${activeYear}` : `Year ${activeYear}`}
                  </span>
                </div>
                <ChevronDown className={`h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground transition-transform ${isYearOpen ? 'rotate-180' : ''}`} />
              </button>

              {isYearOpen && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 min-w-22.5 overflow-hidden rounded-xl border border-border bg-white p-1 shadow-xl">
                  {[1, 2, 3, 4, 5].map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => {
                        setActiveYear(year)
                        setIsYearOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold transition-all ${activeYear === year ? 'bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-primary'}`}
                    >
                      Year {year}
                      {activeYear === year && <Check className="h-3 w-3" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 rounded-xl bg-muted p-0.5 sm:flex-none sm:p-1 justify-center">
              <button
                type="button"
                onClick={() => setActiveSem(1)}
                className={`min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[10px] font-bold transition-all sm:flex-none sm:px-3 sm:text-sm ${activeSem === 1 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                {isMobileView ? '1st' : '1st Sem'}
              </button>
              <button
                type="button"
                onClick={() => setActiveSem(2)}
                className={`min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[10px] font-bold transition-all sm:flex-none sm:px-3 sm:text-sm ${activeSem === 2 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                {isMobileView ? '2nd' : '2nd Sem'}
              </button>
              <button
                type="button"
                onClick={() => setActiveSem(3)}
                className={`min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[10px] font-bold transition-all sm:flex-none sm:px-3 sm:text-sm ${activeSem === 3 ? 'border border-border bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-primary'}`}
              >
                {isMobileView ? 'Sum' : 'Summer'}
              </button>
            </div>
          </div>
        </div>
      </div>
      {children}
    </SimulatorTermNavigationContext.Provider>
  )
}