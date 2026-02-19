export interface VcfVariant {
  chrom: string
  pos: number
  id: string
  ref: string
  alt: string
  qual: string
  filter: string
  info: Record<string, string>
  genotype: string
}

export interface ParsedVcf {
  patientId: string
  variants: VcfVariant[]
  metadata: Record<string, string>
  errors: string[]
}

export function parseVcfFile(content: string): ParsedVcf {
  const lines = content.split('\n').filter((l) => l.trim().length > 0)
  const variants: VcfVariant[] = []
  const metadata: Record<string, string> = {}
  const errors: string[] = []
  let patientId = 'UNKNOWN'

  let headerColumns: string[] = []

  for (const line of lines) {
    // Metadata lines
    if (line.startsWith('##')) {
      const match = line.match(/^##(\w+)=(.+)$/)
      if (match) {
        metadata[match[1]] = match[2]
      }
      // Try to extract patient ID from metadata
      if (line.includes('patient_id=') || line.includes('PATIENT_')) {
        const pidMatch = line.match(/(?:patient_id=|PATIENT_)(\w+)/i)
        if (pidMatch) patientId = `PATIENT_${pidMatch[1]}`
      }
      continue
    }

    // Header line
    if (line.startsWith('#CHROM') || line.startsWith('#chrom')) {
      headerColumns = line.substring(1).split('\t')
      // Extract patient ID from sample column if available
      if (headerColumns.length > 9) {
        const sampleName = headerColumns[9]
        if (sampleName && sampleName.trim()) {
          patientId = sampleName.trim()
        }
      }
      continue
    }

    // Data lines
    const fields = line.split('\t')
    if (fields.length < 8) {
      errors.push(`Skipping malformed line: ${line.substring(0, 50)}...`)
      continue
    }

    const infoField = fields[7] || ''
    const info: Record<string, string> = {}
    infoField.split(';').forEach((pair) => {
      const [key, value] = pair.split('=')
      if (key) info[key] = value || 'true'
    })

    // Extract genotype from FORMAT/SAMPLE columns
    let genotype = ''
    if (fields.length > 9 && fields[8]) {
      const formatFields = fields[8].split(':')
      const sampleFields = (fields[9] || '').split(':')
      const gtIndex = formatFields.indexOf('GT')
      if (gtIndex !== -1 && sampleFields[gtIndex]) {
        genotype = sampleFields[gtIndex]
      }
    }

    variants.push({
      chrom: fields[0],
      pos: parseInt(fields[1], 10),
      id: fields[2] || '.',
      ref: fields[3],
      alt: fields[4],
      qual: fields[5] || '.',
      filter: fields[6] || '.',
      info,
      genotype,
    })
  }

  if (variants.length === 0) {
    errors.push('No valid variants found in VCF file')
  }

  return { patientId, variants, metadata, errors }
}

export function validateVcfContent(content: string): { valid: boolean; error?: string } {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: 'File is empty' }
  }

  const lines = content.split('\n').filter((l) => l.trim().length > 0)

  // Check for VCF header
  const hasFileFormat = lines.some((l) => l.startsWith('##fileformat=VCF'))
  if (!hasFileFormat) {
    // Be lenient - check if it at least has a header line
    const hasHeader = lines.some((l) => l.startsWith('#CHROM') || l.startsWith('#chrom'))
    if (!hasHeader) {
      return { valid: false, error: 'Not a valid VCF file: missing ##fileformat header and #CHROM header line' }
    }
  }

  // Check for data lines
  const dataLines = lines.filter((l) => !l.startsWith('#'))
  if (dataLines.length === 0) {
    return { valid: false, error: 'VCF file contains no variant data' }
  }

  return { valid: true }
}
