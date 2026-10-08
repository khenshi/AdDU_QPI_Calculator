'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type PredictDropdownOption = { value: string; label: string; mobileLabel?: string }

type Props = {
  label: string
  value: string
  options: PredictDropdownOption[]
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
  triggerClassName?: string
  menuClassName?: string
  showLabel?: boolean
}

export function PredictDropdown({ label, value, options, onChange, placeholder = 'Choose an option', ariaLabel, className = '', triggerClassName = '', menuClassName = '', showLabel = true }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selected = options.find(option => option.value === value)

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  return <div ref={root} className={`relative ${className}`}>
    <span className={showLabel ? 'block text-xs font-medium text-muted-foreground' : 'sr-only'}>{label}</span>
    <button type="button" aria-label={ariaLabel || label} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(current => !current)} className={`${showLabel ? 'mt-1.5' : ''} flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted/80 hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/40 ${triggerClassName}`}>
      <span className="min-w-0 truncate sm:hidden">{selected?.mobileLabel || selected?.label || placeholder}</span>
      <span className="hidden min-w-0 truncate sm:inline">{selected?.label || placeholder}</span>
      <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div id={listId} role="listbox" aria-label={ariaLabel || label} className={`absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-xl border border-border bg-background p-1 shadow-xl ${menuClassName}`}>
      {options.map(option => <button type="button" role="option" aria-selected={option.value === value} key={option.value} onClick={() => { onChange(option.value); setOpen(false) }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${option.value === value ? 'bg-primary/5 font-semibold text-primary' : 'text-foreground hover:bg-muted'}`}>
        <span className="truncate">{option.label}</span>
        {option.value === value && <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
      </button>)}
    </div>}
  </div>
}
