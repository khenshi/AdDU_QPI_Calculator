'use client'

import { useState } from 'react'
import { MessageSquare, Code2 } from 'lucide-react'
import { FeedbackModal } from '../modals/FeedbackModal'

export function LandingFooter() {
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)

  return (
    <>
      <footer className="mt-auto pt-8 w-full max-w-7xl border-t border-border/50 pt-6 pb-2 flex flex-col sm:flex-row items-center justify-between gap-1">
        <div className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
          Made by
          <a href="https://facebook.com/khenisawsomeza" target="_blank" className="text-primary hover:underline font-bold ml-1">Khen</a>
        </div>

        <div className="flex items-center gap-2 bg-muted/50 p-1.5 rounded-xl border border-border">
          <button
            onClick={() => setIsFeedbackOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 text-muted-foreground hover:text-foreground rounded-lg text-xs font-semibold transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Feedback
          </button>
          <a
            href="https://github.com/khenisawsomeza"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 text-muted-foreground hover:text-foreground rounded-lg text-xs font-semibold transition-colors"
          >
            <Code2 className="h-3.5 w-3.5" />
            GitHub
          </a>
        </div>
      </footer>

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />
    </>
  )
}
