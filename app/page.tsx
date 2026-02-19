'use client'

import { useState } from 'react'
import { AppHeader } from '@/components/app-header'
import { UploadForm } from '@/components/upload-form'
import { AnalysisResults } from '@/components/analysis-results'
import { AlertCircle, Dna, ShieldCheck, FlaskConical, Activity } from 'lucide-react'
import { toast } from 'sonner'

interface AnalysisData {
  success: boolean
  patient_id: string
  total_variants_parsed: number
  results: Array<Record<string, unknown>>
}

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false)
  const [results, setResults] = useState<AnalysisData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async (file: File, drugs: string[]) => {
    setIsLoading(true)
    setError(null)
    setResults(null)

    try {
      const formData = new FormData()
      formData.append('vcfFile', file)
      formData.append('drugs', drugs.join(','))

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed')
      }

      setResults(data)
      toast.success(`Analysis complete for ${drugs.length} drug(s)`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Hero Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-foreground text-balance">
            Pharmacogenomic Risk Analysis
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Upload a patient VCF file and select drugs to receive AI-powered pharmacogenomic risk predictions,
            CPIC-aligned dosing recommendations, and clinically actionable guidance.
          </p>
        </div>

        {/* Feature Pills */}
        <div className="mb-8 flex flex-wrap gap-3">
          {[
            { icon: Dna, label: '6 Critical Pharmacogenes' },
            { icon: ShieldCheck, label: 'CPIC Guidelines' },
            { icon: FlaskConical, label: '6 Supported Drugs' },
            { icon: Activity, label: 'AI Explanations' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground"
            >
              <Icon className="h-3.5 w-3.5 text-primary" />
              {label}
            </div>
          ))}
        </div>

        {/* Upload Form */}
        <UploadForm onAnalyze={handleAnalyze} isLoading={isLoading} />

        {/* Error Display */}
        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-medium text-destructive">Analysis Error</p>
              <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="mt-8">
            <AnalysisResults data={results as never} />
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 border-t border-border pb-8 pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            PharmacoGen AI is for research and educational purposes only. Always consult a qualified
            healthcare professional for clinical decisions. Analysis based on CPIC guidelines.
          </p>
        </footer>
      </main>
    </div>
  )
}
