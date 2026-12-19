import { LayerId } from './aiEconomyData';

export type RevenueYear = '2022' | '2023' | '2024' | '2025' | '2026';

export type RevenueCohort =
  | 'frontier'
  | 'infra_data'
  | 'vertical_apps'
  | 'silicon';

export interface AiCompanyRevenue {
  id: string;
  entityId: string;
  name: string;
  tickerOrStage: string;
  layer: LayerId;
  cohort: RevenueCohort;
  metricBasis: 'ARR / Run-Rate' | 'GAAP / Fiscal Rev';
  accentHex: string;
  /** Revenue or ARR in $ billions (null if pre-launch / undisclosed) */
  revenueByYearB: Record<RevenueYear, number | null>;
  /** Optional supplemental GAAP trajectory for ARR-reported frontier labs */
  gaapNote?: string;
  latestDisplay: string;
  summary: string;
  sourceLabel: string;
}

export const REVENUE_YEARS: RevenueYear[] = [
  '2022',
  '2023',
  '2024',
  '2025',
  '2026',
];

export const AI_COMPANY_REVENUES: AiCompanyRevenue[] = [
  {
    id: 'anthropic',
    entityId: 'anthropic',
    name: 'Anthropic',
    tickerOrStage: 'Frontier Lab · S-1 / IPO',
    layer: 'software',
    cohort: 'frontier',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#C2410C',
    revenueByYearB: {
      '2022': null,
      '2023': 0.09,
      '2024': 1.0,
      '2025': 9.0,
      '2026': 81.0,
    },
    gaapNote:
      'Reported GAAP revenue: $41M (2023) → $386M (2024) → $4.59B (2025) → $33.24B in 9M 2026 (Q1 $4.7B, Q2 $11.6B, Q3 $17.0B).',
    latestDisplay: '$81.0B ARR',
    summary:
      'Explosive enterprise & coding acceleration via Claude frontier models, Claude Code, and AWS Bedrock / Google Cloud distribution—scaling from $1B exit ARR in 2024 to $9B in 2025 and ~$81B ARR by Oct 2026.',
    sourceLabel: 'Anthropic S-1 & Prospectus Disclosures',
  },
  {
    id: 'openai',
    entityId: 'openai',
    name: 'OpenAI',
    tickerOrStage: 'Frontier Lab · Private',
    layer: 'software',
    cohort: 'frontier',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#1D4ED8',
    revenueByYearB: {
      '2022': 0.03,
      '2023': 2.0,
      '2024': 6.0,
      '2025': 20.0,
      '2026': 40.0,
    },
    gaapNote:
      'Recognized full-year revenue ~$3.4B–$3.7B in 2024; exit ARR rose from $2B (2023) → $6B (2024) → $20B+ (2025) → $25B–$50B+ trajectory across 2026.',
    latestDisplay: '~$40B+ ARR',
    summary:
      'Consumer ChatGPT subscriptions, ChatGPT Enterprise, API developer volume, Codex coding agents, and emerging ad monetization scaled revenue past $20B ARR in 2025 into a $25B–$50B+ 2026 run-rate range.',
    sourceLabel: 'OpenAI CFO Disclosures & Sacra',
  },
  {
    id: 'coreweave',
    entityId: 'coreweave',
    name: 'CoreWeave',
    tickerOrStage: 'CRWV · GPU Neocloud',
    layer: 'infrastructure',
    cohort: 'infra_data',
    metricBasis: 'GAAP / Fiscal Rev',
    accentHex: '#B45309',
    revenueByYearB: {
      '2022': 0.016,
      '2023': 0.229,
      '2024': 1.915,
      '2025': 5.131,
      '2026': 9.89,
    },
    latestDisplay: '$9.89B TTM',
    summary:
      'Purpose-built NVIDIA GPU cloud scaling from $229M (2023) to $1.92B (2024), $5.13B (2025), and $9.89B TTM in late 2026 on multi-year hyperscaler & frontier lab compute contracts.',
    sourceLabel: 'SEC S-1 / 10-K / 10-Q Filings',
  },
  {
    id: 'databricks',
    entityId: 'databricks',
    name: 'Databricks',
    tickerOrStage: 'Private · Data & AI',
    layer: 'software',
    cohort: 'infra_data',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#0F766E',
    revenueByYearB: {
      '2022': 1.0,
      '2023': 1.6,
      '2024': 3.0,
      '2025': 4.8,
      '2026': 8.0,
    },
    latestDisplay: '$8.0B Run-Rate',
    summary:
      'Enterprise Data Intelligence Platform and Mosaic AI accelerated from a $3.0B exit run-rate (2024) to $4.8B (2025) and $8.0B by Dec 2026, with AI products alone passing $1B+ ARR.',
    sourceLabel: 'Databricks Official Announcements',
  },
  {
    id: 'palantir',
    entityId: 'palantir',
    name: 'Palantir',
    tickerOrStage: 'PLTR · Enterprise AIP',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'GAAP / Fiscal Rev',
    accentHex: '#166534',
    revenueByYearB: {
      '2022': 1.91,
      '2023': 2.23,
      '2024': 2.87,
      '2025': 4.48,
      '2026': 7.3,
    },
    latestDisplay: '~$7.3B TTM',
    summary:
      'AIP ontology bootcamps drove steep re-acceleration in US commercial and defense deployments, climbing from $1.91B (2022) to $4.48B (2025) and ~$7.3B TTM in late 2026.',
    sourceLabel: 'SEC EDGAR 10-K / 10-Q',
  },
  {
    id: 'cursor',
    entityId: 'cursor',
    name: 'Cursor (Anysphere)',
    tickerOrStage: 'AI Coding IDE',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#7C3AED',
    revenueByYearB: {
      '2022': null,
      '2023': 0.002,
      '2024': 0.065,
      '2025': 1.0,
      '2026': 4.0,
    },
    latestDisplay: '$4.0B+ ARR',
    summary:
      'Fastest-scaling developer tool in software history: crossed $100M ARR in Jan 2025, $1B ARR by Nov 2025, and topped $4B ARR by mid-2026 (~75% enterprise seats).',
    sourceLabel: 'Company Milestones & Dealroom',
  },
  {
    id: 'xai',
    entityId: 'xai',
    name: 'xAI',
    tickerOrStage: 'Frontier Lab · Grok',
    layer: 'software',
    cohort: 'frontier',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#52524E',
    revenueByYearB: {
      '2022': null,
      '2023': null,
      '2024': 0.1,
      '2025': 0.5,
      '2026': 2.0,
    },
    gaapNote:
      'Standalone Grok/API ARR tracked ~$100M (2024) → ~$350M–$500M (2025) → ~$2B target (2026); combined entity w/ X generated $3.2B GAAP in 2025.',
    latestDisplay: '~$2.0B AI Run-Rate',
    summary:
      'Scaled on the 200k+ GPU Colossus supercluster with SuperGrok subscriptions, API endpoints, and enterprise compute rentals alongside integration into the X / SpaceX ecosystem.',
    sourceLabel: 'Investor Updates & Sacra Estimates',
  },
  {
    id: 'scale-ai',
    entityId: 'scale-ai',
    name: 'Scale AI',
    tickerOrStage: 'Private · RLHF & Defense',
    layer: 'software',
    cohort: 'infra_data',
    metricBasis: 'GAAP / Fiscal Rev',
    accentHex: '#0284C7',
    revenueByYearB: {
      '2022': 0.25,
      '2023': 0.68,
      '2024': 0.87,
      '2025': 1.5,
      '2026': 1.2,
    },
    latestDisplay: '$1.2B+ Est.',
    summary:
      'Post-training expert data foundry and government AI platform—scaling from $870M in 2024 to $1B–$2B in 2025 before pivoting heavily toward enterprise & defense contracts in 2026.',
    sourceLabel: 'Company Reports & Sacra',
  },
  {
    id: 'perplexity',
    entityId: 'perplexity',
    name: 'Perplexity',
    tickerOrStage: 'Private · Answer Engine',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#0D9488',
    revenueByYearB: {
      '2022': null,
      '2023': 0.01,
      '2024': 0.063,
      '2025': 0.5,
      '2026': 1.0,
    },
    latestDisplay: '$1.0B ARR',
    summary:
      'Cited real-time AI search scaled from $63M ARR (2024) to ~$500M (2025) and crossed the $1.0B annual revenue run-rate milestone in Nov 2026 via Pro, Enterprise, and telecom partnerships.',
    sourceLabel: 'Company Disclosures & Specter',
  },
  {
    id: 'mistral',
    entityId: 'mistral',
    name: 'Mistral AI',
    tickerOrStage: 'Private · Sovereign Models',
    layer: 'software',
    cohort: 'frontier',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#D97706',
    revenueByYearB: {
      '2022': null,
      '2023': null,
      '2024': 0.03,
      '2025': 0.15,
      '2026': 0.6,
    },
    latestDisplay: '$400M–$1B Target',
    summary:
      'Europe’s flagship model lab grew from ~$30M ARR (2024) past $100M+ (2025) and $400M+ in early 2026, tracking toward a $1B year-end run-rate on sovereign enterprise deployments.',
    sourceLabel: 'CEO Disclosures (Arthur Mensch)',
  },
  {
    id: 'harvey',
    entityId: 'harvey',
    name: 'Harvey',
    tickerOrStage: 'Private · Legal AI',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#9F1239',
    revenueByYearB: {
      '2022': null,
      '2023': 0.01,
      '2024': 0.05,
      '2025': 0.19,
      '2026': 0.4,
    },
    latestDisplay: '$400M+ ARR',
    summary:
      'Vertical legal AI leader expanded across AmLaw 100 and corporate legal teams—rising from $50M ARR (Dec 2024) to $190M (Dec 2025) and past $400M ARR in late 2026.',
    sourceLabel: 'Company Disclosures & Sacra',
  },
  {
    id: 'sierra',
    entityId: 'sierra',
    name: 'Sierra',
    tickerOrStage: 'Private · Customer Agents',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#059669',
    revenueByYearB: {
      '2022': null,
      '2023': null,
      '2024': 0.025,
      '2025': 0.1,
      '2026': 0.4,
    },
    latestDisplay: '$400M ARR',
    summary:
      'Outcome-priced autonomous customer experience agents launched in Feb 2024, hitting $100M ARR in 7 quarters (Nov 2025) and scaling to ~$400M ARR by late 2026.',
    sourceLabel: 'Sierra Announcements & Market Tracking',
  },
  {
    id: 'glean',
    entityId: 'glean',
    name: 'Glean',
    tickerOrStage: 'Private · Enterprise Search',
    layer: 'application',
    cohort: 'vertical_apps',
    metricBasis: 'ARR / Run-Rate',
    accentHex: '#4F46E5',
    revenueByYearB: {
      '2022': 0.015,
      '2023': 0.04,
      '2024': 0.1,
      '2025': 0.2,
      '2026': 0.38,
    },
    latestDisplay: '$380M+ ARR',
    summary:
      'Permission-aware enterprise Work AI search and agents doubled from $100M ARR (early 2025) to $200M (Dec 2025) and $300M+ by May 2026.',
    sourceLabel: 'Glean Press Releases & Sacra',
  },
  {
    id: 'nvidia',
    entityId: 'nvidia',
    name: 'NVIDIA',
    tickerOrStage: 'NVDA · AI Silicon Leader',
    layer: 'chip',
    cohort: 'silicon',
    metricBasis: 'GAAP / Fiscal Rev',
    accentHex: '#15803D',
    revenueByYearB: {
      '2022': 26.91,
      '2023': 26.97,
      '2024': 60.92,
      '2025': 130.5,
      '2026': 215.94,
    },
    latestDisplay: '$215.9B FY26',
    summary:
      'Fiscal-year GAAP revenue surged 8x in three years—from $26.97B (FY23) to $60.92B (FY24), $130.50B (FY25), and $215.94B (FY26) on Hopper and Blackwell datacenter demand.',
    sourceLabel: 'SEC EDGAR 10-K (FY22–FY26)',
  },
];

export function formatRevenueB(valB: number | null): string {
  if (valB === null || Number.isNaN(valB)) return '—';
  if (valB >= 100) return `$${valB.toFixed(0)}B`;
  if (valB >= 10) return `$${valB.toFixed(1)}B`;
  if (valB >= 1) return `$${valB.toFixed(2).replace(/\.00$/, '.0')}B`;
  const millions = Math.round(valB * 1000);
  return `$${millions}M`;
}

export function formatGrowthRatio(
  prevB: number | null,
  currB: number | null
): string {
  if (prevB === null || currB === null || prevB <= 0) return '—';
  const ratio = currB / prevB;
  if (ratio >= 2.5) {
    return `${ratio.toFixed(1)}x`;
  }
  const pct = Math.round((ratio - 1) * 100);
  return `${pct > 0 ? '+' : ''}${pct}%`;
}
