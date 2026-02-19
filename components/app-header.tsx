import { Activity } from 'lucide-react'

export function AppHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Activity className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              PharmacoGen AI
            </h1>
            <p className="text-xs text-muted-foreground">
              Pharmacogenomic Risk Analysis
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-safe/10 px-2.5 py-0.5 text-xs font-medium text-safe">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-safe" />
            System Active
          </span>
        </div>
      </div>
    </header>
  )
}
