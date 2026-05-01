'use client'

import Link from 'next/link'
import { GraduationCap, Moon, Sun, LayoutDashboard, LogOut, LogIn, User as UserIcon } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { useSession, signIn, signOut } from 'next-auth/react'

export function Navbar() {
  const { theme, setTheme } = useTheme()
  const { data: session, status } = useSession()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch
  useEffect(() => setMounted(true), [])

  return (
    <nav className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-7xl">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <span className="font-bold text-base tracking-tight text-primary">AdDU QPI Calculator</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Theme Toggle */}
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="text-muted-foreground hover:text-primary transition-colors p-2 rounded-xl hover:bg-muted/50 border border-transparent hover:border-border"
            aria-label="Toggle Theme"
          >
            {mounted && (theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />)}
            {!mounted && <div className="h-4 w-4" />}
          </button>

          {/* Auth Section */}
          {mounted && (
            <>
              {status === 'authenticated' ? (
                <div className="flex items-center gap-2 sm:gap-4">
                  <Link 
                    href="/dashboard"
                    className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                  >
                    <LayoutDashboard className="h-4 w-4 text-primary" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </Link>
                  <button 
                    onClick={() => signOut()}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                  {session.user?.image ? (
                    <img src={session.user.image} alt="Profile" className="h-8 w-8 rounded-full border border-border" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-border">
                      <UserIcon className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </div>
              ) : (
                <button 
                  onClick={() => signIn('google')}
                  className="flex items-center gap-2 px-5 py-2 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Log In</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
