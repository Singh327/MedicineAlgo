import type { RiskLabel, Severity } from '@/lib/pharmacogenomics'
import { ShieldCheck, ShieldAlert, AlertTriangle, Ban, HelpCircle } from 'lucide-react'

const RISK_CONFIG: Record<
  RiskLabel,
  { bg: string; text: string; border: string; icon: React.ElementType }
> = {
  Safe: { bg: 'bg-safe/10', text: 'text-safe', border: 'border-safe/30', icon: ShieldCheck },
  'Adjust Dosage': { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/30', icon: ShieldAlert },
  Toxic: { bg: 'bg-danger/10', text: 'text-danger', border: 'border-danger/30', icon: AlertTriangle },
  Ineffective: { bg: 'bg-danger/10', text: 'text-danger', border: 'border-danger/30', icon: Ban },
  Unknown: { bg: 'bg-muted', text: 'text-muted-foreground', border: 'border-border', icon: HelpCircle },
}

const SEVERITY_BAR: Record<Severity, { width: string; color: string }> = {
  none: { width: 'w-1/5', color: 'bg-safe' },
  low: { width: 'w-2/5', color: 'bg-safe' },
  moderate: { width: 'w-3/5', color: 'bg-warning' },
  high: { width: 'w-4/5', color: 'bg-danger' },
  critical: { width: 'w-full', color: 'bg-danger' },
}

export function RiskBadge({ risk }: { risk: RiskLabel }) {
  const config = RISK_CONFIG[risk]
  const Icon = config.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${config.bg} ${config.text} ${config.border}`}
    >
      <Icon className="h-4 w-4" />
      {risk}
    </span>
  )
}

export function SeverityBar({ severity }: { severity: Severity }) {
  const config = SEVERITY_BAR[severity]
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium capitalize text-muted-foreground">
        {severity}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all ${config.width} ${config.color}`}
        />
      </div>
    </div>
  )
}

export function ConfidenceScore({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-16 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-mono text-muted-foreground">{pct}%</span>
    </div>
  )
}
