import { useMemo, useState } from 'react';
import { ExternalLink, Layers, Zap } from 'lucide-react';
import { HorizonYear, LAYERS, LayerId } from '../data/aiEconomyData';
import {
  AI_MEGAPROJECTS,
  AiMegaproject,
  MegaprojectCategory,
} from '../data/megaprojectsData';
import {
  ATLAS_LAYER_TO_CAPSTACK,
  CapStackArticle,
  CapStackTab,
  formatDispatchDate,
  parseTimestamp,
  safeExternalUrl,
} from '../lib/capstack';
import { AiRevenueTracker } from './AiRevenueTracker';
import { DatacenterCapexTracker } from './DatacenterCapexTracker';

export interface XbrlCapexIssuer {
  ticker: string;
  name: string;
  entityId: string;
  cik: string;
  layer: LayerId;
  group: 'hyperscaler' | 'datacenter' | 'power' | 'silicon' | 'enterprise';
  xbrlTag: string;
  periodLabel: string;
  periodEnd: string;
  form: string;
  filedAt: string | null;
  latestPeriodCapexB: number;
  latestFyCapexB: number | null;
  annualizedCapexB: number;
  annualizedMethod: 'ttm' | 'fy' | 'annualized';
  yoyGrowthPct: number | null;
  latestFyRevenueB: number | null;
  capexByYear?: Record<string, number>;
  secUrl: string;
}

export interface XbrlAnnualTotals {
  hyperscalerB: number;
  datacenterPowerB: number;
  infraTotalB: number;
  totalTrackedB: number;
}

export interface XbrlCapexPayload {
  generatedAt: string;
  source: string;
  hyperscalerAnnualizedCapexB: number;
  byLayerAnnualizedCapexB: Record<LayerId, number>;
  historicalYears?: string[];
  annualTotalsByYear?: Record<string, XbrlAnnualTotals>;
  issuers: XbrlCapexIssuer[];
}

interface SignalsAndProjectsProps {
  year: HorizonYear;
  articles: CapStackArticle[];
  capexData: XbrlCapexPayload | null;
  onOpenArticle: (article: CapStackArticle) => void;
  onInspectEntityInStack: (entityId: string) => void;
  onInspectInvestorInStack: (investorId: string) => void;
  onInspectLayerInStack: (layerId: LayerId) => void;
  onJumpToWire: (tab: CapStackTab) => void;
}

type AttentionWindow = '7' | '30' | '90';
type IssuerGroupFilter = 'all' | 'hyperscaler' | 'datacenter_power' | 'silicon' | 'enterprise';
type ProjectFilter = 'all' | MegaprojectCategory;

function matchProjectArticles(
  project: AiMegaproject,
  articles: CapStackArticle[]
): CapStackArticle[] {
  const kws = project.wireKeywords.map((k) => k.toLowerCase());
  const matched: { article: CapStackArticle; score: number }[] = [];

  for (const a of articles) {
    const hay = `${a.title} ${a.summary || ''} ${a.firm}`.toLowerCase();
    let score = 0;
    for (const kw of kws) {
      if (hay.includes(kw)) score += kw.length >= 6 ? 2 : 1;
    }
    if (score >= 2) {
      // Boost DCD & Utility Dive trade infrastructure dispatches
      if (a.firm === 'Data Center Dynamics' || a.firm === 'Utility Dive') {
        score += 2;
      }
      matched.push({ article: a, score });
    }
  }

  matched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (parseTimestamp(b.article.publishedAt) || 0) - (parseTimestamp(a.article.publishedAt) || 0);
  });

  return matched.slice(0, 2).map((m) => m.article);
}

export function SignalsAndProjects({
  year,
  articles,
  capexData,
  onOpenArticle,
  onInspectEntityInStack,
  onInspectInvestorInStack,
  onInspectLayerInStack,
  onJumpToWire,
}: SignalsAndProjectsProps) {
  const [windowDays, setWindowDays] = useState<AttentionWindow>('30');
  const [issuerFilter, setIssuerFilter] = useState<IssuerGroupFilter>('all');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all');

  // Compute live Attention Share vs Estimated Spend Share across the 4 AI layers
  const attentionVsSpend = useMemo(() => {
    const now = Date.now();
    const maxAgeMs = Number(windowDays) * 86400000;
    const windowArticles = articles.filter((a) => {
      const ts = parseTimestamp(a.publishedAt);
      if (ts === null) return windowDays === '90';
      return now - ts <= maxAgeMs;
    });

    const totalSpendB = LAYERS.reduce(
      (sum, l) => sum + l.yearly[year].annualSpendB,
      0
    );

    const rawCounts = LAYERS.map((layer) => {
      const tag = ATLAS_LAYER_TO_CAPSTACK[layer.id];
      const matched = windowArticles.filter((a) => a.layers.includes(tag));
      const filings = matched.filter((a) => a.contentType === 'filing').length;
      return {
        layer,
        count: matched.length,
        filings,
        spendB: layer.yearly[year].annualSpendB,
        spendSharePct: Math.round((layer.yearly[year].annualSpendB / totalSpendB) * 100),
      };
    });

    const totalMentions = rawCounts.reduce((sum, r) => sum + r.count, 0);

    const rows = rawCounts
      .map((r) => {
        const attentionSharePct =
          totalMentions > 0 ? Math.round((r.count / totalMentions) * 100) : 0;
        const gapPts = attentionSharePct - r.spendSharePct;
        return {
          ...r,
          attentionSharePct,
          gapPts,
        };
      })
      .sort((a, b) => b.layer.order - a.layer.order);

    const mostCovered = [...rows].sort(
      (a, b) => b.attentionSharePct - a.attentionSharePct
    )[0];
    const widestGap = [...rows].sort(
      (a, b) => Math.abs(b.gapPts) - Math.abs(a.gapPts)
    )[0];

    return {
      windowArticleCount: windowArticles.length,
      totalMentions,
      rows,
      mostCovered,
      widestGap,
    };
  }, [articles, windowDays, year]);

  // Filter SEC EDGAR XBRL issuers
  const filteredIssuers = useMemo(() => {
    const list = capexData?.issuers ?? [];
    return list.filter((row) => {
      if (issuerFilter === 'all') return true;
      if (issuerFilter === 'hyperscaler') return row.group === 'hyperscaler';
      if (issuerFilter === 'datacenter_power') {
        return row.group === 'datacenter' || row.group === 'power';
      }
      return row.group === issuerFilter;
    });
  }, [capexData, issuerFilter]);

  // Live Data Center Dynamics + Utility Dive wire items
  const infraTradeWire = useMemo(() => {
    return articles
      .filter(
        (a) => a.firm === 'Data Center Dynamics' || a.firm === 'Utility Dive'
      )
      .slice(0, 6);
  }, [articles]);

  // Filtered megaprojects with dynamically matched live wire articles
  const projectsWithSignals = useMemo(() => {
    return AI_MEGAPROJECTS.filter(
      (p) => projectFilter === 'all' || p.category === projectFilter
    ).map((project) => ({
      project,
      signals: matchProjectArticles(project, articles),
    }));
  }, [articles, projectFilter]);

  const totalTrackedCapexB = useMemo(() => {
    if (!capexData?.issuers) return 0;
    return Number(
      capexData.issuers
        .reduce((sum, i) => sum + (i.annualizedCapexB || 0), 0)
        .toFixed(1)
    );
  }, [capexData]);

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* =====================================================================
          PART 1: AI COMPANIES REVENUE OVER THE YEARS (2022–2026)
         ===================================================================== */}
      <AiRevenueTracker onInspectEntityInStack={onInspectEntityInStack} />

      {/* =====================================================================
          PART 2: DATACENTER & HYPERSCALER INVESTMENT TRACKER (2020–2026 SEC XBRL)
         ===================================================================== */}
      <DatacenterCapexTracker
        capexData={capexData}
        onInspectEntityInStack={onInspectEntityInStack}
      />

      {/* =====================================================================
          PART 3: LIVE ATTENTION VS. SPEND + SEC EDGAR XBRL CAPEX LEDGER
         ===================================================================== */}
      <div className="space-y-6 pt-4 border-t border-[#E4E2DC] dark:border-[#262522]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
              Live CapStack Wire Analytics × Official SEC EDGAR XBRL Financials
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              Attention vs. Spend &amp; Real SEC CapEx
            </h2>
            <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              Compares where institutional research, trade wire, and SEC Form 8-K
              attention is concentrating right now against estimated dollar spend
              and verified 10-K / 10-Q Capital Expenditures pulled directly from
              SEC EDGAR XBRL.
            </p>
          </div>

          {/* Rolling Attention Window Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Wire Window:
            </span>
            <div
              role="group"
              aria-label="Attention comparison window"
              className="inline-flex items-center gap-0.5 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
            >
              {(['7', '30', '90'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setWindowDays(d)}
                  className={`px-3 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                    windowDays === d
                      ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] font-medium shadow-xs'
                      : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Column Tabular Signal KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 sm:p-6">
          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Big-5 Hyperscaler CapEx (SEC TTM)
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {capexData
                ? `$${capexData.hyperscalerAnnualizedCapexB.toFixed(1)}B`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              AMZN · GOOGL · MSFT · META · ORCL
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Highest Wire Share ({windowDays}D)
            </p>
            <p className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              {attentionVsSpend.mostCovered
                ? `L${attentionVsSpend.mostCovered.layer.order} ${attentionVsSpend.mostCovered.layer.shortName.split(' ')[0]}`
                : '—'}
            </p>
            <p className="mt-1 font-mono text-xs text-[#787670] dark:text-[#8F8C84] tabular-nums">
              {attentionVsSpend.mostCovered
                ? `${attentionVsSpend.mostCovered.attentionSharePct}% of layer tags (${attentionVsSpend.mostCovered.count} items)`
                : ''}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Widest Attention vs. Spend Gap
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {attentionVsSpend.widestGap
                ? `${attentionVsSpend.widestGap.gapPts > 0 ? '+' : ''}${attentionVsSpend.widestGap.gapPts} pts`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              {attentionVsSpend.widestGap
                ? `L${attentionVsSpend.widestGap.layer.order} ${attentionVsSpend.widestGap.layer.shortName}`
                : ''}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Total Tracked SEC XBRL CapEx
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {totalTrackedCapexB > 0 ? `$${totalTrackedCapexB}B` : '—'}
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              Across {capexData?.issuers.length ?? 0} public 10-K / 10-Q issuers
            </p>
          </div>
        </div>

        {/* Paired Horizontal Bar Chart: Live Attention Share vs Estimated Spend Share */}
        <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                Layer Attention Share ({windowDays}D Wire) vs. Estimated Spend Share ({year})
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                Computed live from {attentionVsSpend.windowArticleCount} wire
                dispatches &amp; 8-Ks in the past {windowDays} days. Positive gap
                indicates heavier institutional coverage than capital share.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#52524E] dark:text-[#B5B2A8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-2 rounded-[2px] bg-[#1D4ED8]" />
                <span>Wire Attention %</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-2 rounded-[2px] bg-[#141413] dark:bg-[#D6D3CB]" />
                <span>Est. Spend % ({year})</span>
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            {attentionVsSpend.rows.map((row) => (
              <div
                key={row.layer.id}
                className="pb-5 border-b border-[#F0EEE9] dark:border-[#242320] last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                  <button
                    type="button"
                    onClick={() => onInspectLayerInStack(row.layer.id)}
                    className="text-left group cursor-pointer inline-flex items-baseline gap-2"
                  >
                    <span
                      className="font-mono text-xs font-semibold"
                      style={{ color: row.layer.accentHex }}
                    >
                      0{row.layer.order}
                    </span>
                    <span className="font-serif text-base font-medium text-[#141413] dark:text-[#F4F3EF] group-hover:underline">
                      {row.layer.shortName}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                    <span className="text-[#66645E] dark:text-[#9E9B93]">
                      {row.count} items
                      {row.filings > 0 ? ` (${row.filings} 8-K)` : ''}
                    </span>
                    <span aria-hidden="true" className="text-[#D6D3CB] dark:text-[#3A3935]">
                      ·
                    </span>
                    <span
                      className={`font-medium ${
                        row.gapPts > 4
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : row.gapPts < -4
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#52524E] dark:text-[#B5B2A8]'
                      }`}
                    >
                      {row.gapPts > 0 ? `+${row.gapPts}` : row.gapPts} pts{' '}
                      {row.gapPts > 4
                        ? 'over-indexed in wire'
                        : row.gapPts < -4
                        ? 'capital-heavy vs. wire'
                        : 'aligned'}
                    </span>
                  </div>
                </div>

                {/* Bar 1: Live Wire Attention */}
                <div className="grid grid-cols-12 items-center gap-3 mb-1.5">
                  <span className="col-span-3 sm:col-span-2 text-[11px] text-[#66645E] dark:text-[#9E9B93]">
                    Wire Attention
                  </span>
                  <div className="col-span-7 sm:col-span-8 h-2.5 bg-[#F0EEE9] dark:bg-[#242320] rounded-sm overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-300"
                      style={{
                        width: `${Math.max(2, row.attentionSharePct)}%`,
                        backgroundColor: row.layer.accentHex,
                      }}
                    />
                  </div>
                  <span className="col-span-2 font-mono text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] text-right tabular-nums">
                    {row.attentionSharePct}%
                  </span>
                </div>

                {/* Bar 2: Estimated Spend Share */}
                <div className="grid grid-cols-12 items-center gap-3">
                  <span className="col-span-3 sm:col-span-2 text-[11px] text-[#66645E] dark:text-[#9E9B93]">
                    Spend ({year})
                  </span>
                  <div className="col-span-7 sm:col-span-8 h-2.5 bg-[#F0EEE9] dark:bg-[#242320] rounded-sm overflow-hidden">
                    <div
                      className="h-full rounded-sm bg-[#141413] dark:bg-[#D6D3CB] opacity-75 transition-all duration-300"
                      style={{
                        width: `${Math.max(2, row.spendSharePct)}%`,
                      }}
                    />
                  </div>
                  <span className="col-span-2 font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] text-right tabular-nums">
                    {row.spendSharePct}% · ${row.spendB}B
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live SEC EDGAR XBRL CapEx & Revenue Table */}
        <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E2DC] dark:border-[#262522] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                Verified SEC EDGAR XBRL CapEx Ledger
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                Automated pull of total corporate cash CapEx and revenue from
                official SEC 10-K / 10-Q XBRL filings (`data.sec.gov`).
                {capexData?.generatedAt
                  ? ` Synced ${formatDispatchDate(capexData.generatedAt)}.`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Issuers' },
                  { id: 'hyperscaler', label: 'Big-5 Hyperscalers' },
                  { id: 'datacenter_power', label: 'Datacenter & Power' },
                  { id: 'silicon', label: 'Chips & Silicon' },
                  { id: 'enterprise', label: 'Apps' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setIssuerFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    issuerFilter === tab.id
                      ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                      : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#141412] text-[11px] font-medium text-[#66645E] dark:text-[#9E9B93]">
                  <th className="py-3 px-4">Issuer</th>
                  <th className="py-3 px-4">Layer</th>
                  <th className="py-3 px-4">Latest SEC Period</th>
                  <th className="py-3 px-4 text-right">Period CapEx</th>
                  <th className="py-3 px-4 text-right">TTM / Run-Rate</th>
                  <th className="py-3 px-4 text-right">YoY</th>
                  <th className="py-3 px-4 text-right">Latest FY Rev</th>
                  <th className="py-3 px-4 text-right">Filing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE9] dark:divide-[#22211E] text-xs sm:text-sm">
                {filteredIssuers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 px-4 text-center text-xs text-[#787670] dark:text-[#9E9B93]"
                    >
                      SEC XBRL CapEx ledger unavailable.
                    </td>
                  </tr>
                ) : (
                  filteredIssuers.map((row) => {
                    const layerMeta = LAYERS.find((l) => l.id === row.layer);
                    return (
                      <tr
                        key={row.ticker}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D1C19] transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onInspectEntityInStack(row.entityId)}
                            className="font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                          >
                            {row.name}
                          </button>{' '}
                          <span className="font-mono text-[11px] text-[#787670] dark:text-[#9E9B93]">
                            {row.ticker}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className="font-mono text-xs font-medium"
                            style={{ color: layerMeta?.accentHex }}
                          >
                            L{layerMeta?.order}{' '}
                            {row.layer === 'infrastructure'
                              ? 'Infra'
                              : row.layer === 'chip'
                              ? 'Chips'
                              : 'Apps'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#52524E] dark:text-[#B5B2A8] whitespace-nowrap">
                          {row.periodLabel}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] text-right tabular-nums whitespace-nowrap">
                          ${row.latestPeriodCapexB.toFixed(2)}B
                        </td>
                        <td className="py-3 px-4 font-mono text-xs sm:text-sm font-semibold text-[#141413] dark:text-[#F4F3EF] text-right tabular-nums whitespace-nowrap">
                          ${row.annualizedCapexB.toFixed(2)}B{' '}
                          <span className="text-[10px] font-normal text-[#787670] dark:text-[#9E9B93] uppercase">
                            {row.annualizedMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-right tabular-nums whitespace-nowrap">
                          {typeof row.yoyGrowthPct === 'number' ? (
                            <span
                              className={
                                row.yoyGrowthPct >= 0
                                  ? 'text-[#166534] dark:text-[#4ADE80] font-medium'
                                  : 'text-[#9F1239] dark:text-[#FDA4AF] font-medium'
                              }
                            >
                              {row.yoyGrowthPct > 0 ? '+' : ''}
                              {row.yoyGrowthPct}%
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] text-right tabular-nums whitespace-nowrap">
                          {row.latestFyRevenueB
                            ? `$${row.latestFyRevenueB.toFixed(1)}B`
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <a
                            href={safeExternalUrl(row.secUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                          >
                            <span>EDGAR</span>
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* =====================================================================
          PART 2: AI MEGAPROJECTS & POWER BUILDOUT TRACKER + DCD/UTILITY DIVE
         ===================================================================== */}
      <div className="space-y-6 pt-4 border-t border-[#E4E2DC] dark:border-[#262522]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
              Physical Buildout Ledger · Live Data Center Dynamics &amp; Utility Dive Feeds
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              AI Megaprojects &amp; Power Buildout Tracker
            </h2>
            <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              Tracks landmark multi-gigawatt clusters, nuclear restarts, and
              onshore silicon fabs—automatically paired with incoming dispatches
              from Data Center Dynamics, Utility Dive, and SEC filings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg shrink-0">
            {(
              [
                { id: 'all', label: `All Projects (${AI_MEGAPROJECTS.length})` },
                { id: 'cluster', label: 'Hyperscale Clusters' },
                { id: 'power', label: 'Power & Nuclear' },
                { id: 'fab', label: 'Silicon Fabs' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setProjectFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  projectFilter === f.id
                    ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                    : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Data Center Dynamics & Utility Dive Trade Wire Strip */}
        {infraTradeWire.length > 0 && (
          <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#ECEAE4] dark:border-[#262522]">
              <div className="flex items-center gap-2">
                <Zap
                  className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  Live Infrastructure &amp; Grid Wire (Data Center Dynamics · Utility Dive)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onJumpToWire('infra')}
                className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Open full L2 Infra wire →
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {infraTradeWire.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenArticle(item)}
                  className="text-left group p-3 rounded-lg bg-[#F8F7F4] dark:bg-[#1D1C1A] border border-[#ECEAE4] dark:border-[#2A2925] hover:border-[#8F8C84] dark:hover:border-[#66645E] transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#66645E] dark:text-[#9E9B93]">
                      <span className="font-mono font-medium text-[#B45309] dark:text-[#FBBF24] truncate">
                        {item.firm}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatDispatchDate(item.publishedAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-[13px] font-medium text-[#141413] dark:text-[#F4F3EF] group-hover:underline line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Megaprojects 2-Column Ledger Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {projectsWithSignals.map(({ project, signals }) => {
            const accent =
              project.category === 'fab'
                ? '#9F1239'
                : project.category === 'power'
                ? '#166534'
                : '#B45309';

            return (
              <article
                key={project.id}
                className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    className="h-[2.5px] w-full"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />

                  <div className="p-5 sm:p-6">
                    {/* Header Metadata */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#66645E] dark:text-[#9E9B93]">
                      <span className="font-mono">
                        {project.location} · {project.gridOrRegulator}
                      </span>
                      <span
                        className="font-mono font-semibold tabular-nums"
                        style={{ color: accent }}
                      >
                        {project.stage} · {project.progressPct}%
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                      {project.name}
                    </h3>

                    {/* Buildout Progress Bar */}
                    <div className="mt-3 h-1.5 w-full bg-[#ECEAE4] dark:bg-[#262522] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${project.progressPct}%`,
                          backgroundColor: accent,
                        }}
                      />
                    </div>

                    <p className="mt-3 text-xs sm:text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                      {project.summary}
                    </p>

                    {/* 3-Column Spec Grid */}
                    <dl className="mt-4 py-3.5 border-y border-[#ECEAE4] dark:border-[#262522] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <dt className="text-[#787670] dark:text-[#9E9B93]">
                          Power Scale
                        </dt>
                        <dd className="mt-0.5 font-mono font-medium text-[#141413] dark:text-[#F4F3EF]">
                          {project.powerScale}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#787670] dark:text-[#9E9B93]">
                          Compute / Output
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#141413] dark:text-[#F4F3EF]">
                          {project.computeOrOutput}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#787670] dark:text-[#9E9B93]">
                          Est. CapEx
                        </dt>
                        <dd className="mt-0.5 font-mono font-medium text-[#141413] dark:text-[#F4F3EF]">
                          {project.estimatedCapex}
                        </dd>
                      </div>
                    </dl>

                    {/* Operators, Capital Syndicate & Bottleneck */}
                    <div className="mt-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                          Operators:
                        </span>
                        {project.leadOperatorLabels.map((label, idx) => {
                          const targetId = project.leadOperatorIds[idx];
                          return (
                            <span key={label}>
                              {idx > 0 && ', '}
                              {targetId ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onInspectEntityInStack(targetId)
                                  }
                                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                                >
                                  {label}
                                </button>
                              ) : (
                                <span className="text-[#52524E] dark:text-[#B5B2A8]">
                                  {label}
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                          Funding Syndicate:
                        </span>
                        {project.backerLabels.map((label, idx) => {
                          const invId = project.backerIds[idx];
                          return (
                            <span key={label}>
                              {idx > 0 && ', '}
                              {invId ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onInspectInvestorInStack(invId)
                                  }
                                  className="text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
                                >
                                  {label}
                                </button>
                              ) : (
                                <span className="text-[#52524E] dark:text-[#B5B2A8]">
                                  {label}
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>

                      <div>
                        <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                          Primary Bottleneck:{' '}
                        </span>
                        <span className="text-[#52524E] dark:text-[#B5B2A8]">
                          {project.bottleneck}
                        </span>
                      </div>
                    </div>

                    {/* Matched Live Wire Dispatches */}
                    {signals.length > 0 && (
                      <div className="mt-4 pt-3.5 border-t border-[#F0EEE9] dark:border-[#242320]">
                        <p className="text-[11px] font-mono font-medium text-[#787670] dark:text-[#9E9B93] mb-2">
                          Matched Live Wire Signals
                        </p>
                        <div className="space-y-2">
                          {signals.map((sig) => (
                            <button
                              key={sig.id}
                              type="button"
                              onClick={() => onOpenArticle(sig)}
                              className="w-full text-left group flex items-baseline justify-between gap-3 text-xs cursor-pointer"
                            >
                              <span className="text-[#141413] dark:text-[#F4F3EF] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] group-hover:underline truncate">
                                <span className="text-[#66645E] dark:text-[#9E9B93]">
                                  {sig.firm}:
                                </span>{' '}
                                {sig.title}
                              </span>
                              <span className="font-mono text-[10px] text-[#787670] dark:text-[#9E9B93] tabular-nums shrink-0">
                                {formatDispatchDate(sig.publishedAt)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Trackers & Stack Jump */}
                <div className="px-5 sm:px-6 py-3 border-t border-[#F0EEE9] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#141412] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-[#66645E] dark:text-[#9E9B93]">
                    {project.targetTimeline}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {project.trackingLinks.map((link) => (
                      <a
                        key={link.label}
                        href={safeExternalUrl(link.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ))}
                    <button
                      type="button"
                      onClick={() => onInspectLayerInStack(project.primaryLayer)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] cursor-pointer"
                    >
                      <Layers className="w-3 h-3" aria-hidden="true" />
                      <span>Layer</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
