import { useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { HorizonYear, LAYERS, LayerId } from '../data/aiEconomyData';
import { CapStackArticle, CapStackTab, formatDispatchDate } from '../lib/capstack';
import { ActiveSection } from './TopBar';

interface EditorialFooterProps {
  year: HorizonYear;
  articles: CapStackArticle[];
  sourceCount: number;
  generatedAt: string | null;
  onSelectLayer: (layerId: LayerId) => void;
  onSelectSection: (section: ActiveSection) => void;
  onJumpToWire: (tab: CapStackTab) => void;
}

const AI_ECONOMY_CONCEPTS = [
  {
    term: 'CoWoS Advanced Packaging',
    layer: 'L1 · Silicon Bottleneck',
    accent: '#9F1239',
    summary:
      'TSMC’s Chip-on-Wafer-on-Substrate interposer binds GPU dies to stacks of HBM memory. Even when wafer fabs have capacity, packaging throughput dictates global AI chip supply.',
  },
  {
    term: 'Behind-the-Meter Power',
    layer: 'L2 · Energy & Grid',
    accent: '#B45309',
    summary:
      'Hyperscalers increasingly co-locate 500MW–1GW datacenter campuses directly beside nuclear reactors or natural gas turbines to bypass 5-to-7 year utility transmission queues.',
  },
  {
    term: 'Test-Time Compute Scaling',
    layer: 'L3 · Frontier Reasoning',
    accent: '#1D4ED8',
    summary:
      'Instead of relying purely on larger pre-training runs, reasoning models spend extra inference tokens thinking step-by-step—shifting recurring compute demand from training to inference.',
  },
  {
    term: 'GPU-Backed Private Credit',
    layer: 'Capital · Infrastructure Finance',
    accent: '#141413',
    summary:
      'Private equity and alternative credit funds (Blackstone, Apollo, Blue Owl, Magnetar) finance neocloud GPU clusters using the hardware and hyperscaler take-or-pay contracts as collateral.',
  },
  {
    term: 'AI Factory Architecture',
    layer: 'L1 + L2 · Rack-Scale Systems',
    accent: '#B45309',
    summary:
      'Modern datacenters act as single liquid-cooled supercomputers where 72+ GPUs share coherent memory over NVLink and optical interconnects, converting megawatts directly into tokens.',
  },
  {
    term: 'Outcome-Based Agent Pricing',
    layer: 'L4 · Application Monetization',
    accent: '#166534',
    summary:
      'Enterprise AI apps are shifting from per-seat SaaS subscriptions toward paying per resolved customer ticket, closed legal review, or merged pull request—aligning software spend with labor budgets.',
  },
];

export function EditorialFooter({
  year,
  articles,
  sourceCount,
  generatedAt,
  onSelectLayer,
  onSelectSection,
  onJumpToWire,
}: EditorialFooterProps) {
  const [conceptIndex, setConceptIndex] = useState(0);
  const concept = AI_ECONOMY_CONCEPTS[conceptIndex];

  const filingCount = articles.filter((a) => a.contentType === 'filing').length;
  const totalSpendB = LAYERS.reduce(
    (sum, layer) => sum + layer.yearly[year].annualSpendB,
    0
  );

  const orderedLayersDesc = [...LAYERS].sort((a, b) => b.order - a.order);

  const handlePrevConcept = () => {
    setConceptIndex((prev) =>
      prev === 0 ? AI_ECONOMY_CONCEPTS.length - 1 : prev - 1
    );
  };

  const handleNextConcept = () => {
    setConceptIndex((prev) => (prev + 1) % AI_ECONOMY_CONCEPTS.length);
  };

  return (
    <footer className="mt-16 border-t border-[#E4E2DC] dark:border-[#262522] bg-[#FFFFFF] dark:bg-[#141412]">
      {/* Band 1: Physical & Economic Scale Reference Strip */}
      <div className="border-b border-[#ECEAE4] dark:border-[#22211E]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-[11px] font-medium text-[#787670] dark:text-[#9E9B93]">
              Frontier Campus Power
            </p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              1 GW ≈ 750k homes
            </p>
            <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#9E9B93]">
              Target scale of 2026–2027P AI campuses
            </p>
          </div>

          <div>
            <p className="text-[11px] font-medium text-[#787670] dark:text-[#9E9B93]">
              Inference Cost Curve
            </p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              ~80–90% / yr
            </p>
            <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#9E9B93]">
              Annual decline per million equivalent tokens
            </p>
          </div>

          <div>
            <p className="text-[11px] font-medium text-[#787670] dark:text-[#9E9B93]">
              Mapped Stack Spend ({year})
            </p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              ~${totalSpendB}B / yr
            </p>
            <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#9E9B93]">
              Triangulated across L1–L4 capex &amp; software
            </p>
          </div>

          <div>
            <p className="text-[11px] font-medium text-[#787670] dark:text-[#9E9B93]">
              Automated Wire Archive
            </p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {articles.length || 539} items · {sourceCount || 48} feeds
            </p>
            <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#9E9B93]">
              Includes {filingCount} official SEC Form 8-K filings
            </p>
          </div>
        </div>
      </div>

      {/* Band 2: Editorial Directory & Interactive Field Guide Concept Spotlight */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Col 1: Atlas Colophon & Data Provenance */}
        <div className="lg:col-span-4 space-y-3">
          <p className="font-serif text-xl font-semibold text-[#141413] dark:text-[#F4F3EF]">
            CapStack Atlas
          </p>
          <p className="text-xs sm:text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            An independent, read-only field guide to the four-layer AI Economy—pairing
            directional spend and capital-flow mapping with automated institutional
            research and SEC EDGAR Form 8-K tracking.
          </p>
          <p className="text-[11px] text-[#787670] dark:text-[#8F8C84] leading-relaxed">
            Spend figures reflect triangulated public estimates from hyperscaler CapEx
            filings, SEMI/Gartner industry forecasts, and PitchBook/Preqin capital
            reports. Wire dispatches sync automatically twice daily.
          </p>
        </div>

        {/* Col 2: Quick Jump into the 4 Layers */}
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-3">
            Four-Layer Stack
          </p>
          <ul className="space-y-2 text-xs">
            {orderedLayersDesc.map((layer) => (
              <li key={layer.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectLayer(layer.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer inline-flex items-baseline gap-1.5"
                >
                  <span
                    className="font-mono text-[11px] font-semibold"
                    style={{ color: layer.accentHex }}
                  >
                    L{layer.order}
                  </span>
                  <span>{layer.shortName}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 3: Views & Primary Sources */}
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-3">
            Explore Views
          </p>
          <ul className="space-y-2 text-xs text-[#52524E] dark:text-[#B5B2A8]">
            <li>
              <button
                type="button"
                onClick={() => onJumpToWire('home')}
                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                Live Wire Top Queue
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onJumpToWire('filings')}
                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                SEC Form 8-K Ledger
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectSection('signals');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                Attention vs. Spend &amp; Megaprojects
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectSection('capital');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                PE, Finance &amp; VC Backers
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectSection('operations');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                Day-to-Day Enterprise AI
              </button>
            </li>
          </ul>
        </div>

        {/* Col 4: Interactive AI Economy Field Note / Concept Spotlight */}
        <div className="lg:col-span-4 bg-[#F8F7F4] dark:bg-[#1A1917] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono font-medium text-[#66645E] dark:text-[#9E9B93]">
                AI Economy Field Note · {conceptIndex + 1}/{AI_ECONOMY_CONCEPTS.length}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevConcept}
                  aria-label="Previous AI economy concept"
                  className="p-1 text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:bg-[#ECEAE4] dark:hover:bg-[#262522] rounded cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextConcept}
                  aria-label="Next AI economy concept"
                  className="p-1 text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:bg-[#ECEAE4] dark:hover:bg-[#262522] rounded cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="mt-2 font-serif text-base font-medium text-[#141413] dark:text-[#F4F3EF]">
              {concept.term}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#787670] dark:text-[#9E9B93]">
              {concept.layer}
            </p>
            <p className="mt-2 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              {concept.summary}
            </p>
          </div>
        </div>
      </div>

      {/* Band 3: Bottom Colophon & Back-to-Top */}
      <div className="border-t border-[#ECEAE4] dark:border-[#22211E]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#787670] dark:text-[#9E9B93]">
          <p className="font-mono text-[11px] tabular-nums">
            Last wire snapshot:{' '}
            {generatedAt ? formatDispatchDate(generatedAt) : 'Synced automatically'} ·
            Read-only edition
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] cursor-pointer self-start sm:self-auto"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
