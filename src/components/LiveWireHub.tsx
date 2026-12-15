import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Database,
  ExternalLink,
  Layers,
  Search,
  X,
} from 'lucide-react';
import {
  CAPSTACK_LAYER_META,
  CapStackArticle,
  CapStackSourceStatus,
  CapStackTab,
  FORMAT_LABELS,
  findAtlasTargetForFirm,
  formatDispatchDate,
  parseTimestamp,
  safeExternalUrl,
} from '../lib/capstack';
import { LayerId } from '../data/aiEconomyData';

interface LiveWireHubProps {
  articles: CapStackArticle[];
  sources: CapStackSourceStatus[];
  generatedAt: string | null;
  loading: boolean;
  error: string | null;
  initialTab?: CapStackTab;
  savedIds: Set<string>;
  onToggleSave: (id: string) => void;
  onReloadFeed: () => void;
  onOpenArticle: (article: CapStackArticle) => void;
  onTraceEntityInStack: (entityId: string) => void;
  onTraceInvestorInStack: (investorId: string) => void;
  onTraceLayerInStack: (layerId: LayerId) => void;
}

const HOME_QUEUE_SIZE = 12;
const HOME_MAX_PER_FIRM = 2;

const FORMAT_OPTIONS = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'article', label: 'Article' },
  { id: 'podcast', label: 'Podcast' },
  { id: 'press', label: 'Press Release' },
];

export function LiveWireHub({
  articles,
  sources,
  generatedAt,
  loading,
  error,
  initialTab = 'home',
  savedIds,
  onToggleSave,
  onReloadFeed,
  onOpenArticle,
  onTraceEntityInStack,
  onTraceInvestorInStack,
  onTraceLayerInStack,
}: LiveWireHubProps) {
  const [activeTab, setActiveTab] = useState<CapStackTab>(initialTab);
  const [selectedFirms, setSelectedFirms] = useState<Set<string>>(new Set());
  const [selectedFormats, setSelectedFormats] = useState<Set<string>>(new Set());
  const [daysRange, setDaysRange] = useState<'ALL' | '7' | '30'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // CapStack multi-select popover states
  const [openPopover, setOpenPopover] = useState<'firm' | 'format' | null>(null);
  const [firmSearch, setFirmSearch] = useState('');
  const [showSourcesPanel, setShowSourcesPanel] = useState(false);
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(e.target as Node)
      ) {
        setOpenPopover(null);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const availableFirms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of articles) {
      if (!item.firm) continue;
      counts.set(item.firm, (counts.get(item.firm) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([firm, count]) => ({ firm, count }));
  }, [articles]);

  const filteredFirmList = useMemo(() => {
    const q = firmSearch.trim().toLowerCase();
    if (!q) return availableFirms;
    return availableFirms.filter((f) => f.firm.toLowerCase().includes(q));
  }, [availableFirms, firmSearch]);

  const filingCount = useMemo(
    () => articles.filter((a) => a.contentType === 'filing').length,
    [articles]
  );

  const okSourceCount = useMemo(
    () => sources.filter((s) => s.status === 'ok').length,
    [sources]
  );

  const toggleFirm = (firm: string) => {
    setSelectedFirms((prev) => {
      const next = new Set(prev);
      if (next.has(firm)) next.delete(firm);
      else next.add(firm);
      return next;
    });
  };

  const toggleFormat = (fmt: string) => {
    setSelectedFormats((prev) => {
      const next = new Set(prev);
      if (next.has(fmt)) next.delete(fmt);
      else next.add(fmt);
      return next;
    });
  };

  const resetAllFilters = () => {
    setSelectedFirms(new Set());
    setSelectedFormats(new Set());
    setDaysRange('ALL');
    setSearchQuery('');
  };

  // Curated Home Queue (12 newest editorial dispatches, max 2 per firm)
  const homeQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const editorial = articles.filter((a) => {
      if (a.contentType === 'filing') return false;
      if (q) {
        const hay = `${a.title} ${a.firm} ${a.series || ''} ${a.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const firmCounts = new Map<string, number>();
    const result: CapStackArticle[] = [];
    for (const item of editorial) {
      const c = firmCounts.get(item.firm) || 0;
      if (c >= HOME_MAX_PER_FIRM) continue;
      firmCounts.set(item.firm, c + 1);
      result.push(item);
      if (result.length >= HOME_QUEUE_SIZE) break;
    }
    return result;
  }, [articles, searchQuery]);

  // Filtered items for non-home tabs
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    return articles.filter((item) => {
      if (activeTab === 'filings') {
        if (item.contentType !== 'filing') return false;
      } else if (activeTab === 'saved') {
        if (!savedIds.has(item.id)) return false;
      } else {
        if (item.contentType === 'filing') return false;
        if (activeTab !== 'all' && !item.layers.includes(activeTab as never)) {
          return false;
        }
      }

      if (selectedFirms.size > 0 && !selectedFirms.has(item.firm)) return false;

      if (
        activeTab !== 'filings' &&
        activeTab !== 'saved' &&
        selectedFormats.size > 0 &&
        !selectedFormats.has(item.contentType)
      ) {
        return false;
      }

      if (daysRange !== 'ALL') {
        const ts = parseTimestamp(item.publishedAt);
        if (ts === null) return false;
        const ageDays = (now - ts) / 86400000;
        if (ageDays > Number(daysRange)) return false;
      }

      if (q) {
        const hay = `${item.title} ${item.firm} ${item.series || ''} ${item.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    articles,
    activeTab,
    selectedFirms,
    selectedFormats,
    daysRange,
    searchQuery,
    savedIds,
  ]);

  const handleTraceFirm = (
    firm: string,
    primaryLayer: CapStackArticle['primaryLayer']
  ) => {
    const target = findAtlasTargetForFirm(firm);
    if (target?.kind === 'entity') {
      onTraceEntityInStack(target.id);
      return;
    }
    if (target?.kind === 'investor') {
      onTraceInvestorInStack(target.id);
      return;
    }
    const meta = CAPSTACK_LAYER_META[primaryLayer];
    if (meta?.atlasLayerId) {
      onTraceLayerInStack(meta.atlasLayerId);
    }
  };

  const tabs: { id: CapStackTab; label: string; count?: number }[] = [
    { id: 'home', label: 'Top Queue' },
    { id: 'all', label: 'All Wire' },
    { id: 'capital', label: 'Capital & Research' },
    { id: 'chips', label: 'L1 · Chips' },
    { id: 'infra', label: 'L2 · Infra & Power' },
    { id: 'software', label: 'L3 · Software' },
    { id: 'apps', label: 'L4 · Applications' },
    { id: 'filings', label: 'SEC 8-K Filings', count: filingCount },
    { id: 'saved', label: 'Saved', count: savedIds.size },
  ];

  const activeFilterParts: string[] = [];
  if (selectedFirms.size > 0) {
    activeFilterParts.push(`Companies: ${[...selectedFirms].join(', ')}`);
  }
  if (selectedFormats.size > 0) {
    activeFilterParts.push(
      `Formats: ${[...selectedFormats].map((f) => FORMAT_LABELS[f] || f).join(', ')}`
    );
  }
  if (daysRange !== 'ALL') {
    activeFilterParts.push(`Last ${daysRange}D`);
  }
  if (searchQuery.trim()) {
    activeFilterParts.push(`Query: “${searchQuery.trim()}”`);
  }

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
            Unified CapStack Engine · RSS, HTML &amp; SEC EDGAR Form 8-K Ingestion
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            Live AI Economy Wire &amp; Filings
          </h2>
          <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            Powered directly by CapStack&apos;s built-in sync engine across
            official RSS briefings, institutional HTML research pages, podcasts,
            press releases, and SEC EDGAR Form 8-K filings with 90-day history
            retention. Click any dispatch for quick-read mode or trace the firm
            into the Four-Layer Stack.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
            {articles.length > 0
              ? `${articles.length} items · ${formatDispatchDate(
                  generatedAt ?? undefined
                )}`
              : loading
              ? 'Loading feed...'
              : 'No items loaded'}
          </span>

          <button
            type="button"
            onClick={() => setShowSourcesPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showSourcesPanel
                ? 'bg-[#141413] dark:bg-[#F4F3EF] text-[#F8F7F4] dark:text-[#141413] border-[#141413] dark:border-[#F4F3EF]'
                : 'bg-[#FFFFFF] dark:bg-[#171715] text-[#141413] dark:text-[#F4F3EF] border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93]'
            }`}
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Sources ({okSourceCount}/{sources.length || 48})
            </span>
          </button>
        </div>
      </div>

      {/* Built-in Ingestion Pipeline Sources Panel */}
      {showSourcesPanel && (
        <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#ECEAE4] dark:border-[#262522]">
            <div>
              <h3 className="text-sm font-semibold text-[#141413] dark:text-[#F4F3EF]">
                CapStack Sync Engine Registry
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                Official RSS feeds, Cheerio HTML institutional scrapers, and SEC
                EDGAR Form 8-K endpoints synced automatically twice daily.
              </p>
            </div>
            <span className="font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] tabular-nums">
              {okSourceCount} ok · {sources.length} configured
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 max-h-72 overflow-y-auto pr-1">
            {sources.map((src) => {
              const kindLabel =
                src.kind === 'sec_edgar'
                  ? 'SEC EDGAR'
                  : src.kind === 'html'
                  ? 'HTML'
                  : 'RSS';
              const totalTracked =
                src.itemCount + (src.retainedCount ? src.retainedCount : 0);
              const safeHref = src.officialPageUrl
                ? safeExternalUrl(src.officialPageUrl)
                : '#';
              return (
                <div
                  key={src.sourceId}
                  className="flex items-baseline justify-between gap-2 py-1.5 border-b border-[#F4F2ED] dark:border-[#22211E] text-xs"
                >
                  <div className="min-w-0">
                    {safeHref !== '#' ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline"
                      >
                        {src.firm}
                      </a>
                    ) : (
                      <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                        {src.firm}
                      </span>
                    )}{' '}
                    <span className="font-mono text-[10px] text-[#787670] dark:text-[#8F8C84]">
                      · {kindLabel}
                    </span>
                    <div className="text-[11px] text-[#66645E] dark:text-[#9E9B93] truncate">
                      {src.series}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      src.status === 'ok'
                        ? 'text-[#166534] dark:text-[#4ADE80]'
                        : 'text-[#9F1239] dark:text-[#FDA4AF]'
                    }`}
                  >
                    {src.status === 'ok'
                      ? `${totalTracked} items`
                      : src.retainedCount
                      ? `${src.retainedCount} kept`
                      : 'error'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CapStack Layer Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                  : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="ml-1.5 font-mono text-[10px] text-[#787670] dark:text-[#9E9B93] tabular-nums">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* CapStack Multi-Select Popover Filters & Search Row */}
      <div
        ref={popoverContainerRef}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab !== 'home' && (
            <>
              {/* Multi-Select Companies Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenPopover((p) => (p === 'firm' ? null : 'firm'))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93] rounded-lg text-[#141413] dark:text-[#F4F3EF] cursor-pointer whitespace-nowrap"
                >
                  <span>
                    Companies
                    {selectedFirms.size > 0 ? ` (${selectedFirms.size})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#787670]" />
                </button>

                {openPopover === 'firm' && (
                  <div className="absolute left-0 mt-1.5 w-64 z-30 bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-xl shadow-lg overflow-hidden">
                    <div className="p-2.5 border-b border-[#ECEAE4] dark:border-[#2A2925]">
                      <input
                        type="search"
                        value={firmSearch}
                        onChange={(e) => setFirmSearch(e.target.value)}
                        placeholder="Filter companies..."
                        className="w-full px-2.5 py-1.5 text-xs bg-[#F8F7F4] dark:bg-[#131311] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-md text-[#141413] dark:text-[#F4F3EF] focus:outline-none focus:border-[#141413] dark:focus:border-[#F4F3EF]"
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                      {filteredFirmList.map(({ firm, count }) => (
                        <label
                          key={firm}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#F8F7F4] dark:hover:bg-[#262522] cursor-pointer text-xs"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={selectedFirms.has(firm)}
                              onChange={() => toggleFirm(firm)}
                              className="w-3.5 h-3.5 accent-[#141413] dark:accent-[#F4F3EF]"
                            />
                            <span className="text-[#141413] dark:text-[#F4F3EF] truncate">
                              {firm}
                            </span>
                          </span>
                          <span className="font-mono text-[10px] text-[#787670] dark:text-[#9E9B93] tabular-nums">
                            {count}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="px-3 py-2 border-t border-[#ECEAE4] dark:border-[#2A2925] flex items-center justify-between text-[11px] bg-[#F8F7F4] dark:bg-[#151513]">
                      <span className="text-[#66645E] dark:text-[#9E9B93]">
                        {selectedFirms.size > 0
                          ? `${selectedFirms.size} selected`
                          : 'All companies'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedFirms(new Set())}
                        className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Multi-Select Format Popover */}
              {activeTab !== 'filings' && activeTab !== 'saved' && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover((p) => (p === 'format' ? null : 'format'))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93] rounded-lg text-[#141413] dark:text-[#F4F3EF] cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      Format
                      {selectedFormats.size > 0
                        ? ` (${selectedFormats.size})`
                        : ''}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#787670]" />
                  </button>

                  {openPopover === 'format' && (
                    <div className="absolute left-0 mt-1.5 w-48 z-30 bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-xl shadow-lg overflow-hidden">
                      <div className="p-1.5 space-y-0.5">
                        {FORMAT_OPTIONS.map((opt) => (
                          <label
                            key={opt.id}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-[#F8F7F4] dark:hover:bg-[#262522] cursor-pointer text-xs text-[#141413] dark:text-[#F4F3EF]"
                          >
                            <input
                              type="checkbox"
                              checked={selectedFormats.has(opt.id)}
                              onChange={() => toggleFormat(opt.id)}
                              className="w-3.5 h-3.5 accent-[#141413] dark:accent-[#F4F3EF]"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="px-3 py-2 border-t border-[#ECEAE4] dark:border-[#2A2925] flex items-center justify-between text-[11px] bg-[#F8F7F4] dark:bg-[#151513]">
                        <span className="text-[#66645E] dark:text-[#9E9B93]">
                          Content Types
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedFormats(new Set())}
                          className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Date Range Segmented Control */}
              <div
                role="group"
                aria-label="Date range"
                className="inline-flex items-center gap-0.5 p-0.5 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
              >
                {(['ALL', '7', '30'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDaysRange(d)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                      daysRange === d
                        ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] font-medium shadow-xs'
                        : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                    }`}
                  >
                    {d === 'ALL' ? 'All' : `${d}D`}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Live Search */}
        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#787670] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headlines, firms, 8-K..."
            className="w-full pl-9 pr-8 py-1.5 text-sm bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-lg text-[#141413] dark:text-[#F4F3EF] placeholder:text-[#8F8C84] focus:outline-none focus:border-[#141413] dark:focus:border-[#F4F3EF]"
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

      {/* Active Filter Summary Strip (CapStack style) */}
      {activeFilterParts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-lg text-xs">
          <span className="text-[#52524E] dark:text-[#B5B2A8]">
            Active filters: {activeFilterParts.join(' · ')}
          </span>
          <button
            type="button"
            onClick={resetAllFilters}
            className="font-medium text-[#9F1239] dark:text-[#FDA4AF] hover:underline cursor-pointer shrink-0"
          >
            Reset all filters ×
          </button>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-[#FFF1F2] dark:bg-[#2C1219] border border-[#FECDD3] dark:border-[#5E2133] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#9F1239] dark:text-[#FDA4AF]">
              Could not complete live wire refresh
            </p>
            <p className="text-xs text-[#66645E] dark:text-[#D6D3CB] mt-0.5">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={onReloadFeed}
            className="px-3.5 py-1.5 text-xs font-medium text-[#F8F7F4] dark:text-[#141413] bg-[#141413] dark:bg-[#F4F3EF] rounded-md cursor-pointer"
          >
            Reload Feed
          </button>
        </div>
      )}

      {/* Loading Skeleton State */}
      {loading && articles.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-5 space-y-3 animate-pulse"
            >
              <div className="h-3 w-36 bg-[#ECEAE4] dark:bg-[#262522] rounded" />
              <div className="h-5 w-full bg-[#ECEAE4] dark:bg-[#262522] rounded" />
              <div className="h-5 w-3/4 bg-[#ECEAE4] dark:bg-[#262522] rounded" />
              <div className="h-12 w-full bg-[#F4F2ED] dark:bg-[#1F1E1B] rounded" />
            </div>
          ))}
        </div>
      ) : activeTab === 'home' ? (
        /* ================= TOP QUEUE BENTO (CAPSTACK FRONT PAGE) ================= */
        <div className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                Latest Queue · Across Firms
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                12 newest dispatches · max 2 per firm
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Browse All {articles.length - filingCount} Dispatches →
            </button>
          </div>

          {homeQueue.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-10 text-center text-sm text-[#66645E] dark:text-[#9E9B93]">
              No dispatches match your search query.
            </div>
          ) : (
            <>
              {/* Lead 2 Editorial Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {homeQueue.slice(0, 2).map((item) => (
                  <DispatchCard
                    key={item.id}
                    article={item}
                    featured
                    isSaved={savedIds.has(item.id)}
                    onOpen={() => onOpenArticle(item)}
                    onToggleSave={() => onToggleSave(item.id)}
                    onTraceFirm={() =>
                      handleTraceFirm(item.firm, item.primaryLayer)
                    }
                  />
                ))}
              </div>

              {/* Next 10 Structured Grid Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {homeQueue.slice(2).map((item) => (
                  <DispatchCard
                    key={item.id}
                    article={item}
                    isSaved={savedIds.has(item.id)}
                    onOpen={() => onOpenArticle(item)}
                    onToggleSave={() => onToggleSave(item.id)}
                    onTraceFirm={() =>
                      handleTraceFirm(item.firm, item.primaryLayer)
                    }
                  />
                ))}
              </div>
            </>
          )}
        </div>
      ) : activeTab === 'filings' ? (
        /* ================= SEC FORM 8-K FILINGS LEDGER ================= */
        <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E2DC] dark:border-[#262522] flex items-baseline justify-between gap-4">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                SEC Form 8-K Filings
              </h3>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93] mt-0.5">
                Official EDGAR material event filings ingested directly from
                data.sec.gov across AI semiconductor, cloud, power, and enterprise
                issuers.
              </p>
            </div>
            <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
              {filteredItems.length} filings
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#141412] text-[11px] font-medium text-[#66645E] dark:text-[#9E9B93]">
                  <th className="py-3 px-4">Filed</th>
                  <th className="py-3 px-4">Issuer</th>
                  <th className="py-3 px-4">Layer</th>
                  <th className="py-3 px-4">Filing &amp; Series</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE9] dark:divide-[#22211E] text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 px-4 text-center text-xs text-[#787670] dark:text-[#9E9B93]"
                    >
                      No SEC 8-K filings match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.slice(0, 80).map((item) => {
                    const meta =
                      CAPSTACK_LAYER_META[item.primaryLayer] ??
                      CAPSTACK_LAYER_META.capital;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => onOpenArticle(item)}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D1C19] cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-[#52524E] dark:text-[#B5B2A8] whitespace-nowrap tabular-nums">
                          {formatDispatchDate(item.publishedAt)}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#141413] dark:text-[#F4F3EF] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTraceFirm(item.firm, item.primaryLayer);
                            }}
                            className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
                          >
                            {item.firm}
                          </button>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className="font-mono text-xs font-medium"
                            style={{ color: meta.color }}
                          >
                            {meta.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs sm:text-sm font-medium text-[#141413] dark:text-[#F4F3EF]">
                            {item.title}
                          </div>
                          {item.series && (
                            <div className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
                              {item.series}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <a
                            href={safeExternalUrl(item.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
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
      ) : (
        /* ================= FILTERED LAYER / ALL WIRE / SAVED FEED ================= */
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              {activeTab === 'all'
                ? 'All Wire Dispatches'
                : activeTab === 'saved'
                ? 'Saved Bookmarks'
                : CAPSTACK_LAYER_META[activeTab]?.label ?? 'Dispatches'}
            </h3>
            <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
              {filteredItems.length}{' '}
              {filteredItems.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-12 text-center">
              <p className="text-sm font-medium text-[#141413] dark:text-[#F4F3EF]">
                {activeTab === 'saved'
                  ? 'No saved dispatches yet'
                  : 'No dispatches match your filters'}
              </p>
              <p className="mt-1 text-xs text-[#66645E] dark:text-[#9E9B93]">
                {activeTab === 'saved'
                  ? 'Click Save on any dispatch card or inside the reader drawer to build your reading list.'
                  : 'Try clearing your search query, date window, or company selection.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.slice(0, 60).map((item) => (
                <DispatchCard
                  key={item.id}
                  article={item}
                  isSaved={savedIds.has(item.id)}
                  onOpen={() => onOpenArticle(item)}
                  onToggleSave={() => onToggleSave(item.id)}
                  onTraceFirm={() =>
                    handleTraceFirm(item.firm, item.primaryLayer)
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   DISPATCH CARD (Zero-pill editorial card with Light/Dark surface pairing)
   ============================================================================ */
function DispatchCard({
  article,
  featured = false,
  isSaved,
  onOpen,
  onToggleSave,
  onTraceFirm,
}: {
  article: CapStackArticle;
  featured?: boolean;
  isSaved: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
  onTraceFirm: () => void;
}) {
  const meta =
    CAPSTACK_LAYER_META[article.primaryLayer] ?? CAPSTACK_LAYER_META.capital;

  return (
    <article
      onClick={onOpen}
      className="group bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] hover:border-[#9B988F] dark:hover:border-[#52524E] rounded-xl flex flex-col justify-between transition-colors cursor-pointer overflow-hidden"
    >
      <div>
        <div
          className="h-[2.5px] w-full"
          style={{ backgroundColor: meta.color }}
          aria-hidden="true"
        />

        <div className={featured ? 'p-6' : 'p-5'}>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#66645E] dark:text-[#9E9B93]">
            <span
              className="font-mono font-semibold"
              style={{ color: meta.color }}
            >
              {meta.shortLabel}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTraceFirm();
              }}
              className="font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline cursor-pointer"
            >
              {article.firm}
            </button>
            {article.series && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[180px]">{article.series}</span>
              </>
            )}
          </div>

          <h4
            className={`mt-2 font-serif font-medium text-[#141413] dark:text-[#F4F3EF] group-hover:underline decoration-[#B5B2A8] underline-offset-4 leading-snug ${
              featured ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
            }`}
          >
            {article.title}
          </h4>

          <p
            className={`mt-2 text-[#52524E] dark:text-[#B5B2A8] leading-relaxed ${
              featured ? 'text-sm line-clamp-3' : 'text-xs line-clamp-3'
            }`}
          >
            {article.summary ||
              'Click to open the full dispatch summary and primary source.'}
          </p>
        </div>
      </div>

      <div className="px-5 py-3 border-t border-[#F0EEE9] dark:border-[#242320] flex items-center justify-between gap-3 text-[11px] text-[#66645E] dark:text-[#9E9B93]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono tabular-nums whitespace-nowrap">
            {formatDispatchDate(article.publishedAt)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {FORMAT_LABELS[article.contentType] || article.contentType}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTraceFirm();
            }}
            title={`Trace ${article.firm} in the 4-layer stack`}
            className="inline-flex items-center gap-1 text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] cursor-pointer"
          >
            <Layers className="w-3 h-3" aria-hidden="true" />
            <span>Stack</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave();
            }}
            className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
              isSaved
                ? 'text-[#141413] dark:text-[#F4F3EF]'
                : 'text-[#787670] dark:text-[#9E9B93] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
            }`}
          >
            <Bookmark
              className={`w-3 h-3 ${
                isSaved ? 'fill-[#141413] dark:fill-[#F4F3EF]' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
