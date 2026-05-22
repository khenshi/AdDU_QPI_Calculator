export default function Loading() {
  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:py-12 space-y-4 animate-pulse">
      <div className="h-8 w-48 rounded-full bg-muted" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 rounded-[1.75rem] bg-muted/70" />
        <div className="h-28 rounded-[1.75rem] bg-muted/70" />
        <div className="h-28 rounded-[1.75rem] bg-muted/70" />
      </div>
      <div className="h-[28rem] rounded-[2rem] bg-muted/70" />
      <div className="h-72 rounded-[2rem] bg-muted/70" />
    </div>
  )
}
