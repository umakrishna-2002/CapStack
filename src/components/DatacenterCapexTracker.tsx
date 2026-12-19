import { useMemo, useState } from 'react';
import { ExternalLink, Layers } from 'lucide-react';
import { formatDispatchDate, safeExternalUrl } from '../lib/capstack';
import type { XbrlCapexIssuer, XbrlCapexPayload } from './SignalsAndProjects';

interface DatacenterCapexTrackerProps {
  capexData: XbrlCapexPayload | null;
  onInspectEntityInStack: (entityId: string) => void;
}

type CapexGroupTab =
  | 'hyperscalers'
  | 'infra_all'
  | 'datacenter_power'
  | 'all_issuers';

type ChartMode = 'stacked' | 'lines';

const TICKER_COLORS: Record<string, string> = {
  AMZN: '#B45309',
  GOOGL: '#1D4ED8',
  MSFT: '#0F766E',
  META: '#7C3AED',
  ORCL: '#C2410C',
  EQIX: '#0284C7',
  DLR: '#4F46E5',
  VRT: '#9F1239',
  CEG: '#166534',
  MU: '#6D28D9',
  INTC: '#334155',
  NVDA: '#15803D',
  AMD: '#DC2626',
  AVGO: '#9333EA',
  CRM: '#0369A1',
  PLTR: '#52524E',
};

function colorForTicker(ticker: string): string {
  return TICKER_COLORS[ticker] ?? '#52524E';
}

function formatCapexB(val: number | undefined): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return '—';
  if (val >= 100) return `$${val.toFixed(0)}B`;
  if (val >= 10) return `$${val.toFixed(1)}B`;
  return `$${val.toFixed(2)}B`;
}

function formatMultiple(startVal?: number, endVal?: number): string {
  if (
    typeof startVal !== 'number' ||
    typeof endVal !== 'number' ||
    startVal <= 0
  ) {
    return '—';
  }
  const ratio = endVal / startVal;
  if (ratio >= 2) return `${ratio.toFixed(1)}x`;
  const pct = Math.round((ratio - 1) * 100);
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

export function DatacenterCapexTracker({
  capexData,
  onInspectEntityInStack,
}: DatacenterCapexTrackerProps) {
  const [groupTab, setGroupTab] = useState<CapexGroupTab>('hyperscalers');
  const [chartMode, setChartMode] = useState<ChartMode>('stacked');
  const [focusedTicker, setFocusedTicker] = useState<string | null>(null);

  const years = useMemo(() => {
    if (capexData?.historicalYears && capexData.historicalYears.length > 0) {
      return capexData.historicalYears;
    }
    return ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];
  }, [capexData]);

  const latestYear = years[years.length - 1] ?? '2026';
  const firstYear = years[0] ?? '2020';

  const visibleIssuers: XbrlCapexIssuer[] = useMemo(() => {
    const list = capexData?.issuers ?? [];
    return list
      .filter((row) => {
        if (groupTab === 'hyperscalers') return row.group === 'hyperscaler';
        if (groupTab === 'infra_all') {
          return (
            row.group === 'hyperscaler' ||
            row.group === 'datacenter' ||
            row.group === 'power'
          );
        }
        if (groupTab === 'datacenter_power') {
          return row.group === 'datacenter' || row.group === 'power';
        }
        return true;
      })
      .sort((a, b) => b.annualizedCapexB - a.annualizedCapexB);
  }, [capexData, groupTab]);

  // Per-year totals for the currently selected cohort
  const cohortTotalsByYear = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const yr of years) {
      let sum = 0;
      for (const row of visibleIssuers) {
        const val = row.capexByYear?.[yr];
        if (typeof val === 'number') sum += val;
      }
      totals[yr] = Number(sum.toFixed(2));
    }
    return totals;
  }, [visibleIssuers, years]);

  // Global KPI stats across infrastructure & hyperscalers
  const kpiStats = useMemo(() => {
    const annual = capexData?.annualTotalsByYear ?? {};
    const latestTotals = annual[latestYear];
    const firstTotals = annual[firstYear];

    let cumulativeInfraB = 0;
    for (const yr of years) {
      cumulativeInfraB += annual[yr]?.infraTotalB ?? 0;
    }

    return {
      latestInfraB: latestTotals?.infraTotalB ?? 0,
      firstInfraB: firstTotals?.infraTotalB ?? 0,
      latestHyperscalerB:
        latestTotals?.hyperscalerB ??
        capexData?.hyperscalerAnnualizedCapexB ??
        0,
      latestDcPowerB: latestTotals?.datacenterPowerB ?? 0,
      firstDcPowerB: firstTotals?.datacenterPowerB ?? 0,
      cumulativeInfraT: cumulativeInfraB / 1000,
    };
  }, [capexData, years, firstYear, latestYear]);

  // Chart geometry (SVG)
  const chartGeom = useMemo(() => {
    const width = 820;
    const height = 300;
    const padLeft = 60;
    const padRight = 24;
    const padTop = 28;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    let rawMax = 1;
    if (chartMode === 'stacked') {
      for (const yr of years) {
        if ((cohortTotalsByYear[yr] ?? 0) > rawMax) {
          rawMax = cohortTotalsByYear[yr];
        }
      }
    } else {
      for (const row of visibleIssuers) {
        for (const yr of years) {
          const val = row.capexByYear?.[yr] ?? 0;
          if (val > rawMax) rawMax = val;
        }
      }
    }

    // Nice ceiling
    const step =
      rawMax > 600
        ? 200
        : rawMax > 250
        ? 100
        : rawMax > 100
        ? 50
        : rawMax > 40
        ? 20
        : rawMax > 10
        ? 5
        : 2;
    const ceiling = Math.ceil((rawMax * 1.08) / step) * step;

    const yForVal = (val: number) =>
      padTop + plotH - (Math.max(0, val) / ceiling) * plotH;

    const yTicks: number[] = [];
    for (let v = 0; v <= ceiling; v += step) {
      yTicks.push(v);
    }

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      ceiling,
      yForVal,
      yTicks,
    };
  }, [chartMode, cohortTotalsByYear, visibleIssuers, years]);

  if (!capexData || visibleIssuers.length === 0) {
    return null;
  }

  const lineIssuers = visibleIssuers.slice(0, 7);

  return (
    <div className="space-y-6 pt-4 border-t border-[#E4E2DC] dark:border-[#262522]">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
            Automated SEC EDGAR XBRL History · 10-K Annual Filings &amp; Latest 10-Q TTM
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            Datacenter &amp; Hyperscaler Investment Tracker ({firstYear}–{latestYear})
          </h2>
          <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            Year-by-year verified Capital Expenditures pulled directly from SEC
            EDGAR XBRL cash flow filings across Big-5 hyperscalers, datacenter
            REITs, thermal/cooling suppliers, and nuclear power operators.
            {capexData.generatedAt
              ? ` Auto-synced ${formatDispatchDate(capexData.generatedAt)}.`
              : ''}
          </p>
        </div>

        {/* Chart Mode Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Chart View:
          </span>
          <div
            role="group"
            aria-label="Datacenter investment chart mode"
            className="inline-flex items-center gap-0.5 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
          >
            {(
              [
                { id: 'stacked', label: 'Stacked Bars' },
                { id: 'lines', label: 'Company Lines' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMode(m.id)}
                className={`px-3 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === m.id
                    ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] font-medium shadow-xs'
                    : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column Multi-Year Investment KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Hyperscaler + DC CapEx ({latestYear}*)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
            ${kpiStats.latestInfraB.toFixed(1)}B
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            {formatMultiple(kpiStats.firstInfraB, kpiStats.latestInfraB)} vs.{' '}
            {firstYear} (${kpiStats.firstInfraB.toFixed(1)}B)
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Big-5 Hyperscalers ({latestYear}*)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            ${kpiStats.latestHyperscalerB.toFixed(1)}B
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            AMZN · GOOGL · MSFT · META · ORCL
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Datacenter REITs &amp; Power ({latestYear}*)
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            ${kpiStats.latestDcPowerB.toFixed(1)}B
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            EQIX · DLR · VRT · CEG (
            {formatMultiple(kpiStats.firstDcPowerB, kpiStats.latestDcPowerB)} vs.{' '}
            {firstYear})
          </p>
        </div>

        <div>
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            Cumulative Infra CapEx ({firstYear}–{latestYear})
          </p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            ${kpiStats.cumulativeInfraT.toFixed(2)}T
          </p>
          <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
            Verified 7-year SEC cash CapEx spend
          </p>
        </div>
      </div>

      {/* Cohort Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg max-w-full overflow-x-auto">
          {(
            [
              { id: 'hyperscalers', label: 'Big-5 Hyperscalers (5)' },
              { id: 'infra_all', label: 'Hyperscalers + DC & Power (9)' },
              { id: 'datacenter_power', label: 'Datacenter REITs & Power (4)' },
              { id: 'all_issuers', label: 'All 16 SEC Issuers' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setGroupTab(tab.id);
                setFocusedTicker(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                groupTab === tab.id
                  ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                  : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {focusedTicker && (
          <button
            type="button"
            onClick={() => setFocusedTicker(null)}
            className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Clear highlight ({focusedTicker})
          </button>
        )}
      </div>

      {/* Multi-Year Visualization Card */}
      <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              Annual Capital Expenditure Buildout ({firstYear}–{latestYear}*)
            </h3>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
              Click any company in the legend or table below to highlight its
              multi-year spend. *{latestYear} reflects latest SEC 10-K or
              trailing-twelve-month (TTM) 10-Q cash flow run-rate.
            </p>
          </div>
          <span className="font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] tabular-nums">
            {latestYear}* Cohort Total: {formatCapexB(cohortTotalsByYear[latestYear])}
          </span>
        </div>

        {/* Interactive Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          {(chartMode === 'stacked' ? visibleIssuers : lineIssuers).map(
            (row) => {
              const isFocused = focusedTicker === row.ticker;
              const dimmed = focusedTicker !== null && !isFocused;
              return (
                <button
                  key={row.ticker}
                  type="button"
                  onClick={() =>
                    setFocusedTicker((prev) =>
                      prev === row.ticker ? null : row.ticker
                    )
                  }
                  className={`inline-flex items-center gap-1.5 py-0.5 transition-opacity cursor-pointer ${
                    dimmed
                      ? 'opacity-45 hover:opacity-85 text-[#66645E] dark:text-[#9E9B93]'
                      : isFocused
                      ? 'opacity-100 font-semibold text-[#141413] dark:text-[#F4F3EF]'
                      : 'opacity-90 hover:opacity-100 text-[#52524E] dark:text-[#B5B2A8]'
                  }`}
                >
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: colorForTicker(row.ticker) }}
                  />
                  <span>{row.name}</span>
                  <span className="font-mono text-[11px] text-[#787670] dark:text-[#9E9B93] tabular-nums">
                    {formatCapexB(row.capexByYear?.[latestYear])}
                  </span>
                </button>
              );
            }
          )}
        </div>

        {/* SVG Chart */}
        <div className="mt-5 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
            role="img"
            aria-label={`Annual datacenter and hyperscaler capital expenditure from ${firstYear} to ${latestYear}`}
            className="w-full min-w-[540px] h-auto select-none"
          >
            {/* Horizontal Grid Lines & Y-Axis */}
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
                    {tick === 0 ? '$0' : `$${tick}B`}
                  </text>
                </g>
              );
            })}

            {chartMode === 'stacked' ? (
              /* Stacked Vertical Bars */
              years.map((yr, yrIdx) => {
                const slotW = chartGeom.plotW / years.length;
                const barW = Math.min(62, slotW * 0.56);
                const x = chartGeom.padLeft + yrIdx * slotW + (slotW - barW) / 2;
                const baseY = chartGeom.yForVal(0);
                const total = cohortTotalsByYear[yr] ?? 0;

                // Stack largest at bottom -> smallest at top
                let runningB = 0;
                const segments = visibleIssuers.map((row) => {
                  const val = row.capexByYear?.[yr] ?? 0;
                  const yBottom = chartGeom.yForVal(runningB);
                  runningB += val;
                  const yTop = chartGeom.yForVal(runningB);
                  return {
                    row,
                    val,
                    y: yTop,
                    h: Math.max(0, yBottom - yTop),
                  };
                });

                const topY = chartGeom.yForVal(total);

                return (
                  <g key={yr}>
                    {segments.map(({ row, val, y, h }) => {
                      if (val <= 0 || h <= 0) return null;
                      const dimmed =
                        focusedTicker !== null && focusedTicker !== row.ticker;
                      return (
                        <rect
                          key={row.ticker}
                          x={x}
                          y={y}
                          width={barW}
                          height={h}
                          fill={colorForTicker(row.ticker)}
                          fillOpacity={dimmed ? 0.22 : 0.92}
                          className="cursor-pointer transition-opacity stroke-[#FFFFFF] dark:stroke-[#171715]"
                          strokeWidth={0.75}
                          onClick={() =>
                            setFocusedTicker((prev) =>
                              prev === row.ticker ? null : row.ticker
                            )
                          }
                        >
                          <title>
                            {row.name} ({yr}): {formatCapexB(val)}
                          </title>
                        </rect>
                      );
                    })}

                    {/* Total Value Label Above Bar */}
                    <text
                      x={x + barW / 2}
                      y={Math.max(14, topY - 8)}
                      textAnchor="middle"
                      className="fill-[#141413] dark:fill-[#F4F3EF] font-mono text-[11px] font-semibold"
                    >
                      {formatCapexB(total)}
                    </text>

                    {/* X-Axis Year Label */}
                    <text
                      x={x + barW / 2}
                      y={baseY + 20}
                      textAnchor="middle"
                      className="fill-[#52524E] dark:fill-[#B5B2A8] font-mono text-[12px] font-medium"
                    >
                      {yr === latestYear ? `${yr}*` : yr}
                    </text>
                  </g>
                );
              })
            ) : (
              /* Multi-Line Company Comparison */
              <>
                {years.map((yr, idx) => {
                  const x =
                    chartGeom.padLeft +
                    (idx / Math.max(1, years.length - 1)) * chartGeom.plotW;
                  return (
                    <text
                      key={yr}
                      x={x}
                      y={chartGeom.height - 8}
                      textAnchor="middle"
                      className="fill-[#52524E] dark:fill-[#B5B2A8] font-mono text-[12px] font-medium"
                    >
                      {yr === latestYear ? `${yr}*` : yr}
                    </text>
                  );
                })}

                {lineIssuers.map((row) => {
                  const isFocused = focusedTicker === row.ticker;
                  const dimmed = focusedTicker !== null && !isFocused;
                  const pts = years
                    .map((yr, idx) => {
                      const val = row.capexByYear?.[yr];
                      if (typeof val !== 'number') return null;
                      return {
                        yr,
                        val,
                        x:
                          chartGeom.padLeft +
                          (idx / Math.max(1, years.length - 1)) *
                            chartGeom.plotW,
                        y: chartGeom.yForVal(val),
                      };
                    })
                    .filter(Boolean) as {
                    yr: string;
                    val: number;
                    x: number;
                    y: number;
                  }[];

                  if (pts.length === 0) return null;
                  const d = pts
                    .map(
                      (p, i) =>
                        `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
                    )
                    .join(' ');
                  const color = colorForTicker(row.ticker);

                  return (
                    <g
                      key={row.ticker}
                      onClick={() =>
                        setFocusedTicker((prev) =>
                          prev === row.ticker ? null : row.ticker
                        )
                      }
                      className="cursor-pointer"
                    >
                      <path
                        d={d}
                        fill="none"
                        stroke={color}
                        strokeWidth={isFocused ? 3 : 2}
                        strokeOpacity={dimmed ? 0.25 : 0.92}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {pts.map((p) => (
                        <g key={p.yr}>
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isFocused ? 4.5 : 3}
                            fill={color}
                            fillOpacity={dimmed ? 0.25 : 1}
                            className="stroke-[#FFFFFF] dark:stroke-[#171715]"
                            strokeWidth={1.25}
                          />
                          {isFocused && (
                            <text
                              x={p.x}
                              y={p.y - 10}
                              textAnchor="middle"
                              className="fill-[#141413] dark:fill-[#F4F3EF] font-mono text-[10px] font-semibold"
                            >
                              {formatCapexB(p.val)}
                            </text>
                          )}
                        </g>
                      ))}
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Multi-Year SEC CapEx Matrix Table */}
      <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E2DC] dark:border-[#262522] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              Year-by-Year SEC Cash CapEx Matrix ({firstYear}–{latestYear}*)
            </h3>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
              Official SEC 10-K fiscal-year CapEx (`{firstYear}`–`2025`) paired
              with latest SEC `{latestYear}` FY / TTM run-rate. Click any row to
              highlight above.
            </p>
          </div>
          <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
            {visibleIssuers.length} issuers · $ Billions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#141412] text-[11px] font-medium text-[#66645E] dark:text-[#9E9B93]">
                <th className="py-3 px-4">Company</th>
                {years.map((yr) => (
                  <th key={yr} className="py-3 px-2.5 text-right font-mono">
                    {yr === latestYear ? `${yr}*` : yr}
                  </th>
                ))}
                <th className="py-3 px-3 text-right">
                  &apos;{firstYear.slice(2)}→&apos;{latestYear.slice(2)}
                </th>
                <th className="py-3 px-4 text-right">Filing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE9] dark:divide-[#22211E] text-xs sm:text-sm">
              {visibleIssuers.map((row) => {
                const isFocused = focusedTicker === row.ticker;
                const growth = formatMultiple(
                  row.capexByYear?.[firstYear],
                  row.capexByYear?.[latestYear]
                );
                return (
                  <tr
                    key={row.ticker}
                    onClick={() =>
                      setFocusedTicker((prev) =>
                        prev === row.ticker ? null : row.ticker
                      )
                    }
                    className={`cursor-pointer transition-colors ${
                      isFocused
                        ? 'bg-[#F8F7F4] dark:bg-[#1F1E1B]'
                        : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1D1C19]'
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: colorForTicker(row.ticker) }}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectEntityInStack(row.entityId);
                          }}
                          className="font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          {row.name}
                        </button>
                        <span className="font-mono text-[10px] text-[#787670] dark:text-[#9E9B93]">
                          {row.ticker}
                        </span>
                      </div>
                    </td>

                    {years.map((yr) => (
                      <td
                        key={yr}
                        className={`py-3 px-2.5 font-mono text-xs text-right tabular-nums whitespace-nowrap ${
                          yr === latestYear
                            ? 'font-semibold text-[#141413] dark:text-[#F4F3EF]'
                            : 'text-[#52524E] dark:text-[#B5B2A8]'
                        }`}
                      >
                        {formatCapexB(row.capexByYear?.[yr])}
                      </td>
                    ))}

                    <td className="py-3 px-3 font-mono text-xs text-right tabular-nums whitespace-nowrap">
                      <span
                        className={
                          growth.startsWith('-')
                            ? 'text-[#9F1239] dark:text-[#FDA4AF] font-medium'
                            : 'text-[#166534] dark:text-[#4ADE80] font-medium'
                        }
                      >
                        {growth}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectEntityInStack(row.entityId);
                          }}
                          title={`Trace ${row.name} in the 4-layer stack`}
                          className="inline-flex items-center gap-1 text-[11px] text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] cursor-pointer"
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <a
                          href={safeExternalUrl(row.secUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                        >
                          <span>EDGAR</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Cohort Total Footer Row */}
              <tr className="bg-[#F8F7F4] dark:bg-[#141412] font-semibold">
                <td className="py-3 px-4 text-xs text-[#141413] dark:text-[#F4F3EF] whitespace-nowrap">
                  Cohort Total ({visibleIssuers.length})
                </td>
                {years.map((yr) => (
                  <td
                    key={yr}
                    className="py-3 px-2.5 font-mono text-xs text-right text-[#141413] dark:text-[#F4F3EF] tabular-nums whitespace-nowrap"
                  >
                    {formatCapexB(cohortTotalsByYear[yr])}
                  </td>
                ))}
                <td className="py-3 px-3 font-mono text-xs text-right text-[#166534] dark:text-[#4ADE80] tabular-nums whitespace-nowrap">
                  {formatMultiple(
                    cohortTotalsByYear[firstYear],
                    cohortTotalsByYear[latestYear]
                  )}
                </td>
                <td className="py-3 px-4 text-right font-mono text-[10px] text-[#787670] dark:text-[#9E9B93]">
                  SEC XBRL
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-[#ECEAE4] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#141412] text-[11px] text-[#66645E] dark:text-[#9E9B93] leading-relaxed">
          <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
            Methodology &amp; Scope:{' '}
          </span>
          Figures reflect verified <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">total corporate cash CapEx</strong> (PP&amp;E / productive assets from official SEC 10-K and 10-Q cash flow statements). For diversified conglomerates such as Amazon, totals include logistics/fulfillment alongside AWS datacenters, though AI infrastructure drives the majority of 2024–2026 growth. *{latestYear} reflects latest SEC 10-K or trailing-twelve-month (TTM) 10-Q cash flows.
        </div>
      </div>
    </div>
  );
}
