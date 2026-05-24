'use client'

import { useState } from 'react'
import { MessageSquare, X, Send, CheckCircle2, Loader2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { submitFeedback } from '@/app/actions/feedback'

export function FeedbackModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const [feedback, setFeedback] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!feedback.trim() || isSubmitting) return

    setIsSubmitting(true)
    setError(null)
    const result = await submitFeedback(feedback)
    setIsSubmitting(false)

    if (result.success) {
      setIsSuccess(true)
      setFeedback('')
      setTimeout(() => {
        setIsSuccess(false)
        onClose()
      }, 2000)
    } else {
      setError(result.error || 'Something went wrong. Please try again.')
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200]"
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-background border border-border rounded-3xl shadow-2xl z-[201] p-10 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-xl text-primary">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Share Feedback</h3>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="h-32 flex flex-col items-center justify-center text-center space-y-2"
                  >
                    <div className="bg-green-500/10 p-3 rounded-full text-green-500">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <p className="font-bold text-foreground">Feedback Received!</p>
                    <p className="text-xs text-muted-foreground">Thank you for helping us improve.</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <textarea
                      autoFocus
                      placeholder="What can we improve? Or just say hi!"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className={`w-full h-32 p-4 bg-muted/30 border ${error ? 'border-red-500/50' : 'border-border'} rounded-2xl text-sm focus:outline-none focus:border-primary transition-all resize-none shadow-inner`}
                    />

                    {error && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-2 p-3 bg-red-500/10 text-red-500 rounded-xl text-xs font-bold border border-red-500/20"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {error}
                      </motion.div>
                    )}
                    
                    <button
                      type="submit"
                      disabled={!feedback.trim() || isSubmitting}
                      className="w-full py-4 bg-primary text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {isSubmitting ? 'Sending...' : 'Submit Feedback'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
