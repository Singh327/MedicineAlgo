An AI-powered clinical decision support system for analyzing patient genetic data and predicting personalized drug metabolism risks with LLM-generated explanations.

## Overview

This application analyzes patient VCF (Variant Call Format) files to identify pharmacogenomic variants across 6 critical genes (CYP2D6, CYP2C19, CYP2C9, SLCO1B1, TPMT, DPYD) and provides CPIC-aligned clinical recommendations for drug dosing adjustments.

### Key Features

- *VCF File Parsing*: Parse authentic Variant Call Format v4.2 files
- *Pharmacogenomic Variant Detection*: Identify variants in 6 critical metabolizer genes
- *Drug-Gene Interaction Analysis*: Comprehensive interaction database with 10+ common drugs
- *Risk Stratification*: Traffic-light system (Safe, Adjust Dosage, Toxic, Ineffective, Unknown)
- *AI-Powered Explanations*: LLM-generated clinical explanations with variant citations
- *CPIC-Aligned Recommendations*: Evidence-based dosing adjustments following Clinical Pharmacogenetics Implementation Consortium guidelines
- *Clinical Report Generation*: Export analysis as JSON or HTML report
- *Developer Tools*: Raw JSON data inspection and API access

## Tech Stack

- *Frontend*: Next.js 16, React 19, TypeScript
- *Styling*: Tailwind CSS, shadcn/ui
- *AI*: Vercel AI SDK 6.0 with OpenAI integration
- *Validation*: Zod
- *UI Components*: Lucide Icons, Radix UI

## Architecture

### File Structure


app/
├── page.tsx                    # Main analysis workflow
├── api/
│   └── explain/route.ts       # LLM-powered clinical explanations
└── layout.tsx                  # Root layout with metadata

components/
├── file-uploader.tsx          # VCF file upload with validation
├── drug-search.tsx            # Multi-select drug selector
├── risk-card.tsx              # Drug-gene interaction card
├── genomic-table.tsx          # Detected variants table
└── clinical-report.tsx        # Report generation component

lib/
├── types.ts                   # TypeScript interfaces
├── constants.ts               # Drug list, gene database
├── vcf-parser.ts             # VCF file parsing & validation
└── risk-analyzer.ts          # Risk analysis engine

## Live Link : https://pharmacogenomic-risk-assessment.vercel.app/
