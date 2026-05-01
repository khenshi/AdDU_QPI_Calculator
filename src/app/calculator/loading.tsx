'use client'

import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'

export default function Loading() {
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-[100] flex flex-col items-center justify-center">
      <div className="relative">
        {/* Outer Glow Ring */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.3, 0.1]
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute inset-0 bg-primary rounded-full blur-2xl"
        />
        
        {/* Pulsing Icon Container */}
        <motion.div
          initial={{ y: 0 }}
          animate={{ y: [-10, 0, -10] }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="relative bg-white border border-border p-6 rounded-3xl shadow-2xl shadow-primary/10 flex flex-col items-center gap-4"
        >
          <div className="bg-primary/5 p-4 rounded-2xl text-primary">
            <GraduationCap className="h-10 w-10" />
          </div>
          
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-sm font-bold text-foreground tracking-tight">Preparing Curriculum</h3>
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ 
                    scale: [1, 1.5, 1],
                    opacity: [0.3, 1, 0.3]
                  }}
                  transition={{ 
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.2
                  }}
                  className="w-1.5 h-1.5 bg-primary rounded-full"
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
      
      <p className="mt-8 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] animate-pulse">
        Plotting your academic journey...
      </p>
    </div>
  )
}
