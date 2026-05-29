'use client'

import { Upload } from 'lucide-react'

export function ImportFeatureButton() {
  return (
    <button
      onClick={() => window.alert('Import from SIS is a future feature. Stay tuned!')}
      className="flex items-center justify-center gap-2 h-14 bg-muted/20 border border-border rounded-xl text-sm font-semibold text-foreground hover:bg-muted/30 hover:border-primary/30 transition-all"
      type="button"
    >
      <Upload className="h-4 w-4 text-primary" />
      Import from SIS
    </button>
  )
}
