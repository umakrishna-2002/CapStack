import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  EconomyEntity,
  HorizonYear,
  INVESTORS,
  Investor,
  InvestorClass,
  LAYER_MAP,
  LAYERS,
  LayerId,
} from '../data/aiEconomyData';
import {
  CapStackArticle,
  FORMAT_LABELS,
  formatDispatchDate,
  getArticlesForInvestor,
} from '../lib/capstack';
import { matchesSearchQuery } from '../lib/search';

interface CapitalLandscapeProps {
  year: HorizonYear;
  initialLayerFilter?: LayerId | 'all';
  entities: EconomyEntity[];
  articles: CapStackArticle[];
  theme: 'light' | 'dark';
  onInspectInvestorInStack: (investorId: string) => void;
  onInspectEntityInStack: (entityId: string) => void;
  onOpenArticle: (article: CapStackArticle) => void;
}

const CAPITAL_CLASSES: {
  id: InvestorClass;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  roleSummary: string;
  primaryMechanism: string;
}[] = [
  {
    id: 'PE',
    label: 'Private Equity & Infra Funds',
    shortLabel: 'Private Equity',
    color: '#B45309',
    darkColor: '#F59E0B',
    roleSummary:
      'Finances physical datacenters, power generation, fab joint ventures, and enterprise SaaS buyouts.',
    primaryMechanism: 'Real-asset buyouts, infrastructure funds, fab JVs',
  },
  {
    id: 'Financial',
    label: 'Banks, Private Credit & Sovereign Wealth',
    shortLabel: 'Financial & Sovereign',
    color: '#141413',
    darkColor: '#D6D3CB',
    roleSummary:
      'Underwrites hyperscaler bonds, GPU-collateralized credit lines, and multi-hundred-billion sovereign AI vehicles.',
    primaryMechanism: 'Revolving credit, GPU-backed debt, sovereign anchor equity',
  },
  {
    id: 'VC',
    label: 'Venture Capital & Growth Equity',
    shortLabel: 'Venture Capital',
    color: '#1D4ED8',
    darkColor: '#60A5FA',
    roleSummary:
      'Absorbs high technical risk across frontier foundation labs, developer tooling, and vertical AI applications.',
    primaryMechanism: 'Seed to Series F equity, tender offers, crossover funds',
  },
];

const FLOW_MATRIX: {
  from: InvestorClass;
  to: LayerId;
  weight: number;
  note: string;
}[] = [
  { from: 'PE', to: 'chip', weight: 4, note: 'Fab JVs (Apollo/Brookfield) & chip carve-outs' },
  { from: 'PE', to: 'infrastructure', weight: 10, note: 'Dominant datacenter & power real-asset buyouts' },
  { from: 'PE', to: 'software', weight: 3, note: 'Enterprise data & cyber software control stakes' },
  { from: 'PE', to: 'application', weight: 5, note: 'Vertical SaaS rollups retrofitting AI copilots' },
  { from: 'Financial', to: 'chip', weight: 6, note: 'Sovereign stakes (Arm/TSMC) & semiconductor debt' },
  { from: 'Financial', to: 'infrastructure', weight: 9, note: 'GPU-backed private credit, Stargate & hyperscaler bonds' },
  { from: 'Financial', to: 'software', weight: 6, note: 'Frontier lab revolving credit lines & sovereign equity' },
  { from: 'Financial', to: 'application', weight: 3, note: 'Late-stage M&A advisory & corporate credit' },
  { from: 'VC', to: 'chip', weight: 3, note: 'Specialized inference silicon (Cerebras, Groq)' },
  { from: 'VC', to: 'infrastructure', weight: 4, note: 'Neocloud early equity & crossover growth rounds' },
  { from: 'VC', to: 'software', weight: 10, note: 'Primary engine for frontier models & MLOps platforms' },
  { from: 'VC', to: 'application', weight: 9, note: 'High-velocity vertical AI & autonomous agent startups' },
];

export function CapitalLandscape({
  year,
  initialLayerFilter = 'all',
  entities,
  articles,
  theme,
  onInspectInvestorInStack,
  onInspectEntityInStack,
  onOpenArticle,
}: CapitalLandscapeProps) {
  const [classFilter, setClassFilter] = useState<InvestorClass | 'all'>('all');
  const [layerFilter, setLayerFilter] = useState<LayerId | 'all'>(
    initialLayerFilter
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredFlow, setHoveredFlow] = useState<{
    from: InvestorClass;
    to: LayerId;
    note: string;
  } | null>(null);
  const [selectedInvestorId, setSelectedInvestorId] = useState<string>(
    INVESTORS[0].id
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  useEffect(() => {
    if (!mobileDetailOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDetailOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileDetailOpen]);

  const isDark = theme === 'dark';

  const orderedLayersRight = useMemo(
    () => [...LAYERS].sort((a, b) => b.order - a.order),
    []
  );

  const entityNameById = useMemo(
    () => new Map(entities.map((e) => [e.id, e.name])),
    [entities]
  );

  const filteredInvestors = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;
    return INVESTORS.filter((inv) => {
      if (classFilter !== 'all' && inv.investorClass !== classFilter)
        return false;
      if (layerFilter !== 'all' && !inv.layers.includes(layerFilter))
        return false;
      if (hasQuery) {
        const classLabel =
          inv.investorClass === 'PE'
            ? 'private equity pe'
            : inv.investorClass === 'VC'
            ? 'venture capital vc'
            : 'financial bank sovereign wealth';
        const portfolioNames = inv.portfolioIds
          .map((eid) => entityNameById.get(eid) ?? '')
          .join(' ');
        const layerNames = inv.layers
          .map((lid) => LAYER_MAP[lid].shortName)
          .join(' ');
        const hay = [
          inv.name,
          classLabel,
          inv.subType,
          inv.hq,
          inv.instrument,
          inv.thesis,
          inv.headlineDeals.join(' '),
          portfolioNames,
          layerNames,
        ].join(' ');
        if (!matchesSearchQuery(hay, searchQuery)) return false;
      }
      return true;
    });
  }, [classFilter, layerFilter, searchQuery, entityNameById]);

  const selectedInvestor: Investor | null =
    filteredInvestors.find((i) => i.id === selectedInvestorId) ??
    filteredInvestors[0] ??
    null;

  const leftNodes = CAPITAL_CLASSES.map((c, idx) => ({
    ...c,
    x: 20,
    y: 34 + idx * 96,
    w: 255,
    h: 72,
  }));

  const rightNodes = orderedLayersRight.map((l, idx) => ({
    ...l,
    x: 645,
    y: 18 + idx * 74,
    w: 255,
    h: 58,
  }));

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
            Capital Architecture · Private Equity, Financial Institutions &amp; Venture Capital
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            Who Funds Each Layer of the AI Economy
          </h2>
          <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            No single capital pool can finance a multi-trillion-dollar buildout.
            Private equity and private credit carry physical datacenter and power
            assets (Layers 1–2), while venture capital absorbs frontier model and
            application-layer risk (Layers 3–4).
          </p>
        </div>

        <div className="text-xs text-[#66645E] dark:text-[#9E9B93] shrink-0">
          Click any capital source or layer node below to filter the institutional ledger.
        </div>
      </div>

      {/* Interactive SVG Capital-to-Layer Flow Diagram */}
      <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-[#141413] dark:text-[#F4F3EF]">
            Capital Flow Intensity by Layer ({year} Estimates)
          </h3>
          <span className="text-xs text-[#52524E] dark:text-[#B5B2A8] min-h-[18px]">
            {hoveredFlow ? (
              <>
                <strong className="text-[#141413] dark:text-[#F4F3EF]">
                  {
                    CAPITAL_CLASSES.find((c) => c.id === hoveredFlow.from)
                      ?.shortLabel
                  }{' '}
                  → {LAYER_MAP[hoveredFlow.to].shortName}:
                </strong>{' '}
                {hoveredFlow.note}
              </>
            ) : (
              'Hover any ribbon to see the dominant financing structure'
            )}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 920 320"
            className="w-full min-w-[700px] h-auto select-none"
            role="img"
            aria-label="Capital flows from Private Equity, Financial Institutions, and Venture Capital into the four AI economy layers"
          >
            {FLOW_MATRIX.map((flow) => {
              const src = leftNodes.find((n) => n.id === flow.from)!;
              const dst = rightNodes.find((n) => n.id === flow.to)!;

              const srcOffset =
                (orderedLayersRight.findIndex((l) => l.id === flow.to) - 1.5) *
                10;
              const dstOffset =
                (CAPITAL_CLASSES.findIndex((c) => c.id === flow.from) - 1) * 10;

              const x1 = src.x + src.w;
              const y1 = src.y + src.h / 2 + srcOffset;
              const x2 = dst.x;
              const y2 = dst.y + dst.h / 2 + dstOffset;
              const cx1 = x1 + 145;
              const cx2 = x2 - 145;

              const isMatchClass =
                classFilter === 'all' || classFilter === flow.from;
              const isMatchLayer =
                layerFilter === 'all' || layerFilter === flow.to;
              const isHovered =
                hoveredFlow?.from === flow.from && hoveredFlow?.to === flow.to;

              const active = isMatchClass && isMatchLayer;
              const strokeOpacity = isHovered ? 0.9 : active ? 0.38 : 0.08;

              return (
                <path
                  key={`${flow.from}-${flow.to}`}
                  d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isDark ? src.darkColor : src.color}
                  strokeWidth={Math.max(2, flow.weight * 1.45)}
                  strokeOpacity={strokeOpacity}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredFlow(flow)}
                  onMouseLeave={() => setHoveredFlow(null)}
                  onClick={() => {
                    setClassFilter(flow.from);
                    setLayerFilter(flow.to);
                  }}
                />
              );
            })}

            {/* Left Nodes */}
            {leftNodes.map((node) => {
              const isSelected = classFilter === node.id;
              const count = INVESTORS.filter(
                (i) => i.investorClass === node.id
              ).length;
              const fill = isSelected
                ? isDark
                  ? '#F4F3EF'
                  : '#141413'
                : isDark
                ? '#1E1D1B'
                : '#F8F7F4';
              const stroke = isSelected
                ? isDark
                  ? '#F4F3EF'
                  : '#141413'
                : isDark
                ? '#353430'
                : '#D6D3CB';
              const titleColor = isSelected
                ? isDark
                  ? '#141413'
                  : '#F8F7F4'
                : isDark
                ? '#F4F3EF'
                : '#141413';
              const subColor = isSelected
                ? isDark
                  ? '#52524E'
                  : '#D6D3CB'
                : isDark
                ? '#A8A59C'
                : '#66645E';

              return (
                <g
                  key={node.id}
                  onClick={() =>
                    setClassFilter((prev) =>
                      prev === node.id ? 'all' : node.id
                    )
                  }
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.25}
                  />
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={3}
                    rx={1.5}
                    fill={isDark ? node.darkColor : node.color}
                  />
                  <text
                    x={node.x + 14}
                    y={node.y + 27}
                    fill={titleColor}
                    fontSize="12.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.shortLabel}
                  </text>
                  <text
                    x={node.x + 14}
                    y={node.y + 45}
                    fill={subColor}
                    fontSize="10.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.primaryMechanism.slice(0, 38)}
                  </text>
                  <text
                    x={node.x + 14}
                    y={node.y + 61}
                    fill={subColor}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {count} institutions tracked
                  </text>
                </g>
              );
            })}

            {/* Right Nodes */}
            {rightNodes.map((node) => {
              const isSelected = layerFilter === node.id;
              const spend = node.yearly[year].annualSpendB;
              const fill = isSelected
                ? isDark
                  ? '#F4F3EF'
                  : '#141413'
                : isDark
                ? '#1E1D1B'
                : '#F8F7F4';
              const stroke = isSelected
                ? isDark
                  ? '#F4F3EF'
                  : '#141413'
                : isDark
                ? '#353430'
                : '#D6D3CB';
              const titleColor = isSelected
                ? isDark
                  ? '#141413'
                  : '#F8F7F4'
                : isDark
                ? '#F4F3EF'
                : '#141413';
              const subColor = isSelected
                ? isDark
                  ? '#52524E'
                  : '#D6D3CB'
                : isDark
                ? '#A8A59C'
                : '#52524E';

              return (
                <g
                  key={node.id}
                  onClick={() =>
                    setLayerFilter((prev) =>
                      prev === node.id ? 'all' : node.id
                    )
                  }
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={8}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.25}
                  />
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={3}
                    rx={1.5}
                    fill={node.accentHex}
                  />
                  <text
                    x={node.x + 14}
                    y={node.y + 25}
                    fill={titleColor}
                    fontSize="12.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    L{node.order} · {node.shortName}
                  </text>
                  <text
                    x={node.x + 14}
                    y={node.y + 44}
                    fill={subColor}
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    ~${spend}B/yr est. · {node.yearly[year].progressPct}% built
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* 3 Capital Pillar Summary Row */}
        <div className="mt-5 pt-5 border-t border-[#ECEAE4] dark:border-[#262522] grid grid-cols-1 md:grid-cols-3 gap-6">
          {CAPITAL_CLASSES.map((c) => (
            <div key={c.id}>
              <p className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] flex items-center gap-2">
                <span
                  className="inline-block w-2 h-2 rounded-[2px]"
                  style={{ backgroundColor: isDark ? c.darkColor : c.color }}
                  aria-hidden="true"
                />
                {c.label}
              </p>
              <p className="mt-1 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                {c.roleSummary}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg">
            {(
              [
                { id: 'all', label: 'All Capital' },
                { id: 'PE', label: 'Private Equity' },
                { id: 'Financial', label: 'Financial & Sovereign' },
                { id: 'VC', label: 'Venture Capital' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClassFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  classFilter === tab.id
                    ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                    : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg">
            <button
              type="button"
              onClick={() => setLayerFilter('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layerFilter === 'all'
                  ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                  : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
              }`}
            >
              All Layers
            </button>
            {LAYERS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLayerFilter(l.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layerFilter === l.id
                    ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                    : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                }`}
              >
                L{l.order} {l.shortName.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#787670] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter firm, deal, or instrument..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-lg text-[#141413] dark:text-[#F4F3EF] placeholder:text-[#8F8C84] focus:outline-none focus:border-[#141413] dark:focus:border-[#F4F3EF]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787670] hover:text-[#141413] dark:hover:text-[#F4F3EF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Institutional Ledger + Selected Backer Detail Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#141412] text-[11px] font-medium text-[#66645E] dark:text-[#9E9B93]">
                  <th className="py-3 px-4">Institution</th>
                  <th className="py-3 px-4">Capital Class</th>
                  <th className="py-3 px-4">Active Layers</th>
                  <th className="py-3 px-4">Est. AI Capital / Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE9] dark:divide-[#22211E] text-sm">
                {filteredInvestors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-10 px-4 text-center text-xs text-[#787670] dark:text-[#9E9B93]"
                    >
                      <p>No institutions match the selected filters.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setClassFilter('all');
                          setLayerFilter('all');
                          setSearchQuery('');
                        }}
                        className="mt-2 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredInvestors.map((inv) => {
                    const isSelected = selectedInvestor?.id === inv.id;
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => {
                          setSelectedInvestorId(inv.id);
                          if (
                            typeof window !== 'undefined' &&
                            window.innerWidth < 1280
                          ) {
                            setMobileDetailOpen(true);
                          }
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#F1EFEA] dark:bg-[#242320]'
                            : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1D1C19]'
                        }`}
                      >
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                            {inv.name}
                          </div>
                          <div className="text-xs text-[#787670] dark:text-[#9E9B93]">
                            {inv.subType}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <span className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF]">
                            {inv.investorClass === 'PE'
                              ? 'Private Equity'
                              : inv.investorClass === 'Financial'
                              ? 'Financial / Sov.'
                              : 'Venture Capital'}
                          </span>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-xs tabular-nums">
                            {inv.layers.map((lid) => (
                              <span
                                key={lid}
                                style={{ color: LAYER_MAP[lid].accentHex }}
                                className="font-medium"
                              >
                                L{LAYER_MAP[lid].order}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top font-mono text-xs text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                          {inv.estimatedAiCapital}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Investor Deep Dive Card (Desktop xl+) */}
        <aside className="hidden xl:block xl:col-span-4 xl:sticky xl:top-20 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
          {selectedInvestor ? (
            <InvestorDetailContent
              selectedInvestor={selectedInvestor}
              entities={entities}
              articles={articles}
              onInspectEntityInStack={onInspectEntityInStack}
              onInspectInvestorInStack={onInspectInvestorInStack}
              onOpenArticle={onOpenArticle}
            />
          ) : (
            <div className="py-10 text-center text-xs text-[#787670] dark:text-[#9E9B93]">
              Select an institution from the table to inspect its AI thesis and deals.
            </div>
          )}
        </aside>
      </div>

      {/* Mobile / Tablet Slide-Over Investor Detail Drawer (< xl) */}
      {mobileDetailOpen && selectedInvestor && (
        <div
          className="fixed inset-0 z-50 xl:hidden flex justify-end bg-[#141413]/55 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Institution details"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#171715] h-full border-l border-[#E4E2DC] dark:border-[#2A2925] flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E4E2DC] dark:border-[#262522] flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#66645E] dark:text-[#9E9B93] truncate">
                {selectedInvestor.name}
              </span>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                aria-label="Close institution details"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-md cursor-pointer shrink-0"
              >
                <span>Close</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <InvestorDetailContent
                selectedInvestor={selectedInvestor}
                entities={entities}
                articles={articles}
                onInspectEntityInStack={(id) => {
                  setMobileDetailOpen(false);
                  onInspectEntityInStack(id);
                }}
                onInspectInvestorInStack={(id) => {
                  setMobileDetailOpen(false);
                  onInspectInvestorInStack(id);
                }}
                onOpenArticle={(a) => {
                  setMobileDetailOpen(false);
                  onOpenArticle(a);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function InvestorDetailContent({
  selectedInvestor,
  entities,
  articles,
  onInspectEntityInStack,
  onInspectInvestorInStack,
  onOpenArticle,
}: {
  selectedInvestor: Investor;
  entities: EconomyEntity[];
  articles: CapStackArticle[];
  onInspectEntityInStack: (entityId: string) => void;
  onInspectInvestorInStack: (investorId: string) => void;
  onOpenArticle: (article: CapStackArticle) => void;
}) {
  const liveResearch = getArticlesForInvestor(
    articles,
    selectedInvestor.id,
    selectedInvestor.name
  ).slice(0, 3);

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#9E9B93]">
        <span>{selectedInvestor.subType}</span>
        <span>{selectedInvestor.hq}</span>
      </div>

      <h3 className="mt-2 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
        {selectedInvestor.name}
      </h3>

      <div className="mt-4 py-3.5 border-y border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
          Estimated AI Capital Scope
        </p>
        <p className="mt-0.5 font-mono text-sm font-semibold text-[#141413] dark:text-[#F4F3EF]">
          {selectedInvestor.estimatedAiCapital}
        </p>
        <p className="mt-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
          Financing Instrument
        </p>
        <p className="mt-0.5 text-xs text-[#52524E] dark:text-[#B5B2A8]">
          {selectedInvestor.instrument}
        </p>
      </div>

      <p className="mt-4 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
        {selectedInvestor.thesis}
      </p>

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Signature Deals &amp; Commitments
        </p>
        <ul className="space-y-1.5 text-xs text-[#52524E] dark:text-[#B5B2A8]">
          {selectedInvestor.headlineDeals.map((d, i) => (
            <li key={i} className="flex gap-2">
              <span className="font-mono text-[#787670] dark:text-[#9E9B93]">
                0{i + 1}.
              </span>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Mapped Portfolio Entities
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
          {entities
            .filter(
              (e) =>
                selectedInvestor.portfolioIds.includes(e.id) ||
                e.backers.includes(selectedInvestor.id)
            )
            .map((ent) => (
              <button
                key={ent.id}
                type="button"
                onClick={() => onInspectEntityInStack(ent.id)}
                className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                {ent.name}
              </button>
            ))}
        </div>
      </div>

      {liveResearch.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
          <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2.5">
            Live CapStack Research ({liveResearch.length})
          </p>
          <div className="space-y-2">
            {liveResearch.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpenArticle(a)}
                className="w-full text-left group pb-2 border-b border-[#F4F2ED] dark:border-[#22211E] last:border-b-0 cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  <span className="truncate">
                    {FORMAT_LABELS[a.contentType] || a.contentType}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatDispatchDate(a.publishedAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#141413] dark:text-[#F4F3EF] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] line-clamp-2">
                  {a.title}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onInspectInvestorInStack(selectedInvestor.id)}
        className="mt-6 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#F8F7F4] dark:text-[#141413] bg-[#141413] dark:bg-[#F4F3EF] hover:bg-[#2B2A28] dark:hover:bg-[#E4E2DC] rounded-md transition-colors cursor-pointer"
      >
        <span>Highlight Portfolio in 4-Layer Stack</span>
        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
