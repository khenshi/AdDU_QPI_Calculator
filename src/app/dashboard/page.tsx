import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { GraduationCap, Calendar, ArrowRight, BookOpen } from 'lucide-react'

type LegacyProgressData = {
  programName?: string
  subjects?: unknown[]
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect('/')
  }

  const savedProgress = await prisma.userProgress.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      subjects: {
        orderBy: { orderIndex: 'asc' }
      }
    }
  })

  return (
    <main className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tight">Your Dashboard</h1>
          <p className="text-muted-foreground mt-2 font-medium">Manage your saved academic journeys</p>
        </div>

        <Link
          href="/"
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
        >
          <PlusIcon className="h-5 w-5" />
          New Calculation
        </Link>
      </div>

      {savedProgress.length === 0 ? (
        <div className="bg-muted/30 border-2 border-dashed border-border rounded-[2.5rem] p-16 text-center">
          <div className="bg-background w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-border">
            <BookOpen className="h-10 w-10 text-primary/40" />
          </div>
          <h3 className="text-xl font-bold text-foreground">No saved courses yet</h3>
          <p className="text-muted-foreground mt-2 max-w-xs mx-auto text-sm">Start a new calculation and save your progress to see it here.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 mt-8 text-primary font-bold hover:underline"
          >
            Get started now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {savedProgress.map((progress) => {
            const legacyData = progress.data as LegacyProgressData | null
            const subjects = progress.subjects.length > 0 ? progress.subjects : legacyData?.subjects || []
            return (
              <Link
                key={progress.id}
                href={`/calculator?presetId=${progress.coursePresetId || ''}`}
                className="group relative bg-background border border-border rounded-[2rem] p-8 hover:border-primary/30 transition-all hover:shadow-2xl hover:shadow-primary/5 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className="bg-primary/5 p-4 rounded-2xl text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                    <GraduationCap className="h-8 w-8" />
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted px-3 py-1.5 rounded-full">
                    <Calendar className="h-3 w-3" />
                    {new Date(progress.updatedAt).toLocaleDateString()}
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                  {progress.programName || legacyData?.programName || 'Custom Program'}
                </h3>

                <div className="flex items-center gap-4 mt-6">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Subjects</span>
                    <span className="text-lg font-black text-foreground">{subjects.length || 0}</span>
                  </div>
                  <div className="w-px h-8 bg-border"></div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Status</span>
                    <span className="text-xs font-bold text-primary italic">Saved & Synced</span>
                  </div>
                </div>

                <div className="absolute bottom-8 right-8 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all">
                  <div className="bg-primary text-white p-2 rounded-full shadow-lg">
                    <ArrowRight className="h-5 w-5" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </main>
  )
}

function PlusIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}
