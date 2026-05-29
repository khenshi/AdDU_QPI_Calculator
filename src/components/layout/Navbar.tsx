'use client'

/* eslint-disable react-hooks/set-state-in-effect */

import Link from 'next/link'
import { GraduationCap, Moon, Sun, LayoutDashboard, LogOut, LogIn, User as UserIcon, Menu, ChartColumnIncreasing } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { useSession, signIn, signOut } from 'next-auth/react'
import { ConfirmationModal } from '../modals/ConfirmationModal'

export function Navbar() {
  const { theme, setTheme } = useTheme()
  const { data: session, status } = useSession()
  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMobileView, setIsMobileView] = useState(false)
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)')
    const syncView = () => setIsMobileView(media.matches)

    syncView()
    media.addEventListener('change', syncView)

    return () => media.removeEventListener('change', syncView)
  }, [])

  useEffect(() => {
    if (!isMobileView) {
      setMobileMenuOpen(false)
    }
  }, [isMobileView, status])

  const handleSignOut = () => {
    setShowSignOutConfirm(true)
  }

  const confirmSignOut = () => {
    setShowSignOutConfirm(false)
    setMobileMenuOpen(false)
    signOut()
  }

  return (
    <>
    <nav className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-7xl">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <span className="font-bold text-base tracking-tight text-primary">AdDU QPI Calculator</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4 relative">
          {mounted && (
            <>
              {status === 'authenticated' ? (
                /* --- AUTHENTICATED VIEW --- */
                <>
                  <div className="hidden sm:flex items-center gap-2 sm:gap-4">
                    <button
                      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                      className="inline-flex text-muted-foreground hover:text-primary transition-colors p-2 rounded-xl hover:bg-muted/50 border border-transparent hover:border-border"
                    >
                      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </button>

                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <LayoutDashboard className="h-4 w-4 text-primary" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/calculator"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <GraduationCap className="h-4 w-4 text-primary" />
                      <span>Grades</span>
                    </Link>

                    <Link
                      href="/simulator"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <ChartColumnIncreasing className="h-4 w-4 text-primary" />
                      <span>QPI Simulator</span>
                    </Link>
                    
                    <button
                      onClick={handleSignOut}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>

                    {session.user?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={session.user.image} alt="Profile" className="h-8 w-8 rounded-full border border-border" />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center border border-border">
                        <UserIcon className="h-4 w-4 text-primary" />
                      </div>
                    )}
                  </div>

                  {/* Mobile Menu Button - Authenticated */}
                  {isMobileView && (
                    <div className="relative sm:hidden">
                      <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="inline-flex items-center justify-center p-2 rounded-xl border border-border text-muted-foreground"
                      >
                        <Menu className="h-4 w-4" />
                      </button>
                       {mobileMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-52 bg-background border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            {theme === 'dark' ? <Sun className="h-4 w-4 text-primary" /> : <Moon className="h-4 w-4 text-primary" />}
                            <span className="truncate">{theme === 'dark' ? 'Light Mode' : 'Night Mode'}</span>
                          </button>
                          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <LayoutDashboard className="h-4 w-4 text-primary" />
                            <span className="truncate">Dashboard</span>
                          </Link>
                          <Link href="/calculator" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <GraduationCap className="h-4 w-4 text-primary" />
                            <span className="truncate">Grades</span>
                          </Link>
                          <Link href="/simulator" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <ChartColumnIncreasing className="h-4 w-4 text-primary" />
                            <span className="truncate">QPI Simulator</span>
                          </Link>
                          <button onClick={() => { setMobileMenuOpen(false); handleSignOut(); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10 transition-colors whitespace-nowrap overflow-hidden">
                            <LogOut className="h-4 w-4" />
                            <span className="truncate">Logout</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* --- UNAUTHENTICATED VIEW --- */
                <>
                  <div className="hidden sm:flex items-center gap-2 sm:gap-4">
                    <button
                      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                      className="inline-flex text-muted-foreground hover:text-primary transition-colors p-2 rounded-xl hover:bg-muted/50 border border-transparent hover:border-border"
                    >
                      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </button>

                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <LayoutDashboard className="h-4 w-4 text-primary" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/calculator"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-foreground hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <GraduationCap className="h-4 w-4 text-primary" />
                      <span>Grades</span>
                    </Link>

                    <Link
                      href="/simulator"
                      className="flex items-center gap-2 px-5 py-2 bg-muted/30 text-foreground text-sm font-bold rounded-xl hover:bg-muted/50 transition-all border border-transparent hover:border-border"
                    >
                      <ChartColumnIncreasing className="h-4 w-4 text-primary" />
                      <span>QPI Simulator</span>
                    </Link>

                    <button
                      onClick={() => signIn('google')}
                      className="flex items-center gap-2 px-5 py-2 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Log In</span>
                    </button>
                  </div>

                  {/* Mobile Menu Button - Unauthenticated */}
                  {isMobileView && (
                    <div className="relative sm:hidden">
                      <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="inline-flex items-center justify-center p-2 rounded-xl border border-border text-muted-foreground"
                      >
                        <Menu className="h-4 w-4" />
                      </button>
                      {mobileMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-52 bg-background border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                          <button
                            onClick={() => {
                              setTheme(theme === 'dark' ? 'light' : 'dark')
                              setMobileMenuOpen(false)
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden"
                          >
                            {theme === 'dark' ? <Sun className="h-4 w-4 text-primary" /> : <Moon className="h-4 w-4 text-primary" />}
                            <span className="truncate">{theme === 'dark' ? 'Light Mode' : 'Night Mode'}</span>
                          </button>
                          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <LayoutDashboard className="h-4 w-4 text-primary" />
                            <span className="truncate">Dashboard</span>
                          </Link>
                          <Link href="/calculator" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <GraduationCap className="h-4 w-4 text-primary" />
                            <span className="truncate">Grades</span>
                          </Link>
                          <Link href="/simulator" onClick={() => setMobileMenuOpen(false)} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden">
                            <ChartColumnIncreasing className="h-4 w-4 text-primary" />
                            <span className="truncate">QPI Simulator</span>
                          </Link>
                          <button
                            onClick={() => {
                              setMobileMenuOpen(false)
                              signIn('google')
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap overflow-hidden"
                          >
                            <LogIn className="h-4 w-4 text-primary" />
                            <span className="truncate">Log In</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
    <ConfirmationModal
        isOpen={showSignOutConfirm}
        title="Sign Out?"
        message="Are you sure you want to sign out? You'll need to log in again to access your progress."
        confirmText="Sign Out"
        cancelText="Cancel"
        isDangerous={true}
        onConfirm={confirmSignOut}
        onCancel={() => setShowSignOutConfirm(false)}
      />
      </>
  )
}
