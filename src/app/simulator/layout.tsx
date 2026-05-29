import { SimulatorSharedHeader } from '@/components/simulator/SimulatorHeader'

export default function SimulatorLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex-1 flex flex-col">
      <SimulatorSharedHeader>{children}</SimulatorSharedHeader>
    </div>
  )
}