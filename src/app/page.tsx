import Link from 'next/link'
import { Sparkles, Upload, Edit3, Heart, MessageSquare, Disc as Discord } from 'lucide-react'
import { ProgramSelector } from '@/components/ProgramSelector'
import { RecentActivity } from '@/components/RecentActivity'
import { LandingFooter } from '@/components/LandingFooter'
import { getAllPresets } from '@/lib/curriculums'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const session = await getServerSession(authOptions)
  const presets = await getAllPresets()
  
  let serverRecent = null
  if (session?.user?.id) {
    const latest = await prisma.userProgress.findFirst({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' }
    })
    
    if (latest) {
      const data = latest.data as any
      serverRecent = {
        id: latest.coursePresetId || '',
        name: data.programName || 'Custom Program',
        updatedAt: latest.updatedAt.toISOString()
      }
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-start px-4 pt-32 pb-6 bg-background text-foreground relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] -z-10" />

      {/* Hero Content */}
      <div className="w-full max-w-2xl flex flex-col items-center text-center space-y-4">
        <div className="flex flex-col items-center space-y-4">
          <span className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
            AdDU QPI Calculator
          </span>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            Plot Your Academic Journey
          </h1>
          <p className="text-sm md:text-base text-muted-foreground max-w-md">
            Select your program to get started, or create your own custom curriculum.
          </p>
        </div>

        {/* Resume Card (Dynamic) */}
        <RecentActivity serverRecent={serverRecent} />

        {/* Program Selector */}
        <div className="w-full">
          <ProgramSelector presets={presets} />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <button className="flex items-center justify-center gap-2 h-14 bg-muted/20 border border-border rounded-xl text-sm font-semibold text-foreground hover:bg-muted/30 hover:border-primary/30 transition-all">
            <Upload className="h-4 w-4 text-primary" />
            Import from SIS
          </button>
          <Link href="/calculator?new=true" className="flex items-center justify-center gap-2 h-14 bg-muted/20 border border-border rounded-xl text-sm font-semibold text-foreground hover:bg-muted/30 hover:border-primary/30 transition-all">
            <Edit3 className="h-4 w-4 text-primary" />
            Custom Program
          </Link>
        </div>
      </div>

      <LandingFooter />
    </div>
  )
}
