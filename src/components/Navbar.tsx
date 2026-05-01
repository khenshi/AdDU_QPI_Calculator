'use client'

import Link from 'next/link'
import { GraduationCap, Moon } from 'lucide-react'
import { useState } from 'react'

export function Navbar() {

  return (
    <nav className="border-b border-border bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-7xl">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <span className="font-bold text-base tracking-tight text-primary">AdDU QPI Calculator</span>
        </Link>

        <div className="flex items-center gap-6">
          <button className="text-muted-foreground hover:text-primary transition-colors p-1.5 rounded-lg hover:bg-muted">
            <Moon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </nav>
  )
}
