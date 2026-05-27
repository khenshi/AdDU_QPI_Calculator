'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, PencilLine, Plus } from 'lucide-react'
import type { SimulatorScenarioDto } from '@/lib/simulator/types'

type ScenarioSummary = {
  projectedQpi: number
  projectedUnits: number
  honors: string[]
}

type Props = {
  scenarios: SimulatorScenarioDto[]
  activeScenarioId: string
  onSelectScenario: (scenarioId: string) => void
  onCreateScenario: () => void
  onRenameScenario: (scenarioId: string, name: string) => void
  scenarioSummaries: Record<string, ScenarioSummary>
}

export function SimulatorScenarioSwitcher({ scenarios, activeScenarioId, onSelectScenario, onCreateScenario, onRenameScenario, scenarioSummaries }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [editingScenario, setEditingScenario] = useState<SimulatorScenarioDto | null>(null)
  const [draftName, setDraftName] = useState('')
  const dropdownRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const activeScenario = useMemo(() => scenarios.find((scenario) => scenario.id === activeScenarioId) || scenarios[0] || null, [activeScenarioId, scenarios])

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [])

  useEffect(() => {
    if (!editingScenario) return
    setDraftName(editingScenario.name)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }, [editingScenario])

  const closeEditor = () => {
    setEditingScenario(null)
    setDraftName('')
  }

  const saveScenarioName = () => {
    const nextName = draftName.trim()
    if (!editingScenario || !nextName) return
    onRenameScenario(editingScenario.id, nextName)
    closeEditor()
  }

  return (
    <section className="w-full rounded-3xl border border-border bg-background/90 p-2.5 sm:p-3 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.3)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:justify-between">
        <div ref={dropdownRef} className="relative min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-background px-3 py-2.5 text-left transition-all hover:border-primary/30 hover:bg-primary/5"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
          >
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-[0.22em] text-muted-foreground">Simulation</p>
              <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                <span className="truncate text-sm font-black text-foreground sm:text-base">{activeScenario?.name || 'No simulation'}</span>
                {activeScenario && <span className="rounded-full bg-muted/60 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] text-muted-foreground">{activeScenario.status}</span>}
              </div>
            </div>
            <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>

          {isOpen && (
            <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-border bg-background shadow-[0_24px_80px_-48px_rgba(0,0,0,0.45)]">
              <div className="max-h-72 overflow-auto p-1.5">
                {scenarios.map((scenario) => {
                  const summary = scenarioSummaries[scenario.id] || { projectedQpi: 0, projectedUnits: 0, honors: [] }
                  const isActive = scenario.id === activeScenarioId

                  return (
                    <div
                      key={scenario.id}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 transition-all ${isActive ? 'border-primary/30 bg-primary/5' : 'border-transparent hover:border-primary/20 hover:bg-muted/40'}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectScenario(scenario.id)
                          setIsOpen(false)
                        }}
                        className="min-w-0 flex-1 text-left"
                        aria-label={`Select ${scenario.name}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-black text-foreground">{scenario.name}</span>
                          {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                          <span>{scenario.status}</span>
                          <span>QPI {summary.projectedQpi.toFixed(2)}</span>
                          <span>{summary.projectedUnits.toFixed(1)} units</span>
                          {summary.honors.length > 0 && <span className="truncate">{summary.honors[0]}</span>}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingScenario(scenario)
                          setIsOpen(false)
                        }}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
                        aria-label={`Edit ${scenario.name}`}
                        title={`Edit ${scenario.name}`}
                      >
                        <PencilLine className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCreateScenario}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-background px-3 py-2.5 text-sm font-bold text-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary sm:min-w-32"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {editingScenario && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeEditor} aria-label="Close edit scenario dialog" />
          <div className="relative z-101 w-full max-w-md rounded-4xl border border-border bg-background p-6 shadow-[0_36px_120px_-48px_rgba(0,0,0,0.55)]">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-muted-foreground">Edit Scenario</p>
            <h3 className="mt-2 text-xl font-black tracking-tight text-foreground">Rename scenario</h3>
            <label className="mt-5 block">
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-muted-foreground">Scenario name</span>
              <input
                ref={inputRef}
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveScenarioName()
                  if (event.key === 'Escape') closeEditor()
                }}
                className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground outline-none transition-all placeholder:text-muted-foreground/40 focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                placeholder="Scenario name"
              />
            </label>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-2xl border border-border px-4 py-2.5 text-sm font-bold text-foreground transition-all hover:bg-muted/40"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveScenarioName}
                disabled={!draftName.trim()}
                className="rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default SimulatorScenarioSwitcher