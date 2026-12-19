import { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, TrendingUp } from 'lucide-react';
import { LAYERS } from '../data/aiEconomyData';
import {
  AI_COMPANY_REVENUES,
  AiCompanyRevenue,
  REVENUE_YEARS,
  RevenueCohort,
  formatGrowthRatio,
  formatRevenueB,
} from '../data/aiRevenueData';

interface AiRevenueTrackerProps {
  onInspectEntityInStack: (entityId: string) => void;
}

type CohortFilter = 'ai_native' | RevenueCohort | 'all_with_silicon';
type ChartScale = 'linear' | 'log';

const COHORT_TABS: { id: CohortFilter; label: string }[] = [
  { id: 'ai_native', label: 'All AI-Native (13)' },
  { id: 'frontier', label: 'Frontier Labs' },
  { id: 'infra_data', label: 'Infra & Data' },
  { id: 'vertical_apps', label: 'AI Apps & Agents' },
  { id: 'all_with_silicon', label: 'Include NVIDIA Silicon' },
];

const LOG_MIN_B = 0.01; // $10M floor for log-scale plotting

export function AiRevenueTracker({
  onInspectEntityInStack,
}: AiRevenueTrackerProps) {
  const [cohort, setCohort] = useState<CohortFilter>('ai_native');
  const [scale, setScale] = useState<ChartScale>('log');
  const [selectedId, setSelectedId] = useState<string>('anthropic');

  const visibleCompanies = useMemo(() => {
    return AI_COMPANY_REVENUES.filter((c) => {
      if (cohort === 'all_with_silicon') return true;
      if (cohort === 'ai_native') return c.cohort !== 'silicon';
      return c.cohort === cohort;
    });
  }, [cohort]);

  const activeCompany: AiCompanyRevenue = useMemo(() => {
    const found = visibleCompanies.find((c) => c.id === selectedId);
    return found ?? visibleCompanies[0] ?? AI_COMPANY_REVENUES[0];
  }, [visibleCompanies, selectedId]);

  // Chart companies: show top 7 in current filter (always including activeCompany)
  const chartedCompanies = useMemo(() => {
    const sorted = [...visibleCompanies].sort(
      (a, b) => (b.revenueByYearB['2026'] ?? 0) - (a.revenueByYearB['2026'] ?? 0)
    );
    const top = sorted.slice(0, 7);
    if (!top.some((c) => c.id === activeCompany.id)) {
      top.push(activeCompany);
    }
    return top;
  }, [visibleCompanies, activeCompany]);

  // Compute SVG chart geometry
  const chartGeom = useMemo(() => {
    const width = 760;
    const height = 290;
    const padLeft = 58;
    const padRight = 28;
    const padTop = 20;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    let maxVal = 1;
    for (const c of chartedCompanies) {
      for (const y of REVENUE_YEARS) {
        const v = c.revenueByYearB[y];
        if (v !== null && v > maxVal) maxVal = v;
      }
    }

    // Nice ceiling
    const ceiling =
      maxVal > 150
        ? 250
        : maxVal > 60
        ? 100
        : maxVal > 20
        ? 50
        : maxVal > 8
        ? 12
        : maxVal > 3
        ? 6
        : 2;

    const logMin = Math.log10(LOG_MIN_B);
    const logMax = Math.log10(ceiling);

    const xForIndex = (idx: number) =>
      padLeft + (idx / (REVENUE_YEARS.length - 1)) * plotW;

    const yForVal = (val: number) => {
      if (scale === 'log') {
        const clamped = Math.max(LOG_MIN_B, val);
        const t = (Math.log10(clamped) - logMin) / (logMax - logMin);
        return padTop + plotH - t * plotH;
      }
      const t = Math.max(0, Math.min(1, val / ceiling));
      return padTop + plotH - t * plotH;
    };

    const yTicks =
      scale === 'log'
        ? [0.01, 0.1, 1, 10, 100, 250].filter((t) => t <= ceiling)
        : [0, ceiling * 0.25, ceiling * 0.5, ceiling * 0.75, ceiling];

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      xForIndex,
      yForVal,
      yTicks,
    };
  }, [chartedCompanies, scale]);

  const combined2026B = useMemo(() => {
    const sum = visibleCompanies.reduce(
      (acc, c) => acc + (c.revenueByYearB['2026'] ?? 0),
      0
    );
    return sum;
  }, [visibleCompanies]);

  const anthropic = AI_COMPANY_REVENUES[0];
  const openai = AI_COMPANY_REVENUES[1];

  const activeLayerMeta = LAYERS.find((l) => l.id === activeCompany.layer);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
            Multi-Year AI Monetization · S-1 Filings, SEC 10-K &amp; Reported ARR Milestones
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            AI Companies Revenue Over the Years (2022–2026)
          </h2>
          <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            Tracks multi-year revenue and annualized run-rate (ARR) trajectories
            for Anthropic, OpenAI, CoreWeave, Databricks, Cursor, Palantir, xAI,
            and leading AI-native companies. GAAP revenue and ARR run-rate bases
            are explicitly labeled on every row.
          </p>
        </div>

        {/* Scale Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Chart Scale:
          </span>
          <div
            role="group"
            aria-label="Revenue chart vertical scale"
            className="inline-flex items-center gap-0.5 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
          >
            {(
              [
                { id: 'log', label: 'Log Scale' },
                { id: 'linear', label: 'Linear ($B)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScale(opt.id)}
                className={`px-3 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  scale === opt.id
                    ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] font-medium shadow-xs'
                    : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Anthropic (2026 ARR / 9M GAAP)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
            {anthropic.latestDisplay}
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            $9B (&apos;25) → $81B (&apos;26) · $33.2B 9M GAAP
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            OpenAI (2026 Run-Rate)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
            {openai.latestDisplay}
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            $2B (&apos;23) → $6B (&apos;24) → $20B+ (&apos;25)
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Cohort 2026 Combined Scale
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            ${combined2026B.toFixed(1)}B
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            Across {visibleCompanies.length} filtered AI leaders
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Fastest App Ramp (Cursor)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            $4.0B+ ARR
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            $65M (&apos;24) → $1B (&apos;25) → $4B+ (&apos;26)
          </p>
        </div>
      </div>

      {/* Cohort Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg w-fit max-w-full overflow-x-auto">
        {COHORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCohort(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              cohort === tab.id
                ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Multi-Year Trajectory Chart + Active Company Spotlight */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* SVG Multi-Line Chart */}
        <div className="xl:col-span-8 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                Revenue &amp; ARR Growth Curves (2022–2026)
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                {scale === 'log'
                  ? 'Logarithmic scale ($10M to $250B) highlights compounding growth rates across early and mature leaders.'
                  : 'Linear scale ($B) shows absolute dollar revenue magnitude.'}{' '}
                Click any company to spotlight its 5-year breakdown.
              </p>
            </div>
          </div>

          {/* Interactive Legend Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {chartedCompanies.map((comp) => {
              const isSelected = comp.id === activeCompany.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => setSelectedId(comp.id)}
                  className={`inline-flex items-center gap-1.5 py-0.5 transition-opacity cursor-pointer ${
                    isSelected
                      ? 'opacity-100 font-semibold text-[#141413] dark:text-[#F4F3EF]'
                      : 'opacity-70 hover:opacity-100 text-[#52524E] dark:text-[#B5B2A8]'
                  }`}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: comp.accentHex }}
                  />
                  <span>{comp.name}</span>
                  <span className="font-mono text-[11px] text-[#787670] dark:text-[#9E9B93] tabular-nums">
                    {formatRevenueB(comp.revenueByYearB['2026'])}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Responsive SVG Canvas */}
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
              role="img"
              aria-label="AI companies annual revenue and ARR growth chart from 2022 to 2026"
              className="w-full min-w-[520px] h-auto select-none"
            >
              {/* Horizontal Grid Lines + Y-Axis Labels */}
              {chartGeom.yTicks.map((tick) => {
                const y = chartGeom.yForVal(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={chartGeom.padLeft}
                      x2={chartGeom.width - chartGeom.padRight}
                      y1={y}
                      y2={y}
                      className="stroke-[#ECEAE4] dark:stroke-[#262522]"
                      strokeWidth={1}
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={chartGeom.padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#787670] dark:fill-[#9E9B93] font-mono text-[11px]"
                    >
                      {tick === 0 ? '$0' : formatRevenueB(tick)}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Year Labels */}
              {REVENUE_YEARS.map((yr, idx) => {
                const x = chartGeom.xForIndex(idx);
                return (
                  <text
                    key={yr}
                    x={x}
                    y={chartGeom.height - 8}
                    textAnchor="middle"
                    className="fill-[#52524E] dark:fill-[#B5B2A8] font-mono text-[12px] font-medium"
                  >
                    {yr}
                  </text>
                );
              })}

              {/* Non-selected lines first, then selected line on top */}
              {[
                ...chartedCompanies.filter((c) => c.id !== activeCompany.id),
                ...chartedCompanies.filter((c) => c.id === activeCompany.id),
              ].map((comp) => {
                const isSelected = comp.id === activeCompany.id;
                const pts = REVENUE_YEARS.map((yr, idx) => {
                  const val = comp.revenueByYearB[yr];
                  if (val === null) return null;
                  return {
                    yr,
                    val,
                    x: chartGeom.xForIndex(idx),
                    y: chartGeom.yForVal(val),
                  };
                }).filter(Boolean) as {
                  yr: string;
                  val: number;
                  x: number;
                  y: number;
                }[];

                if (pts.length === 0) return null;
                const pathD = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ');

                return (
                  <g
                    key={comp.id}
                    onClick={() => setSelectedId(comp.id)}
                    className="cursor-pointer"
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={comp.accentHex}
                      strokeWidth={isSelected ? 3 : 1.75}
                      strokeOpacity={isSelected ? 1 : 0.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts.map((p) => (
                      <g key={p.yr}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSelected ? 4.5 : 3}
                          fill={comp.accentHex}
                          fillOpacity={isSelected ? 1 : 0.55}
                          className="stroke-[#FFFFFF] dark:stroke-[#171715]"
                          strokeWidth={isSelected ? 1.5 : 1}
                        />
                        {isSelected && (
                          <text
                            x={p.x}
                            y={p.y - 10}
                            textAnchor="middle"
                            className="fill-[#141413] dark:fill-[#F4F3EF] font-mono text-[10px] font-semibold"
                          >
                            {formatRevenueB(p.val)}
                          </text>
                        )}
                      </g>
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Spotlight Dossier Card */}
        <div className="xl:col-span-4 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div
              className="h-[3px] w-full"
              style={{ backgroundColor: activeCompany.accentHex }}
              aria-hidden="true"
            />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-[#66645E] dark:text-[#9E9B93]">
                    {activeLayerMeta
                      ? `L${activeLayerMeta.order} · ${activeLayerMeta.shortName}`
                      : activeCompany.layer}{' '}
                    · {activeCompany.metricBasis}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                    {activeCompany.name}
                  </h3>
                  <p className="text-xs text-[#787670] dark:text-[#9E9B93]">
                    {activeCompany.tickerOrStage}
                  </p>
                </div>
                <span
                  className="font-mono text-sm font-semibold tabular-nums shrink-0"
                  style={{ color: activeCompany.accentHex }}
                >
                  {activeCompany.latestDisplay}
                </span>
              </div>

              {/* 5-Year Progression Grid */}
              <div className="grid grid-cols-5 gap-1.5 pt-3 border-t border-[#ECEAE4] dark:border-[#262522]">
                {REVENUE_YEARS.map((yr) => {
                  const val = activeCompany.revenueByYearB[yr];
                  return (
                    <div
                      key={yr}
                      className="p-2 rounded-md bg-[#F8F7F4] dark:bg-[#1D1C1A] text-center"
                    >
                      <div className="font-mono text-[10px] text-[#787670] dark:text-[#9E9B93]">
                        {yr}
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                        {formatRevenueB(val)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs py-2 border-y border-[#ECEAE4] dark:border-[#262522]">
                <span className="inline-flex items-center gap-1.5 text-[#66645E] dark:text-[#9E9B93]">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>2025 → 2026 Growth</span>
                </span>
                <span className="font-mono font-semibold text-[#166534] dark:text-[#4ADE80] tabular-nums">
                  {formatGrowthRatio(
                    activeCompany.revenueByYearB['2025'],
                    activeCompany.revenueByYearB['2026']
                  )}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                {activeCompany.summary}
              </p>

              {activeCompany.gaapNote && (
                <div className="p-3 rounded-lg bg-[#F8F7F4] dark:bg-[#1D1C1A] border border-[#ECEAE4] dark:border-[#2A2925] text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                  <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
                    GAAP vs. Run-Rate Note:{' '}
                  </span>
                  {activeCompany.gaapNote}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 border-t border-[#F0EEE9] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#141412] flex items-center justify-between gap-3 text-xs">
            <span className="text-[11px] text-[#66645E] dark:text-[#9E9B93] truncate">
              {activeCompany.sourceLabel}
            </span>
            <button
              type="button"
              onClick={() => onInspectEntityInStack(activeCompany.entityId)}
              className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Trace in Stack</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Year Revenue Ledger Table */}
      <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E2DC] dark:border-[#262522] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              Annual Revenue &amp; ARR Ledger (2022–2026)
            </h3>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
              Select any row to spotlight its curve above, or click a company
              name to inspect its role in the Four-Layer Stack.
            </p>
          </div>
          <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
            {visibleCompanies.length} companies
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#141412] text-[11px] font-medium text-[#66645E] dark:text-[#9E9B93]">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-3">Basis</th>
                {REVENUE_YEARS.map((yr) => (
                  <th key={yr} className="py-3 px-3 text-right font-mono">
                    {yr}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">&apos;25→&apos;26</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE9] dark:divide-[#22211E] text-xs sm:text-sm">
              {visibleCompanies.map((comp) => {
                const isSelected = comp.id === activeCompany.id;
                const growth = formatGrowthRatio(
                  comp.revenueByYearB['2025'],
                  comp.revenueByYearB['2026']
                );
                const isNegative = growth.startsWith('-');
                return (
                  <tr
                    key={comp.id}
                    onClick={() => setSelectedId(comp.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#F8F7F4] dark:bg-[#1F1E1B]'
                        : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1D1C19]'
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: comp.accentHex }}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectEntityInStack(comp.entityId);
                          }}
                          className="font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          {comp.name}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-[#66645E] dark:text-[#9E9B93] whitespace-nowrap">
                      {comp.metricBasis === 'GAAP / Fiscal Rev'
                        ? 'GAAP Rev'
                        : 'ARR / Run-Rate'}
                    </td>
                    {REVENUE_YEARS.map((yr) => (
                      <td
                        key={yr}
                        className={`py-3 px-3 font-mono text-xs text-right tabular-nums whitespace-nowrap ${
                          yr === '2026'
                            ? 'font-semibold text-[#141413] dark:text-[#F4F3EF]'
                            : 'text-[#52524E] dark:text-[#B5B2A8]'
                        }`}
                      >
                        {formatRevenueB(comp.revenueByYearB[yr])}
                      </td>
                    ))}
                    <td className="py-3 px-4 font-mono text-xs text-right tabular-nums whitespace-nowrap">
                      <span
                        className={
                          isNegative
                            ? 'text-[#9F1239] dark:text-[#FDA4AF] font-medium'
                            : 'text-[#166534] dark:text-[#4ADE80] font-medium'
                        }
                      >
                        {growth}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-[#ECEAE4] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#141412] text-[11px] text-[#66645E] dark:text-[#9E9B93] leading-relaxed">
          <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
            Methodology &amp; Basis:{' '}
          </span>
          Public issuers (NVIDIA, Palantir, CoreWeave) reflect audited SEC GAAP / TTM fiscal revenue. Private and IPO-track AI companies (Anthropic, OpenAI, Databricks, Cursor, Perplexity, xAI, Mistral AI, Scale AI, Harvey, Sierra, Glean) reflect reported <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">ARR / annualized run-rates</strong> from S-1/prospectus filings, executive disclosures, and private-market trackers (Sacra, Dealroom, Specter), which differ from full-year recognized GAAP revenue.
        </div>
      </div>
    </div>
  );
}
