'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useSession } from 'next-auth/react'

const pages = [{ href: '/dashboard', label: 'Dashboard' }, { href: '/calculator', label: 'Grades' }, { href: '/predict', label: 'Predict' }]

export function AcademicNavigation() {
  const pathname = usePathname()
  const subjects = useCurriculumStore(state => state.subjects)
  const progressId = useCurriculumStore(state => state.progressId)
  const ownerId = useCurriculumStore(state => state.ownerId)
  const { data: session } = useSession()
  const gradesHref = progressId && ownerId === session?.user.id ? `/calculator?progressId=${encodeURIComponent(progressId)}` : subjects.length && (!ownerId || ownerId === session?.user.id) ? '/calculator?local=true' : '/calculator'
  if (!pages.some(page => pathname === page.href)) return null
  return (
    <nav aria-label="Academic pages" className="sticky top-16 z-40 border-b border-border bg-background">
      <div className="container mx-auto flex h-12 max-w-5xl items-stretch gap-2 px-4 sm:gap-6">
        {pages.map(page => <Link key={page.href} href={page.href === '/calculator' ? gradesHref : page.href} aria-current={pathname === page.href ? 'page' : undefined} className={`inline-flex items-center border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary ${pathname === page.href ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>{page.label}</Link>)}
      </div>
    </nav>
  )
}
