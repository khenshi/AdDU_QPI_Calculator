'use client'

import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'

export default function PageLoading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[calc(100dvh-7rem)] flex-1 flex-col items-center justify-center bg-background px-4">
      <div className="relative">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full bg-primary blur-2xl"
        />
        <motion.div
          initial={{ y: 0 }}
          animate={{ y: [-10, 0, -10] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative flex flex-col items-center gap-4 rounded-3xl border border-border bg-white p-6 shadow-2xl shadow-primary/10"
        >
          <div className="rounded-2xl bg-primary/5 p-4 text-primary">
            <GraduationCap className="h-10 w-10" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-sm font-bold tracking-tight text-foreground">Preparing Curriculum</h3>
            <div className="flex gap-1" aria-hidden="true">
              {[0, 1, 2].map(index => <motion.div key={index} animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: index * 0.2 }} className="h-1.5 w-1.5 rounded-full bg-primary" />)}
            </div>
          </div>
        </motion.div>
      </div>
      <p className="mt-8 animate-pulse text-center text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Plotting your academic journey...</p>
    </div>
  )
}
