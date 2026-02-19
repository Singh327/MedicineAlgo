import { generateText } from 'ai'
import { parseVcfFile, validateVcfContent } from '@/lib/vcf-parser'
import { analyzePatient, SUPPORTED_DRUGS, type AnalysisResult } from '@/lib/pharmacogenomics'

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get('vcfFile') as File | null
    const drugsInput = formData.get('drugs') as string | null

    if (!file) {
      return Response.json({ error: 'No VCF file provided' }, { status: 400 })
    }

    if (!drugsInput || drugsInput.trim().length === 0) {
      return Response.json({ error: 'No drug names provided' }, { status: 400 })
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return Response.json({ error: 'File exceeds 5MB size limit' }, { status: 400 })
    }

    // Read and validate VCF content
    const vcfContent = await file.text()
    const validation = validateVcfContent(vcfContent)
    if (!validation.valid) {
      return Response.json({ error: `Invalid VCF file: ${validation.error}` }, { status: 400 })
    }

    // Parse VCF
    const parsedVcf = parseVcfFile(vcfContent)

    // Parse drug names
    const drugs = drugsInput
      .split(',')
      .map((d) => d.trim().toUpperCase())
      .filter((d) => d.length > 0)

    if (drugs.length === 0) {
      return Response.json({ error: 'No valid drug names provided' }, { status: 400 })
    }

    // Run pharmacogenomic analysis for each drug
    const analysisResults: AnalysisResult[] = drugs.map((drug) =>
      analyzePatient(parsedVcf.patientId, parsedVcf.variants, drug)
    )

    // Generate LLM explanations for each result
    const resultsWithExplanations = await Promise.all(
      analysisResults.map(async (result) => {
        try {
          const llmExplanation = await generateLlmExplanation(result)
          return { ...result, llm_generated_explanation: llmExplanation }
        } catch {
          return {
            ...result,
            llm_generated_explanation: {
              summary: `Based on the detected ${result.pharmacogenomic_profile.primary_gene} ${result.pharmacogenomic_profile.diplotype} genotype (${result.pharmacogenomic_profile.phenotype} phenotype), the patient is classified as "${result.risk_assessment.risk_label}" risk for ${result.drug}.`,
              mechanism_of_interaction: `The ${result.pharmacogenomic_profile.primary_gene} enzyme is involved in the metabolism of ${result.drug}. The detected phenotype (${result.pharmacogenomic_profile.phenotype}) affects how the patient processes this medication.`,
              variant_specific_effects: result.pharmacogenomic_profile.detected_variants
                .map((v) => `${v.rsid} (${v.star_allele}): ${v.clinical_significance}`)
                .join('; ') || 'No specific variant effects available.',
              confidence_explanation: `Analysis confidence: ${(result.risk_assessment.confidence_score * 100).toFixed(0)}%`,
              citations: [result.clinical_recommendation.cpic_guideline_reference],
            },
          }
        }
      })
    )

    return Response.json({
      success: true,
      patient_id: parsedVcf.patientId,
      vcf_metadata: parsedVcf.metadata,
      parsing_errors: parsedVcf.errors,
      total_variants_parsed: parsedVcf.variants.length,
      supported_drugs: SUPPORTED_DRUGS,
      results: resultsWithExplanations,
    })
  } catch (err) {
    console.error('Analysis error:', err)
    return Response.json(
      { error: 'Internal server error during analysis. Please try again.' },
      { status: 500 }
    )
  }
}

async function generateLlmExplanation(result: AnalysisResult) {
  const prompt = `You are a clinical pharmacogenomics expert. Generate a detailed but accessible explanation for this patient's pharmacogenomic analysis result.

Patient: ${result.patient_id}
Drug: ${result.drug}
Primary Gene: ${result.pharmacogenomic_profile.primary_gene}
Diplotype: ${result.pharmacogenomic_profile.diplotype}
Phenotype: ${result.pharmacogenomic_profile.phenotype}
Risk Label: ${result.risk_assessment.risk_label}
Severity: ${result.risk_assessment.severity}
Confidence: ${(result.risk_assessment.confidence_score * 100).toFixed(0)}%

Detected Variants:
${result.pharmacogenomic_profile.detected_variants
  .map((v) => `- ${v.rsid} (${v.gene} ${v.star_allele}): ${v.clinical_significance}, Genotype: ${v.genotype}`)
  .join('\n') || 'No specific variants detected for this gene.'}

Clinical Recommendation: ${result.clinical_recommendation.action}
Dosing Guidance: ${result.clinical_recommendation.dosing_guidance}

Please provide a JSON object (and nothing else) with these exact fields:
{
  "summary": "A 2-3 sentence patient-friendly summary of the findings",
  "mechanism_of_interaction": "Detailed explanation of how the gene affects drug metabolism (2-3 sentences)",
  "variant_specific_effects": "Specific effects of each detected variant on drug response",
  "confidence_explanation": "Why the confidence score is at this level",
  "citations": ["Array of relevant CPIC guideline references"]
}

Be specific about the biological mechanism. Cite specific variants (rsIDs) and star alleles. Keep the language accessible but scientifically accurate.`

  const { text } = await generateText({
    model: 'openai/gpt-4o-mini',
    prompt,
    temperature: 0.3,
    maxOutputTokens: 1000,
  })

  // Parse the JSON response
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0])
  }

  return {
    summary: text.substring(0, 500),
    mechanism_of_interaction: '',
    variant_specific_effects: '',
    confidence_explanation: '',
    citations: [result.clinical_recommendation.cpic_guideline_reference],
  }
}
