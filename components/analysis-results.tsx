'use client'

import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Dna,
  FlaskConical,
  FileText,
  Stethoscope,
  Brain,
  BarChart3,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { RiskBadge, SeverityBar, ConfidenceScore } from './risk-badge'
import { toast } from 'sonner'

interface DrugResult {
  patient_id: string
  drug: string
  timestamp: string
  risk_assessment: {
    risk_label: string
    confidence_score: number
    severity: string
  }
  pharmacogenomic_profile: {
    primary_gene: string
    diplotype: string
    phenotype: string
    detected_variants: Array<{
      rsid: string
      gene: string
      chromosome: string
      position: number
      ref_allele: string
      alt_allele: string
      genotype: string
      clinical_significance: string
      star_allele: string
    }>
  }
  clinical_recommendation: {
    action: string
    dosing_guidance: string
    alternative_drugs: string[]
    monitoring_parameters: string[]
    cpic_guideline_reference: string
  }
  llm_generated_explanation?: {
    summary: string
    mechanism_of_interaction: string
    variant_specific_effects: string
    confidence_explanation: string
    citations: string[]
  }
  quality_metrics: {
    vcf_parsing_success: boolean
    variants_detected: number
    pharmacogenes_analyzed: number
    analysis_confidence: number
  }
}

interface AnalysisResultsProps {
  data: {
    success: boolean
    patient_id: string
    total_variants_parsed: number
    results: DrugResult[]
  }
}

export function AnalysisResults({ data }: AnalysisResultsProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    toast.success('JSON copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pharmacogenomic-report-${data.patient_id}-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report downloaded')
  }

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Analysis Report
              </CardTitle>
              <CardDescription className="mt-1">
                Patient: <span className="font-mono text-foreground">{data.patient_id}</span>{' '}
                | Variants Parsed: <span className="font-mono text-foreground">{data.total_variants_parsed}</span>{' '}
                | Drugs Analyzed: <span className="font-mono text-foreground">{data.results.length}</span>
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy}>
                {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Per-Drug Results */}
      {data.results.map((result, idx) => (
        <DrugResultCard key={`${result.drug}-${idx}`} result={result} />
      ))}
    </div>
  )
}

function DrugResultCard({ result }: { result: DrugResult }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <Card className="overflow-hidden">
      {/* Drug Header with Risk */}
      <div
        className="flex cursor-pointer items-center justify-between px-6 py-4"
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setExpanded(!expanded)
        }}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <FlaskConical className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">{result.drug}</h3>
            <p className="text-xs text-muted-foreground">
              {result.pharmacogenomic_profile.primary_gene} | {result.pharmacogenomic_profile.diplotype} | {result.pharmacogenomic_profile.phenotype}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <RiskBadge risk={result.risk_assessment.risk_label as never} />
          {expanded ? (
            <ChevronUp className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
      </div>

      {expanded && (
        <CardContent className="space-y-6 border-t border-border pt-6">
          {/* Risk Assessment */}
          <section>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <BarChart3 className="h-4 w-4 text-primary" />
              Risk Assessment
            </h4>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-secondary/30 p-3">
                <p className="text-xs text-muted-foreground">Risk Label</p>
                <div className="mt-1">
                  <RiskBadge risk={result.risk_assessment.risk_label as never} />
                </div>
              </div>
              <div className="rounded-lg border border-border bg-secondary/30 p-3">
                <p className="text-xs text-muted-foreground">Confidence</p>
                <div className="mt-2">
                  <ConfidenceScore score={result.risk_assessment.confidence_score} />
                </div>
              </div>
              <div className="rounded-lg border border-border bg-secondary/30 p-3">
                <p className="text-xs text-muted-foreground">Severity</p>
                <div className="mt-2">
                  <SeverityBar severity={result.risk_assessment.severity as never} />
                </div>
              </div>
            </div>
          </section>

          <Separator />

          {/* Pharmacogenomic Profile */}
          <section>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Dna className="h-4 w-4 text-primary" />
              Pharmacogenomic Profile
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Primary Gene</p>
                <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                  {result.pharmacogenomic_profile.primary_gene}
                </p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Diplotype</p>
                <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                  {result.pharmacogenomic_profile.diplotype}
                </p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Phenotype</p>
                <Badge variant="secondary" className="mt-1">
                  {result.pharmacogenomic_profile.phenotype}
                </Badge>
              </div>
            </div>

            {/* Detected Variants Table */}
            {result.pharmacogenomic_profile.detected_variants.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm" role="table">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50">
                      <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">RSID</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Gene</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Star Allele</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Genotype</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-muted-foreground">Significance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.pharmacogenomic_profile.detected_variants.map((v, i) => (
                      <tr key={i} className="border-b border-border/50 last:border-b-0">
                        <td className="px-3 py-2 font-mono text-xs text-foreground">{v.rsid}</td>
                        <td className="px-3 py-2 font-mono text-xs text-foreground">{v.gene}</td>
                        <td className="px-3 py-2 font-mono text-xs text-foreground">{v.star_allele}</td>
                        <td className="px-3 py-2 font-mono text-xs text-foreground">{v.genotype}</td>
                        <td className="px-3 py-2 text-xs text-muted-foreground">{v.clinical_significance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <Separator />

          {/* Clinical Recommendation */}
          <section>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Stethoscope className="h-4 w-4 text-primary" />
              Clinical Recommendation
            </h4>
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-secondary/30 p-4">
                <p className="text-xs font-medium text-muted-foreground">Action</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {result.clinical_recommendation.action}
                </p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs font-medium text-muted-foreground">Dosing Guidance</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {result.clinical_recommendation.dosing_guidance}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {result.clinical_recommendation.alternative_drugs.length > 0 && (
                  <div className="rounded-lg border border-border p-4">
                    <p className="text-xs font-medium text-muted-foreground">Alternative Drugs</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {result.clinical_recommendation.alternative_drugs.map((drug) => (
                        <Badge key={drug} variant="outline" className="text-xs">
                          {drug}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs font-medium text-muted-foreground">Monitoring Parameters</p>
                  <ul className="mt-2 space-y-1">
                    {result.clinical_recommendation.monitoring_parameters.map((param) => (
                      <li key={param} className="text-xs text-foreground">
                        {'- '}{param}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Reference: {result.clinical_recommendation.cpic_guideline_reference}
              </p>
            </div>
          </section>

          {/* LLM Explanation */}
          {result.llm_generated_explanation && (
            <>
              <Separator />
              <section>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Brain className="h-4 w-4 text-primary" />
                  AI-Generated Explanation
                </h4>
                <div className="space-y-3">
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                    <p className="text-sm leading-relaxed text-foreground">
                      {result.llm_generated_explanation.summary}
                    </p>
                  </div>
                  {result.llm_generated_explanation.mechanism_of_interaction && (
                    <div className="rounded-lg border border-border p-4">
                      <p className="text-xs font-medium text-muted-foreground">Mechanism of Interaction</p>
                      <p className="mt-1 text-sm leading-relaxed text-foreground">
                        {result.llm_generated_explanation.mechanism_of_interaction}
                      </p>
                    </div>
                  )}
                  {result.llm_generated_explanation.variant_specific_effects && (
                    <div className="rounded-lg border border-border p-4">
                      <p className="text-xs font-medium text-muted-foreground">Variant-Specific Effects</p>
                      <p className="mt-1 text-sm leading-relaxed text-foreground">
                        {result.llm_generated_explanation.variant_specific_effects}
                      </p>
                    </div>
                  )}
                  {result.llm_generated_explanation.citations?.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Citations: {result.llm_generated_explanation.citations.join('; ')}
                    </p>
                  )}
                </div>
              </section>
            </>
          )}

          {/* Quality Metrics */}
          <Separator />
          <section>
            <h4 className="mb-3 text-xs font-medium text-muted-foreground">Quality Metrics</h4>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span>
                VCF Parsed:{' '}
                <span className={result.quality_metrics.vcf_parsing_success ? 'text-safe' : 'text-danger'}>
                  {result.quality_metrics.vcf_parsing_success ? 'Success' : 'Failed'}
                </span>
              </span>
              <span>
                Variants Detected:{' '}
                <span className="font-mono text-foreground">{result.quality_metrics.variants_detected}</span>
              </span>
              <span>
                Genes Analyzed:{' '}
                <span className="font-mono text-foreground">{result.quality_metrics.pharmacogenes_analyzed}</span>
              </span>
              <span>
                Analysis Confidence:{' '}
                <span className="font-mono text-foreground">
                  {Math.round(result.quality_metrics.analysis_confidence * 100)}%
                </span>
              </span>
            </div>
          </section>
        </CardContent>
      )}
    </Card>
  )
}
