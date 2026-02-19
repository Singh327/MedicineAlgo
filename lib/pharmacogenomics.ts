import type { VcfVariant } from './vcf-parser'

// --- Types ---

export type RiskLabel = 'Safe' | 'Adjust Dosage' | 'Toxic' | 'Ineffective' | 'Unknown'
export type Severity = 'none' | 'low' | 'moderate' | 'high' | 'critical'
export type Phenotype = 'PM' | 'IM' | 'NM' | 'RM' | 'URM' | 'Unknown'

export interface DetectedVariant {
  rsid: string
  gene: string
  chromosome: string
  position: number
  ref_allele: string
  alt_allele: string
  genotype: string
  clinical_significance: string
  star_allele: string
}

export interface RiskAssessment {
  risk_label: RiskLabel
  confidence_score: number
  severity: Severity
}

export interface PharmacogenomicProfile {
  primary_gene: string
  diplotype: string
  phenotype: Phenotype
  detected_variants: DetectedVariant[]
}

export interface ClinicalRecommendation {
  action: string
  dosing_guidance: string
  alternative_drugs: string[]
  monitoring_parameters: string[]
  cpic_guideline_reference: string
}

export interface AnalysisResult {
  patient_id: string
  drug: string
  timestamp: string
  risk_assessment: RiskAssessment
  pharmacogenomic_profile: PharmacogenomicProfile
  clinical_recommendation: ClinicalRecommendation
  quality_metrics: {
    vcf_parsing_success: boolean
    variants_detected: number
    pharmacogenes_analyzed: number
    analysis_confidence: number
  }
}

// --- Pharmacogenomic Variant Database ---

// Key pharmacogenomic variants with their known clinical significance
const PHARMACOGENE_VARIANTS: Record<string, {
  gene: string
  star_allele: string
  clinical_significance: string
  function_impact: string
}> = {
  'rs4244285': { gene: 'CYP2C19', star_allele: '*2', clinical_significance: 'Loss of function', function_impact: 'no_function' },
  'rs4986893': { gene: 'CYP2C19', star_allele: '*3', clinical_significance: 'Loss of function', function_impact: 'no_function' },
  'rs12248560': { gene: 'CYP2C19', star_allele: '*17', clinical_significance: 'Increased function', function_impact: 'increased_function' },
  'rs28399504': { gene: 'CYP2C19', star_allele: '*4', clinical_significance: 'Loss of function', function_impact: 'no_function' },

  'rs3892097': { gene: 'CYP2D6', star_allele: '*4', clinical_significance: 'Loss of function', function_impact: 'no_function' },
  'rs5030655': { gene: 'CYP2D6', star_allele: '*6', clinical_significance: 'Loss of function (frameshift)', function_impact: 'no_function' },
  'rs16947': { gene: 'CYP2D6', star_allele: '*2', clinical_significance: 'Normal function', function_impact: 'normal_function' },
  'rs1065852': { gene: 'CYP2D6', star_allele: '*10', clinical_significance: 'Decreased function', function_impact: 'decreased_function' },
  'rs1135840': { gene: 'CYP2D6', star_allele: '*2 marker', clinical_significance: 'Normal function marker', function_impact: 'normal_function' },
  'rs28371725': { gene: 'CYP2D6', star_allele: '*41', clinical_significance: 'Decreased function', function_impact: 'decreased_function' },

  'rs1799853': { gene: 'CYP2C9', star_allele: '*2', clinical_significance: 'Decreased function', function_impact: 'decreased_function' },
  'rs1057910': { gene: 'CYP2C9', star_allele: '*3', clinical_significance: 'Decreased function (substantial)', function_impact: 'no_function' },

  'rs4149056': { gene: 'SLCO1B1', star_allele: '*5', clinical_significance: 'Decreased transport', function_impact: 'decreased_function' },
  'rs2306283': { gene: 'SLCO1B1', star_allele: '*1b', clinical_significance: 'Altered transport', function_impact: 'decreased_function' },

  'rs1800460': { gene: 'TPMT', star_allele: '*3B', clinical_significance: 'Loss of function', function_impact: 'no_function' },
  'rs1142345': { gene: 'TPMT', star_allele: '*3C', clinical_significance: 'Loss of function', function_impact: 'no_function' },

  'rs3918290': { gene: 'DPYD', star_allele: '*2A', clinical_significance: 'Loss of function (splice variant)', function_impact: 'no_function' },
  'rs55886062': { gene: 'DPYD', star_allele: '*13', clinical_significance: 'Loss of function', function_impact: 'no_function' },
  'rs67376798': { gene: 'DPYD', star_allele: 'D949V', clinical_significance: 'Decreased function', function_impact: 'decreased_function' },
}

// Drug-gene interaction map per CPIC guidelines
const DRUG_GENE_MAP: Record<string, {
  primary_gene: string
  mechanism: string
  guidelines: string
}> = {
  'CODEINE': { primary_gene: 'CYP2D6', mechanism: 'CYP2D6 converts codeine to morphine (active metabolite)', guidelines: 'CPIC Guideline for Codeine and CYP2D6 (2020)' },
  'WARFARIN': { primary_gene: 'CYP2C9', mechanism: 'CYP2C9 metabolizes S-warfarin (more active enantiomer)', guidelines: 'CPIC Guideline for Warfarin and CYP2C9/VKORC1 (2017)' },
  'CLOPIDOGREL': { primary_gene: 'CYP2C19', mechanism: 'CYP2C19 converts clopidogrel prodrug to active metabolite', guidelines: 'CPIC Guideline for Clopidogrel and CYP2C19 (2022)' },
  'SIMVASTATIN': { primary_gene: 'SLCO1B1', mechanism: 'SLCO1B1 transports simvastatin acid into hepatocytes', guidelines: 'CPIC Guideline for Simvastatin and SLCO1B1 (2014)' },
  'AZATHIOPRINE': { primary_gene: 'TPMT', mechanism: 'TPMT methylates azathioprine metabolites (detoxification)', guidelines: 'CPIC Guideline for Thiopurines and TPMT (2018)' },
  'FLUOROURACIL': { primary_gene: 'DPYD', mechanism: 'DPYD catabolizes >80% of administered fluorouracil', guidelines: 'CPIC Guideline for Fluoropyrimidines and DPYD (2017)' },
}

// Risk matrices: [phenotype][drug] -> risk assessment
const RISK_MATRIX: Record<string, Record<Phenotype, { risk_label: RiskLabel; severity: Severity; confidence: number }>> = {
  'CODEINE': {
    'PM': { risk_label: 'Ineffective', severity: 'high', confidence: 0.95 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'moderate', confidence: 0.88 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.92 },
    'RM': { risk_label: 'Safe', severity: 'low', confidence: 0.85 },
    'URM': { risk_label: 'Toxic', severity: 'critical', confidence: 0.93 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
  'WARFARIN': {
    'PM': { risk_label: 'Toxic', severity: 'critical', confidence: 0.94 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'high', confidence: 0.91 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.90 },
    'RM': { risk_label: 'Adjust Dosage', severity: 'moderate', confidence: 0.80 },
    'URM': { risk_label: 'Ineffective', severity: 'moderate', confidence: 0.82 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
  'CLOPIDOGREL': {
    'PM': { risk_label: 'Ineffective', severity: 'critical', confidence: 0.95 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'high', confidence: 0.90 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.92 },
    'RM': { risk_label: 'Safe', severity: 'none', confidence: 0.88 },
    'URM': { risk_label: 'Safe', severity: 'none', confidence: 0.85 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
  'SIMVASTATIN': {
    'PM': { risk_label: 'Toxic', severity: 'high', confidence: 0.92 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'moderate', confidence: 0.88 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.90 },
    'RM': { risk_label: 'Safe', severity: 'none', confidence: 0.85 },
    'URM': { risk_label: 'Safe', severity: 'none', confidence: 0.80 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
  'AZATHIOPRINE': {
    'PM': { risk_label: 'Toxic', severity: 'critical', confidence: 0.96 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'high', confidence: 0.93 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.92 },
    'RM': { risk_label: 'Safe', severity: 'none', confidence: 0.85 },
    'URM': { risk_label: 'Safe', severity: 'none', confidence: 0.80 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
  'FLUOROURACIL': {
    'PM': { risk_label: 'Toxic', severity: 'critical', confidence: 0.97 },
    'IM': { risk_label: 'Adjust Dosage', severity: 'high', confidence: 0.94 },
    'NM': { risk_label: 'Safe', severity: 'none', confidence: 0.93 },
    'RM': { risk_label: 'Safe', severity: 'none', confidence: 0.85 },
    'URM': { risk_label: 'Safe', severity: 'none', confidence: 0.80 },
    'Unknown': { risk_label: 'Unknown', severity: 'moderate', confidence: 0.3 },
  },
}

// Clinical recommendations based on drug-phenotype combinations
const CLINICAL_RECOMMENDATIONS: Record<string, Record<Phenotype, ClinicalRecommendation>> = {
  'CODEINE': {
    'PM': { action: 'Avoid codeine; use alternative analgesic', dosing_guidance: 'Do not use codeine. Poor metabolizers cannot convert codeine to morphine.', alternative_drugs: ['Morphine', 'Oxycodone (non-CYP2D6)', 'Acetaminophen', 'NSAIDs'], monitoring_parameters: ['Pain assessment', 'Alternative analgesic efficacy'], cpic_guideline_reference: 'CPIC 2020 - CYP2D6 PMs should avoid codeine' },
    'IM': { action: 'Use with caution at reduced dose or consider alternative', dosing_guidance: 'If codeine is used, start at 25-50% reduced dose with careful monitoring.', alternative_drugs: ['Morphine', 'Acetaminophen', 'NSAIDs'], monitoring_parameters: ['Pain relief adequacy', 'Respiratory depression signs'], cpic_guideline_reference: 'CPIC 2020 - CYP2D6 IMs may have reduced analgesic effect' },
    'NM': { action: 'Use standard dose per label', dosing_guidance: 'Standard dosing appropriate. Titrate to pain relief.', alternative_drugs: [], monitoring_parameters: ['Pain assessment', 'Side effects'], cpic_guideline_reference: 'CPIC 2020 - Standard dosing for CYP2D6 NMs' },
    'RM': { action: 'Use standard dose per label', dosing_guidance: 'Standard dosing appropriate with standard monitoring.', alternative_drugs: [], monitoring_parameters: ['Pain assessment', 'Side effects'], cpic_guideline_reference: 'CPIC 2020 - Standard dosing for CYP2D6 RMs' },
    'URM': { action: 'AVOID codeine - risk of toxicity', dosing_guidance: 'Do NOT use codeine. Ultra-rapid metabolizers produce excessive morphine, risking fatal respiratory depression.', alternative_drugs: ['Morphine at reduced dose', 'Acetaminophen', 'NSAIDs'], monitoring_parameters: ['Respiratory rate', 'Sedation level', 'CNS depression'], cpic_guideline_reference: 'CPIC 2020 - Codeine CONTRAINDICATED in CYP2D6 URMs' },
    'Unknown': { action: 'Use with caution, consider pharmacogenomic testing', dosing_guidance: 'Unknown metabolizer status - consider formal CYP2D6 testing before use.', alternative_drugs: ['Acetaminophen', 'NSAIDs'], monitoring_parameters: ['Pain relief', 'Adverse effects', 'Respiratory status'], cpic_guideline_reference: 'CPIC 2020 - Testing recommended when phenotype unknown' },
  },
  'WARFARIN': {
    'PM': { action: 'Significantly reduce starting dose', dosing_guidance: 'Reduce initial dose by 50-80%. Poor CYP2C9 metabolizers accumulate S-warfarin.', alternative_drugs: ['DOACs (rivaroxaban, apixaban)', 'Low-molecular-weight heparins'], monitoring_parameters: ['INR (frequent monitoring)', 'Bleeding signs', 'Bruising'], cpic_guideline_reference: 'CPIC 2017 - CYP2C9 PMs require substantial dose reduction' },
    'IM': { action: 'Reduce starting dose by 25-50%', dosing_guidance: 'Start at 25-50% below standard dose. Intermediate metabolism prolongs warfarin half-life.', alternative_drugs: ['DOACs as alternatives'], monitoring_parameters: ['INR weekly until stable', 'Bleeding assessment'], cpic_guideline_reference: 'CPIC 2017 - CYP2C9 IMs need dose reduction' },
    'NM': { action: 'Standard initial dose per clinical protocol', dosing_guidance: 'Use standard warfarin dosing algorithm. Adjust based on INR.', alternative_drugs: [], monitoring_parameters: ['INR per standard protocol'], cpic_guideline_reference: 'CPIC 2017 - Standard dosing for CYP2C9 NMs' },
    'RM': { action: 'May need higher maintenance dose', dosing_guidance: 'Standard initial dose; may need upward titration if INR remains sub-therapeutic.', alternative_drugs: [], monitoring_parameters: ['INR', 'Therapeutic response'], cpic_guideline_reference: 'CPIC 2017' },
    'URM': { action: 'May need higher dose, monitor closely', dosing_guidance: 'Higher clearance expected. Monitor INR closely and titrate accordingly.', alternative_drugs: ['DOACs'], monitoring_parameters: ['INR', 'Therapeutic response', 'Clot risk'], cpic_guideline_reference: 'CPIC 2017' },
    'Unknown': { action: 'Use standard dose with close monitoring', dosing_guidance: 'Start standard dose with close INR monitoring. Consider genotyping.', alternative_drugs: ['DOACs'], monitoring_parameters: ['INR frequently', 'Bleeding risk'], cpic_guideline_reference: 'CPIC 2017' },
  },
  'CLOPIDOGREL': {
    'PM': { action: 'Use alternative antiplatelet agent', dosing_guidance: 'Do not use clopidogrel. Poor CYP2C19 metabolizers cannot form the active metabolite.', alternative_drugs: ['Prasugrel', 'Ticagrelor'], monitoring_parameters: ['Platelet function testing', 'Cardiovascular events'], cpic_guideline_reference: 'CPIC 2022 - CYP2C19 PMs should use alternative antiplatelet' },
    'IM': { action: 'Consider alternative or increased dose', dosing_guidance: 'Consider prasugrel or ticagrelor. If clopidogrel used, double loading dose (600mg) may be considered.', alternative_drugs: ['Prasugrel', 'Ticagrelor'], monitoring_parameters: ['Platelet function', 'Cardiovascular outcomes'], cpic_guideline_reference: 'CPIC 2022 - CYP2C19 IMs have reduced antiplatelet effect' },
    'NM': { action: 'Standard clopidogrel dosing', dosing_guidance: 'Standard 75mg daily after 300mg loading dose.', alternative_drugs: [], monitoring_parameters: ['Standard cardiovascular monitoring'], cpic_guideline_reference: 'CPIC 2022 - Standard dosing for CYP2C19 NMs' },
    'RM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['Standard cardiovascular monitoring'], cpic_guideline_reference: 'CPIC 2022' },
    'URM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate. Enhanced metabolism may provide benefit.', alternative_drugs: [], monitoring_parameters: ['Bleeding risk assessment'], cpic_guideline_reference: 'CPIC 2022' },
    'Unknown': { action: 'Consider testing before prescribing', dosing_guidance: 'CYP2C19 testing recommended before initiating clopidogrel therapy.', alternative_drugs: ['Prasugrel', 'Ticagrelor'], monitoring_parameters: ['Platelet function', 'Cardiovascular events'], cpic_guideline_reference: 'CPIC 2022' },
  },
  'SIMVASTATIN': {
    'PM': { action: 'Use alternative statin or significantly reduce dose', dosing_guidance: 'Avoid simvastatin >20mg. SLCO1B1 poor function increases myopathy risk 17-fold.', alternative_drugs: ['Rosuvastatin', 'Pravastatin', 'Fluvastatin'], monitoring_parameters: ['CK levels', 'Myalgia symptoms', 'Liver function'], cpic_guideline_reference: 'CPIC 2014 - SLCO1B1 PMs: simvastatin max 20mg or use alternative' },
    'IM': { action: 'Limit dose to 20mg or use alternative', dosing_guidance: 'Do not exceed simvastatin 20mg/day. Consider rosuvastatin or pravastatin.', alternative_drugs: ['Rosuvastatin', 'Pravastatin'], monitoring_parameters: ['CK levels', 'Muscle pain', 'Liver function'], cpic_guideline_reference: 'CPIC 2014 - SLCO1B1 IMs: limit simvastatin dose' },
    'NM': { action: 'Standard dosing per lipid targets', dosing_guidance: 'Standard simvastatin dosing appropriate per lipid goals.', alternative_drugs: [], monitoring_parameters: ['Lipid panel', 'Liver function', 'Muscle symptoms'], cpic_guideline_reference: 'CPIC 2014 - Standard dosing for SLCO1B1 NMs' },
    'RM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['Lipid panel', 'Standard monitoring'], cpic_guideline_reference: 'CPIC 2014' },
    'URM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['Lipid panel', 'Standard monitoring'], cpic_guideline_reference: 'CPIC 2014' },
    'Unknown': { action: 'Start at lower dose with monitoring', dosing_guidance: 'Consider starting at lower dose. SLCO1B1 testing recommended.', alternative_drugs: ['Rosuvastatin', 'Pravastatin'], monitoring_parameters: ['CK levels', 'Muscle symptoms', 'Lipid panel'], cpic_guideline_reference: 'CPIC 2014' },
  },
  'AZATHIOPRINE': {
    'PM': { action: 'CONTRAINDICATED at standard doses', dosing_guidance: 'Reduce dose to 10% of standard or avoid entirely. TPMT deficiency causes life-threatening myelosuppression.', alternative_drugs: ['Mycophenolate mofetil', 'Alternative immunosuppressants'], monitoring_parameters: ['CBC with differential (weekly)', 'Absolute neutrophil count', 'Signs of infection'], cpic_guideline_reference: 'CPIC 2018 - TPMT PMs: reduce thiopurine to 10% or use alternative' },
    'IM': { action: 'Reduce dose by 30-50%', dosing_guidance: 'Start at 50% of standard dose. Titrate based on tolerance and myelosuppression monitoring.', alternative_drugs: ['Mycophenolate mofetil if intolerant'], monitoring_parameters: ['CBC weekly for 8 weeks, then monthly', 'Liver function', 'TPMT metabolites'], cpic_guideline_reference: 'CPIC 2018 - TPMT IMs: start at 30-50% reduced dose' },
    'NM': { action: 'Standard dosing per indication', dosing_guidance: 'Standard azathioprine dosing per clinical indication.', alternative_drugs: [], monitoring_parameters: ['CBC monthly', 'Liver function quarterly'], cpic_guideline_reference: 'CPIC 2018 - Standard dosing for TPMT NMs' },
    'RM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['CBC monthly', 'Liver function'], cpic_guideline_reference: 'CPIC 2018' },
    'URM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing. May have reduced efficacy (consider therapeutic drug monitoring).', alternative_drugs: [], monitoring_parameters: ['Drug levels', 'Efficacy assessment'], cpic_guideline_reference: 'CPIC 2018' },
    'Unknown': { action: 'Test before initiating therapy', dosing_guidance: 'TPMT testing is STRONGLY recommended before starting thiopurine therapy.', alternative_drugs: ['Mycophenolate mofetil'], monitoring_parameters: ['CBC frequently if started empirically'], cpic_guideline_reference: 'CPIC 2018' },
  },
  'FLUOROURACIL': {
    'PM': { action: 'CONTRAINDICATED - risk of fatal toxicity', dosing_guidance: 'DO NOT administer fluorouracil. Complete DPYD deficiency causes accumulation of cytotoxic metabolites with potential fatality.', alternative_drugs: ['Non-fluoropyrimidine regimens per oncology consult'], monitoring_parameters: ['This drug should not be given'], cpic_guideline_reference: 'CPIC 2017 - DPYD PMs: fluoropyrimidines are CONTRAINDICATED' },
    'IM': { action: 'Reduce starting dose by 50%', dosing_guidance: 'Start at 50% of standard dose. May increase in subsequent cycles if tolerated with close monitoring.', alternative_drugs: ['Alternative chemotherapy regimens per oncology'], monitoring_parameters: ['CBC twice weekly', 'Mucositis assessment', 'Diarrhea monitoring', 'Hand-foot syndrome'], cpic_guideline_reference: 'CPIC 2017 - DPYD IMs: reduce fluoropyrimidine by 50%' },
    'NM': { action: 'Standard dosing per oncology protocol', dosing_guidance: 'Standard fluorouracil dosing per treatment protocol.', alternative_drugs: [], monitoring_parameters: ['CBC', 'Mucositis', 'Standard chemotherapy monitoring'], cpic_guideline_reference: 'CPIC 2017 - Standard dosing for DPYD NMs' },
    'RM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['Standard chemotherapy monitoring'], cpic_guideline_reference: 'CPIC 2017' },
    'URM': { action: 'Standard dosing', dosing_guidance: 'Standard dosing appropriate.', alternative_drugs: [], monitoring_parameters: ['Standard chemotherapy monitoring'], cpic_guideline_reference: 'CPIC 2017' },
    'Unknown': { action: 'DPYD testing strongly recommended before treatment', dosing_guidance: 'DPYD testing is critical before fluoropyrimidine therapy due to risk of fatal toxicity.', alternative_drugs: ['Discuss alternatives with oncology'], monitoring_parameters: ['Hold treatment until DPYD status known'], cpic_guideline_reference: 'CPIC 2017' },
  },
}

// --- Core Analysis Functions ---

function identifyPharmacogenomicVariants(variants: VcfVariant[]): DetectedVariant[] {
  const detected: DetectedVariant[] = []

  for (const variant of variants) {
    const rsid = variant.id
    const geneInfo = variant.info?.GENE
    const starInfo = variant.info?.STAR

    // Check by RSID against our database
    if (rsid && PHARMACOGENE_VARIANTS[rsid]) {
      const pgxInfo = PHARMACOGENE_VARIANTS[rsid]
      detected.push({
        rsid,
        gene: pgxInfo.gene,
        chromosome: variant.chrom,
        position: variant.pos,
        ref_allele: variant.ref,
        alt_allele: variant.alt,
        genotype: variant.genotype || `${variant.ref}/${variant.alt}`,
        clinical_significance: pgxInfo.clinical_significance,
        star_allele: pgxInfo.star_allele,
      })
      continue
    }

    // Check by gene annotation in INFO field
    if (geneInfo && ['CYP2D6', 'CYP2C19', 'CYP2C9', 'SLCO1B1', 'TPMT', 'DPYD'].includes(geneInfo)) {
      detected.push({
        rsid: rsid || '.',
        gene: geneInfo,
        chromosome: variant.chrom,
        position: variant.pos,
        ref_allele: variant.ref,
        alt_allele: variant.alt,
        genotype: variant.genotype || `${variant.ref}/${variant.alt}`,
        clinical_significance: starInfo ? `Star allele ${starInfo}` : 'Variant of uncertain significance',
        star_allele: starInfo || 'Unknown',
      })
    }
  }

  return detected
}

function determinePhenotype(gene: string, detectedVariants: DetectedVariant[]): { phenotype: Phenotype; diplotype: string } {
  const geneVariants = detectedVariants.filter((v) => v.gene === gene)

  if (geneVariants.length === 0) {
    return { phenotype: 'NM', diplotype: '*1/*1' } // Assume wild-type if no variants detected
  }

  // Count functional impacts
  let noFunctionCount = 0
  let decreasedFunctionCount = 0
  let increasedFunctionCount = 0
  const starAlleles: string[] = []

  for (const v of geneVariants) {
    const pgxInfo = v.rsid ? PHARMACOGENE_VARIANTS[v.rsid] : null

    if (pgxInfo) {
      switch (pgxInfo.function_impact) {
        case 'no_function': noFunctionCount++; break
        case 'decreased_function': decreasedFunctionCount++; break
        case 'increased_function': increasedFunctionCount++; break
      }
    }

    if (v.star_allele && v.star_allele !== 'Unknown') {
      starAlleles.push(v.star_allele)
    }
  }

  // Build diplotype string
  const diplotype = starAlleles.length >= 2
    ? `${starAlleles[0]}/${starAlleles[1]}`
    : starAlleles.length === 1
      ? `*1/${starAlleles[0]}`
      : '*1/*1'

  // Determine phenotype based on functional impact counts
  let phenotype: Phenotype = 'NM'

  if (noFunctionCount >= 2) {
    phenotype = 'PM' // Two non-functional alleles
  } else if (noFunctionCount === 1 && decreasedFunctionCount >= 1) {
    phenotype = 'PM'
  } else if (noFunctionCount === 1 || decreasedFunctionCount >= 2) {
    phenotype = 'IM' // One non-functional or two decreased
  } else if (decreasedFunctionCount === 1) {
    phenotype = 'IM'
  } else if (increasedFunctionCount >= 2) {
    phenotype = 'URM' // Two increased function alleles
  } else if (increasedFunctionCount === 1) {
    phenotype = 'RM' // One increased function allele
  }

  return { phenotype, diplotype }
}

export function analyzePatient(
  patientId: string,
  variants: VcfVariant[],
  drugName: string
): AnalysisResult {
  const drug = drugName.toUpperCase().trim()
  const drugInfo = DRUG_GENE_MAP[drug]
  const timestamp = new Date().toISOString()

  // Identify pharmacogenomic variants
  const detectedVariants = identifyPharmacogenomicVariants(variants)

  // If drug not supported, return unknown
  if (!drugInfo) {
    return {
      patient_id: patientId,
      drug,
      timestamp,
      risk_assessment: {
        risk_label: 'Unknown',
        confidence_score: 0.1,
        severity: 'moderate',
      },
      pharmacogenomic_profile: {
        primary_gene: 'Unknown',
        diplotype: 'Unknown',
        phenotype: 'Unknown',
        detected_variants: detectedVariants,
      },
      clinical_recommendation: {
        action: 'Drug not in pharmacogenomic database',
        dosing_guidance: `${drug} is not in our supported drug list. Consult a clinical pharmacist.`,
        alternative_drugs: [],
        monitoring_parameters: ['Standard monitoring per prescribing information'],
        cpic_guideline_reference: 'N/A',
      },
      quality_metrics: {
        vcf_parsing_success: true,
        variants_detected: detectedVariants.length,
        pharmacogenes_analyzed: 0,
        analysis_confidence: 0.1,
      },
    }
  }

  // Determine phenotype for the primary gene
  const { phenotype, diplotype } = determinePhenotype(drugInfo.primary_gene, detectedVariants)

  // Get risk assessment
  const riskData = RISK_MATRIX[drug]?.[phenotype] || { risk_label: 'Unknown' as RiskLabel, severity: 'moderate' as Severity, confidence: 0.3 }

  // Get clinical recommendation
  const recommendation = CLINICAL_RECOMMENDATIONS[drug]?.[phenotype] || {
    action: 'Consult clinical pharmacist',
    dosing_guidance: 'Insufficient data for recommendation',
    alternative_drugs: [],
    monitoring_parameters: ['Standard monitoring'],
    cpic_guideline_reference: drugInfo.guidelines,
  }

  // Filter variants relevant to this gene
  const relevantVariants = detectedVariants.filter((v) => v.gene === drugInfo.primary_gene)
  const allGenes = new Set(detectedVariants.map((v) => v.gene))

  return {
    patient_id: patientId,
    drug,
    timestamp,
    risk_assessment: {
      risk_label: riskData.risk_label,
      confidence_score: riskData.confidence,
      severity: riskData.severity,
    },
    pharmacogenomic_profile: {
      primary_gene: drugInfo.primary_gene,
      diplotype,
      phenotype,
      detected_variants: relevantVariants.length > 0 ? relevantVariants : detectedVariants.slice(0, 5),
    },
    clinical_recommendation: recommendation,
    quality_metrics: {
      vcf_parsing_success: true,
      variants_detected: detectedVariants.length,
      pharmacogenes_analyzed: allGenes.size,
      analysis_confidence: riskData.confidence,
    },
  }
}

export const SUPPORTED_DRUGS = Object.keys(DRUG_GENE_MAP)
