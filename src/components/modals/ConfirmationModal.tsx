'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle } from 'lucide-react'
import { useEffect } from 'react'

interface ConfirmationModalProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  isDangerous?: boolean
  messageBelow?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDangerous = false,
  messageBelow = false,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  
  // Prevent scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => { document.body.style.overflow = 'unset' }
  }, [isOpen])

  // Explicit button class constants to ensure Tailwind picks up both variants
  const dangerButtonClasses = 'px-4 py-2 text-sm font-bold rounded-xl text-white transition-all active:scale-95 bg-red-500 hover:bg-red-600 ring-1 ring-red-500/10'
  const primaryButtonClasses = 'px-4 py-2 text-sm font-bold rounded-xl text-white transition-all active:scale-95 bg-primary hover:bg-primary/90 ring-1 ring-primary/10'

  return (
    <AnimatePresence>
      {isOpen && (
        /* Increased z-index to 100 to stay above Navbar */
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          
          {/* Backdrop with Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Content - Use relative to stay inside the flex center */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-background border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 z-[101]"
          >
            {messageBelow ? (
              <>
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg shrink-0 ${isDangerous ? 'bg-red-500/10' : 'bg-primary/10'}`}>
                    <AlertCircle className={`h-6 w-6 ${isDangerous ? 'text-red-500' : 'text-primary'}`} />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">{title}</h2>
                </div>
                <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{message}</p>
              </>
            ) : (
              <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg shrink-0 ${isDangerous ? 'bg-red-500/10' : 'bg-primary/10'}`}>
                  <AlertCircle className={`h-6 w-6 ${isDangerous ? 'text-red-500' : 'text-primary'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-foreground mb-1">{title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-8 justify-end">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-bold rounded-xl border border-border text-foreground hover:bg-muted/50 transition-all active:scale-95"
              >
                {cancelText}
              </button>
              <button
                onClick={onConfirm}
                className={isDangerous ? dangerButtonClasses : primaryButtonClasses}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
