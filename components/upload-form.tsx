'use client'

import { useCallback, useState, useRef } from 'react'
import { Upload, FileText, X, AlertCircle, Loader2, TestTube } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const SUPPORTED_DRUGS = [
  'CODEINE',
  'WARFARIN',
  'CLOPIDOGREL',
  'SIMVASTATIN',
  'AZATHIOPRINE',
  'FLUOROURACIL',
]

interface UploadFormProps {
  onAnalyze: (file: File, drugs: string[]) => void
  isLoading: boolean
}

export function UploadForm({ onAnalyze, isLoading }: UploadFormProps) {
  const [file, setFile] = useState<File | null>(null)
  const [selectedDrugs, setSelectedDrugs] = useState<string[]>([])
  const [customDrug, setCustomDrug] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((f: File) => {
    setFileError(null)
    if (!f.name.endsWith('.vcf')) {
      setFileError('Please upload a .vcf file')
      return
    }
    if (f.size > 5 * 1024 * 1024) {
      setFileError('File exceeds 5MB size limit')
      return
    }
    setFile(f)
  }, [])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)
      if (e.dataTransfer.files?.[0]) {
        handleFile(e.dataTransfer.files[0])
      }
    },
    [handleFile]
  )

  const toggleDrug = (drug: string) => {
    setSelectedDrugs((prev) =>
      prev.includes(drug) ? prev.filter((d) => d !== drug) : [...prev, drug]
    )
  }

  const addCustomDrug = () => {
    const drug = customDrug.trim().toUpperCase()
    if (drug && !selectedDrugs.includes(drug)) {
      setSelectedDrugs((prev) => [...prev, drug])
      setCustomDrug('')
    }
  }

  const loadSampleFile = async () => {
    try {
      const response = await fetch('/sample-patient.vcf')
      const text = await response.text()
      const sampleFile = new File([text], 'sample-patient.vcf', { type: 'text/plain' })
      setFile(sampleFile)
      setFileError(null)
      // Pre-select some drugs for demo
      setSelectedDrugs(['CODEINE', 'WARFARIN', 'SIMVASTATIN'])
    } catch {
      setFileError('Failed to load sample file')
    }
  }

  const handleSubmit = () => {
    if (file && selectedDrugs.length > 0) {
      onAnalyze(file, selectedDrugs)
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* VCF Upload */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">VCF File Upload</CardTitle>
          <CardDescription>
            Upload a Variant Call Format (.vcf) file up to 5MB
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 transition-colors ${
              dragActive
                ? 'border-primary bg-primary/5'
                : file
                  ? 'border-safe bg-safe/5'
                  : 'border-border hover:border-primary/50'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <FileText className="h-10 w-10 text-safe" />
                <p className="text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFile(null)
                    setFileError(null)
                  }}
                  className="mt-1 text-muted-foreground hover:text-destructive"
                >
                  <X className="mr-1 h-3 w-3" /> Remove
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-10 w-10 text-muted-foreground" />
                <p className="text-sm text-foreground">
                  Drag and drop your VCF file here
                </p>
                <p className="text-xs text-muted-foreground">or</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                >
                  Browse Files
                </Button>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".vcf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0])
              }}
            />
          </div>
          {fileError && (
            <div className="mt-3 flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {fileError}
            </div>
          )}
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Supported format: VCF v4.2 with INFO tags (GENE, STAR, RS)
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadSampleFile}
              className="text-xs text-primary"
            >
              <TestTube className="mr-1 h-3 w-3" />
              Try Sample
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Drug Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Drug Selection</CardTitle>
          <CardDescription>
            Select one or more drugs for pharmacogenomic analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_DRUGS.map((drug) => (
              <Badge
                key={drug}
                variant={selectedDrugs.includes(drug) ? 'default' : 'outline'}
                className={`cursor-pointer select-none transition-colors ${
                  selectedDrugs.includes(drug)
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'hover:bg-secondary'
                }`}
                onClick={() => toggleDrug(drug)}
              >
                {drug}
              </Badge>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              type="text"
              placeholder="Add custom drug..."
              value={customDrug}
              onChange={(e) => setCustomDrug(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCustomDrug()
              }}
              className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button variant="outline" size="sm" onClick={addCustomDrug}>
              Add
            </Button>
          </div>

          {selectedDrugs.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Selected ({selectedDrugs.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedDrugs.map((drug) => (
                  <Badge
                    key={drug}
                    variant="secondary"
                    className="gap-1 bg-primary/10 text-primary"
                  >
                    {drug}
                    <button
                      onClick={() => toggleDrug(drug)}
                      className="ml-0.5 rounded-full hover:bg-primary/20"
                      aria-label={`Remove ${drug}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Button
            className="mt-6 w-full"
            disabled={!file || selectedDrugs.length === 0 || isLoading}
            onClick={handleSubmit}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Analyze Pharmacogenomics'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
