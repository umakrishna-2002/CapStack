import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  Building2,
  Layers,
  Search,
  X,
} from 'lucide-react';
import {
  EconomyEntity,
  HORIZON_YEARS,
  HorizonYear,
  INVESTORS,
  Investor,
  LAYER_MAP,
  LAYERS,
  LayerId,
} from '../data/aiEconomyData';
import {
  ATLAS_LAYER_TO_CAPSTACK,
  CapStackArticle,
  CapStackTab,
  FORMAT_LABELS,
  formatDispatchDate,
  getArticlesForAtlasLayer,
  getArticlesForEntity,
  getArticlesForInvestor,
} from '../lib/capstack';
import { ENTITY_SEARCH_ALIASES, matchesSearchQuery } from '../lib/search';

export type InspectorTarget =
  | { kind: 'layer'; id: LayerId }
  | { kind: 'entity'; id: string }
  | { kind: 'investor'; id: string };

interface StackExplorerProps {
  year: HorizonYear;
  entities: EconomyEntity[];
  articles: CapStackArticle[];
  inspector: InspectorTarget;
  theme: 'light' | 'dark';
  onSelectInspector: (target: InspectorTarget) => void;
  onJumpToCapital: (layerId?: LayerId) => void;
  onJumpToWire: (tab: CapStackTab) => void;
  onOpenArticle: (article: CapStackArticle) => void;
}

type EntityFilter = 'all' | 'multi' | 'fullstack';
type StackOrder = 'app-top' | 'chip-first';

interface ConnectorPath {
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function StackExplorer({
  year,
  entities,
  articles,
  inspector,
  theme,
  onSelectInspector,
  onJumpToCapital,
  onJumpToWire,
  onOpenArticle,
}: StackExplorerProps) {
  const [stackOrder, setStackOrder] = useState<StackOrder>('app-top');
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [inspectorHistory, setInspectorHistory] = useState<InspectorTarget[]>(
    []
  );

  const openMobileSheetIfSmall = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setMobileSheetOpen(true);
    }
  };

  const selectWithHistory = (next: InspectorTarget, openSheet = true) => {
    if (openSheet) openMobileSheetIfSmall();
    if (next.kind === inspector.kind && next.id === inspector.id) return;
    setInspectorHistory((prev) => [...prev.slice(-9), inspector]);
    onSelectInspector(next);
  };

  useEffect(() => {
    if (!mobileSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileSheetOpen]);

  const handleGoBack = () => {
    setInspectorHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      onSelectInspector(last);
      return prev.slice(0, -1);
    });
  };

  const getInspectorLabel = (target: InspectorTarget): string => {
    if (target.kind === 'layer') return LAYER_MAP[target.id].shortName;
    if (target.kind === 'entity') {
      return entities.find((e) => e.id === target.id)?.name ?? 'Company';
    }
    return INVESTORS.find((inv) => inv.id === target.id)?.name ?? 'Investor';
  };

  const stackContainerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [connectorPaths, setConnectorPaths] = useState<ConnectorPath[]>([]);
  const [svgBounds, setSvgBounds] = useState({ width: 0, height: 0 });

  const orderedLayers = useMemo(() => {
    const copy = [...LAYERS];
    return stackOrder === 'app-top'
      ? copy.sort((a, b) => b.order - a.order)
      : copy.sort((a, b) => a.order - b.order);
  }, [stackOrder]);

  const backerNameById = useMemo(
    () => new Map(INVESTORS.map((inv) => [inv.id, inv.name])),
    []
  );

  const isSearching = searchQuery.trim().length > 0;

  const filteredEntities = useMemo(() => {
    return entities.filter((e) => {
      if (entityFilter === 'multi' && e.layers.length < 2) return false;
      if (entityFilter === 'fullstack' && e.layers.length < 3) return false;
      if (isSearching) {
        const layerText = e.layers
          .map((lid) => `${LAYER_MAP[lid].name} ${LAYER_MAP[lid].shortName}`)
          .join(' ');
        const backerText = e.backers
          .map((bid) => backerNameById.get(bid) ?? '')
          .join(' ');
        const hay = [
          e.name,
          e.category,
          e.hqOrAffiliation,
          e.summary,
          e.flagshipProducts.join(' '),
          Object.values(e.layerRoles).join(' '),
          layerText,
          backerText,
          ENTITY_SEARCH_ALIASES[e.id] ?? '',
        ].join(' ');
        if (!matchesSearchQuery(hay, searchQuery)) return false;
      }
      return true;
    });
  }, [entities, entityFilter, isSearching, searchQuery, backerNameById]);

  const visibleLayers = useMemo(() => {
    if (!isSearching) return orderedLayers;
    return orderedLayers.filter((layer) =>
      filteredEntities.some((e) => e.layers.includes(layer.id))
    );
  }, [orderedLayers, filteredEntities, isSearching]);

  const tracedEntityId =
    hoveredEntityId ?? (inspector.kind === 'entity' ? inspector.id : null);

  const inspectedInvestor: Investor | null =
    inspector.kind === 'investor'
      ? INVESTORS.find((inv) => inv.id === inspector.id) ?? null
      : null;

  const tracedEntity: EconomyEntity | null = tracedEntityId
    ? entities.find((e) => e.id === tracedEntityId) ?? null
    : null;

  const recomputeConnectors = () => {
    const container = stackContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    setSvgBounds({ width: containerRect.width, height: containerRect.height });

    if (!tracedEntity || tracedEntity.layers.length < 2) {
      setConnectorPaths([]);
      return;
    }

    const points: { x: number; y: number; layerId: LayerId }[] = [];
    for (const layer of orderedLayers) {
      if (!tracedEntity.layers.includes(layer.id)) continue;
      const el = nodeRefs.current[`${layer.id}::${tracedEntity.id}`];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      points.push({
        x: r.left - containerRect.left + r.width / 2,
        y: r.top - containerRect.top + r.height / 2,
        layerId: layer.id,
      });
    }

    if (points.length < 2) {
      setConnectorPaths([]);
      return;
    }

    const paths: ConnectorPath[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const midY = (p1.y + p2.y) / 2;
      const d = `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
      paths.push({ d, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
    }
    setConnectorPaths(paths);
  };

  useLayoutEffect(() => {
    recomputeConnectors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracedEntityId, stackOrder, entityFilter, searchQuery, entities]);

  useEffect(() => {
    const container = stackContainerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => recomputeConnectors());
    ro.observe(container);
    window.addEventListener('resize', recomputeConnectors);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputeConnectors);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracedEntityId, stackOrder, entityFilter, searchQuery]);

  const filterButtons: { id: EntityFilter; label: string }[] = [
    { id: 'all', label: 'All Companies' },
    { id: 'multi', label: 'Multi-Layer (2+)' },
    { id: 'fullstack', label: 'Full-Stack (3–4)' },
  ];

  const railStroke = theme === 'dark' ? '#F4F3EF' : '#141413';
  const railHalo = theme === 'dark' ? '#0E0E0D' : '#FFFFFF';

  return (
    <section
      id="stack-workspace"
      className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 scroll-mt-28 md:scroll-mt-20"
    >
      {/* Toolbar: Filters, Search & Stack Orientation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter entities"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
          >
            {filterButtons.map((btn) => {
              const active = entityFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setEntityFilter(btn.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                      : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setStackOrder((prev) =>
                prev === 'app-top' ? 'chip-first' : 'app-top'
              )
            }
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#141413] dark:text-[#F4F3EF] bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#B5B2A8] dark:hover:border-[#66645E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownUp
              className="w-3.5 h-3.5 text-[#52524E] dark:text-[#A8A59C]"
              aria-hidden="true"
            />
            <span>
              {stackOrder === 'app-top'
                ? 'Order: App Top → Chip Base'
                : 'Order: Chip First → App Top'}
            </span>
          </button>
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
            placeholder="Search company, chip, cloud..."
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

      {/* Active Trace Banner */}
      <div className="mt-4 min-h-[28px] flex flex-wrap items-center justify-between gap-2 text-xs text-[#52524E] dark:text-[#B5B2A8]">
        {tracedEntity ? (
          <div className="flex flex-wrap items-center gap-2">
            <Layers
              className="w-3.5 h-3.5 text-[#141413] dark:text-[#F4F3EF]"
              aria-hidden="true"
            />
            <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
              {tracedEntity.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Active in {tracedEntity.layers.length}{' '}
              {tracedEntity.layers.length === 1 ? 'layer' : 'layers'}:{' '}
              {tracedEntity.layers
                .map((lid) => `L${LAYER_MAP[lid].order} ${LAYER_MAP[lid].shortName}`)
                .join(' / ')}
            </span>
            {inspector.kind === 'entity' && hoveredEntityId === null && (
              <button
                type="button"
                onClick={() =>
                  selectWithHistory({
                    kind: 'layer',
                    id: tracedEntity.layers[0] ?? 'infrastructure',
                  })
                }
                className="ml-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        ) : inspectedInvestor ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
              Highlighting portfolio of {inspectedInvestor.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {inspectedInvestor.investorClass} · {inspectedInvestor.estimatedAiCapital}
            </span>
            <button
              type="button"
              onClick={() => {
                if (inspectorHistory.length > 0) {
                  handleGoBack();
                } else {
                  onSelectInspector({
                    kind: 'layer',
                    id: inspectedInvestor.layers[0] ?? 'infrastructure',
                  });
                }
              }}
              className="ml-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Clear highlight
            </button>
          </div>
        ) : isSearching ? (
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Found{' '}
              <strong className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
                {filteredEntities.length}
              </strong>{' '}
              {filteredEntities.length === 1 ? 'company' : 'companies'} matching
              “{searchQuery.trim()}”
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <span>
            Hover or click any company to trace its presence across all 4
            layers. Click a layer header to view spend, backers &amp; recent news.
          </span>
        )}
        <span className="font-mono text-[#787670] dark:text-[#9E9B93] tabular-nums">
          Showing {filteredEntities.length} companies · {year} estimates
        </span>
      </div>

      {/* Mobile/Tablet Quick Dossier Bar (< xl) */}
      <div className="mt-3 xl:hidden flex items-center justify-between gap-3 px-4 py-3 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-lg">
        <div className="min-w-0">
          <span className="block text-[10px] font-medium uppercase tracking-wider text-[#787670] dark:text-[#9E9B93]">
            Selected Dossier
          </span>
          <span className="block text-sm font-medium text-[#141413] dark:text-[#F4F3EF] truncate">
            {getInspectorLabel(inspector)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="px-3 py-1.5 text-xs font-medium text-[#F8F7F4] dark:text-[#141413] bg-[#141413] dark:bg-[#F4F3EF] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Dossier →
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div ref={stackContainerRef} className="xl:col-span-8 relative space-y-5">
          {/* Cross-Layer Connector SVG Overlay */}
          {connectorPaths.length > 0 && svgBounds.width > 0 && (
            <svg
              width={svgBounds.width}
              height={svgBounds.height}
              className="pointer-events-none absolute inset-0 z-20 overflow-visible"
              aria-hidden="true"
            >
              {connectorPaths.map((p, idx) => (
                <g key={idx}>
                  <path
                    d={p.d}
                    fill="none"
                    stroke={railHalo}
                    strokeWidth={5}
                    strokeOpacity={0.85}
                  />
                  <path
                    d={p.d}
                    fill="none"
                    stroke={railStroke}
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <circle cx={p.x1} cy={p.y1} r={3.5} fill={railStroke} />
                  <circle cx={p.x2} cy={p.y2} r={3.5} fill={railStroke} />
                </g>
              ))}
            </svg>
          )}

          {isSearching && visibleLayers.length === 0 ? (
            <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#141413] dark:text-[#F4F3EF]">
                No companies match “{searchQuery.trim()}”
                {entityFilter !== 'all' ? ' under the current filter' : ''}.
              </p>
              <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
                Try searching by company name, ticker (e.g. NVDA, MSFT, TSM),
                product (ChatGPT, Claude, HBM), or layer (chips, power, cloud).
              </p>
              <div className="pt-2 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
                {entityFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setEntityFilter('all')}
                    className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Show all companies
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {visibleLayers.map((layer) => {
            const layerEntities = filteredEntities.filter((e) =>
              e.layers.includes(layer.id)
            );
            const yearData = layer.yearly[year];
            const isLayerSelected =
              inspector.kind === 'layer' && inspector.id === layer.id;
            const isLayerPartOfTrace =
              tracedEntity !== null && tracedEntity.layers.includes(layer.id);
            const isLayerPartOfInvestor =
              inspectedInvestor !== null &&
              inspectedInvestor.layers.includes(layer.id);

            const layerInvestors = INVESTORS.filter((inv) =>
              inv.layers.includes(layer.id)
            );
            const layerArticles = getArticlesForAtlasLayer(articles, layer.id);
            const layerEditorialCount = layerArticles.filter(
              (a) => a.contentType !== 'filing'
            ).length;
            const layerFilingCount = layerArticles.length - layerEditorialCount;
            const peList = layerInvestors.filter((i) => i.investorClass === 'PE');
            const fiList = layerInvestors.filter(
              (i) => i.investorClass === 'Financial'
            );
            const vcList = layerInvestors.filter((i) => i.investorClass === 'VC');

            return (
              <article
                key={layer.id}
                id={`stack-layer-${layer.id}`}
                className={`relative scroll-mt-32 md:scroll-mt-24 bg-[#FFFFFF] dark:bg-[#171715] rounded-xl border transition-colors ${
                  isLayerSelected
                    ? 'border-[#141413] dark:border-[#F4F3EF] ring-1 ring-[#141413]/10 dark:ring-[#F4F3EF]/10'
                    : isLayerPartOfTrace || isLayerPartOfInvestor
                    ? 'border-[#9B988F] dark:border-[#66645E]'
                    : 'border-[#E4E2DC] dark:border-[#2A2925]'
                }`}
              >
                <div
                  className="h-[3px] w-full rounded-t-xl"
                  style={{ backgroundColor: layer.accentHex }}
                  aria-hidden="true"
                />

                <div className="p-5 sm:p-6">
                  {/* Layer Header Row */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[#F0EEE9] dark:border-[#242320]">
                    <button
                      type="button"
                      onClick={() =>
                        selectWithHistory({ kind: 'layer', id: layer.id })
                      }
                      className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#66645E] dark:text-[#9E9B93]">
                        <span
                          className="font-mono font-semibold"
                          style={{ color: layer.accentHex }}
                        >
                          0{layer.order}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {layer.order === 1
                            ? 'Foundation Layer'
                            : layer.order === 4
                            ? 'Top Consumer & Enterprise Layer'
                            : layer.order === 2
                            ? 'Physical Compute & Energy'
                            : 'Intelligence & Developer Plane'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {layerEntities.length} active
                        </span>
                        {layerArticles.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                              {layerEditorialCount} wire
                              {layerFilingCount > 0 ? ` / ${layerFilingCount} 8-K` : ''}
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[#141413] dark:text-[#F4F3EF] group-hover:underline decoration-[#B5B2A8] underline-offset-4">
                        {layer.shortName}
                      </h2>
                      <p className="mt-0.5 text-xs sm:text-sm text-[#52524E] dark:text-[#B5B2A8]">
                        {layer.subtitle}
                      </p>
                    </button>

                    {/* Spend & Buildout Progress Block */}
                    <div className="md:w-64 shrink-0">
                      <div className="flex items-baseline justify-between gap-4">
                        <div>
                          <span className="block text-[11px] text-[#787670] dark:text-[#9E9B93]">
                            Est. Spend ({year})
                          </span>
                          <span className="font-mono text-lg font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                            ~${yearData.annualSpendB}B/yr
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[11px] text-[#787670] dark:text-[#9E9B93]">
                            Buildout Progress
                          </span>
                          <span
                            className="font-mono text-lg font-semibold tabular-nums"
                            style={{ color: layer.accentHex }}
                          >
                            {yearData.progressPct}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 w-full bg-[#ECEAE4] dark:bg-[#262522] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${yearData.progressPct}%`,
                            backgroundColor: layer.accentHex,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#66645E] dark:text-[#9E9B93] leading-snug">
                        {yearData.headline}
                      </p>
                    </div>
                  </div>

                  {/* Companies & Leaders Grid */}
                  <div className="py-4">
                    {layerEntities.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#787670] dark:text-[#9E9B93]">
                        No entities match your current filter in {layer.shortName}.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {layerEntities.map((entity) => {
                          const isSelected =
                            inspector.kind === 'entity' &&
                            inspector.id === entity.id;
                          const isTraced = tracedEntityId === entity.id;
                          const isPortfolioHit =
                            inspectedInvestor !== null &&
                            (inspectedInvestor.portfolioIds.includes(entity.id) ||
                              entity.backers.includes(inspectedInvestor.id));

                          const isDimmed =
                            (tracedEntityId !== null && !isTraced) ||
                            (inspectedInvestor !== null && !isPortfolioHit);

                          const multiCount = entity.layers.length;

                          return (
                            <button
                              key={`${layer.id}-${entity.id}`}
                              data-entity-id={entity.id}
                              ref={(el) => {
                                nodeRefs.current[`${layer.id}::${entity.id}`] =
                                  el;
                              }}
                              type="button"
                              onMouseEnter={() => setHoveredEntityId(entity.id)}
                              onMouseLeave={() => setHoveredEntityId(null)}
                              onClick={() =>
                                selectWithHistory({
                                  kind: 'entity',
                                  id: entity.id,
                                })
                              }
                              className={`relative z-10 scroll-mt-36 md:scroll-mt-28 inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                                isSelected || isTraced
                                  ? 'bg-[#141413] dark:bg-[#F4F3EF] text-[#F8F7F4] dark:text-[#141413] border-[#141413] dark:border-[#F4F3EF] z-30'
                                  : isPortfolioHit
                                  ? 'bg-[#EFF6FF] dark:bg-[#172554]/50 text-[#141413] dark:text-[#F4F3EF] border-[#1D4ED8] dark:border-[#60A5FA]'
                                  : 'bg-[#F8F7F4] dark:bg-[#1E1D1B] text-[#141413] dark:text-[#F4F3EF] border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#8F8C84] dark:hover:border-[#66645E] hover:bg-[#FFFFFF] dark:hover:bg-[#252421]'
                              } ${isDimmed ? 'opacity-70' : 'opacity-100'}`}
                            >
                              <Building2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected || isTraced
                                    ? 'text-[#D6D3CB] dark:text-[#52524E]'
                                    : 'text-[#66645E] dark:text-[#9E9B93]'
                                }`}
                                aria-hidden="true"
                              />

                              <span className="text-xs sm:text-[13px] font-medium whitespace-nowrap">
                                {entity.name}
                              </span>

                              {multiCount > 1 && (
                                <span
                                  className={`font-mono text-[10px] tabular-nums ${
                                    isSelected || isTraced
                                      ? 'text-[#D6D3CB] dark:text-[#52524E]'
                                      : 'text-[#787670] dark:text-[#9E9B93]'
                                  }`}
                                  title={`Operates across ${multiCount} layers`}
                                >
                                  {multiCount}L
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Layer Funding Backers & Live Wire Inline Strip */}
                  <div className="pt-3 border-t border-[#F0EEE9] dark:border-[#242320] flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#52524E] dark:text-[#B5B2A8]">
                      {peList.length > 0 && (
                        <span>
                          <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                            PE:
                          </strong>{' '}
                          {peList.slice(0, 3).map((inv, idx) => (
                            <span key={inv.id}>
                              {idx > 0 && ', '}
                              <button
                                type="button"
                                onClick={() =>
                                  selectWithHistory({
                                    kind: 'investor',
                                    id: inv.id,
                                  })
                                }
                                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
                              >
                                {inv.name}
                              </button>
                            </span>
                          ))}
                        </span>
                      )}

                      {fiList.length > 0 && (
                        <span>
                          <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                            Finance:
                          </strong>{' '}
                          {fiList.slice(0, 3).map((inv, idx) => (
                            <span key={inv.id}>
                              {idx > 0 && ', '}
                              <button
                                type="button"
                                onClick={() =>
                                  selectWithHistory({
                                    kind: 'investor',
                                    id: inv.id,
                                  })
                                }
                                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
                              >
                                {inv.name}
                              </button>
                            </span>
                          ))}
                        </span>
                      )}

                      {vcList.length > 0 && (
                        <span>
                          <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                            VC:
                          </strong>{' '}
                          {vcList.slice(0, 3).map((inv, idx) => (
                            <span key={inv.id}>
                              {idx > 0 && ', '}
                              <button
                                type="button"
                                onClick={() =>
                                  selectWithHistory({
                                    kind: 'investor',
                                    id: inv.id,
                                  })
                                }
                                className="hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
                              >
                                {inv.name}
                              </button>
                            </span>
                          ))}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      {layerArticles.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToWire(ATLAS_LAYER_TO_CAPSTACK[layer.id])
                          }
                          className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Live wire ({layerEditorialCount}) →
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onJumpToCapital(layer.id)}
                        className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        All {layerInvestors.length} backers →
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* RIGHT COLUMN (Desktop xl+): Sticky Contextual Dossier Inspector */}
        <aside className="hidden xl:block xl:col-span-4 xl:sticky xl:top-20 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
          {inspectorHistory.length > 0 && (
            <div className="mb-4 pb-3 border-b border-[#ECEAE4] dark:border-[#262522]">
              <button
                type="button"
                onClick={handleGoBack}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Back to{' '}
                  {getInspectorLabel(
                    inspectorHistory[inspectorHistory.length - 1]
                  )}
                </span>
              </button>
            </div>
          )}

          {inspector.kind === 'layer' && (
            <LayerDossier
              layerId={inspector.id}
              year={year}
              entities={entities}
              articles={articles}
              theme={theme}
              onSelectEntity={(id) => {
                selectWithHistory({ kind: 'entity', id }, false);
                document
                  .querySelector(`[data-entity-id="${CSS.escape(id)}"]`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onSelectInvestor={(id) =>
                selectWithHistory({ kind: 'investor', id }, false)
              }
              onOpenArticle={onOpenArticle}
              onJumpToWire={onJumpToWire}
            />
          )}

          {inspector.kind === 'entity' && (
            <EntityDossier
              entity={entities.find((e) => e.id === inspector.id)}
              articles={articles}
              onSelectLayer={(id) => {
                selectWithHistory({ kind: 'layer', id }, false);
                document
                  .getElementById(`stack-layer-${id}`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onSelectInvestor={(id) =>
                selectWithHistory({ kind: 'investor', id }, false)
              }
              onOpenArticle={onOpenArticle}
            />
          )}

          {inspector.kind === 'investor' && (
            <InvestorDossier
              investor={INVESTORS.find((inv) => inv.id === inspector.id)}
              entities={entities}
              articles={articles}
              onSelectLayer={(id) => {
                selectWithHistory({ kind: 'layer', id }, false);
                document
                  .getElementById(`stack-layer-${id}`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onSelectEntity={(id) => {
                selectWithHistory({ kind: 'entity', id }, false);
                document
                  .querySelector(`[data-entity-id="${CSS.escape(id)}"]`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              onOpenArticle={onOpenArticle}
            />
          )}
        </aside>
      </div>

      {/* MOBILE / TABLET SLIDE-OVER DOSSIER DRAWER (< xl) */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden flex justify-end bg-[#141413]/55 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Stack dossier details"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#171715] h-full border-l border-[#E4E2DC] dark:border-[#2A2925] flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E4E2DC] dark:border-[#262522] flex items-center justify-between gap-3">
              {inspectorHistory.length > 0 ? (
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer truncate"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Back to{' '}
                    {getInspectorLabel(
                      inspectorHistory[inspectorHistory.length - 1]
                    )}
                  </span>
                </button>
              ) : (
                <span className="text-xs font-medium text-[#66645E] dark:text-[#9E9B93]">
                  Stack Dossier
                </span>
              )}

              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close dossier"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-md cursor-pointer shrink-0"
              >
                <span>Close</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {inspector.kind === 'layer' && (
                <LayerDossier
                  layerId={inspector.id}
                  year={year}
                  entities={entities}
                  articles={articles}
                  theme={theme}
                  onSelectEntity={(id) =>
                    selectWithHistory({ kind: 'entity', id }, true)
                  }
                  onSelectInvestor={(id) =>
                    selectWithHistory({ kind: 'investor', id }, true)
                  }
                  onOpenArticle={(a) => {
                    setMobileSheetOpen(false);
                    onOpenArticle(a);
                  }}
                  onJumpToWire={(tab) => {
                    setMobileSheetOpen(false);
                    onJumpToWire(tab);
                  }}
                />
              )}

              {inspector.kind === 'entity' && (
                <EntityDossier
                  entity={entities.find((e) => e.id === inspector.id)}
                  articles={articles}
                  onSelectLayer={(id) =>
                    selectWithHistory({ kind: 'layer', id }, true)
                  }
                  onSelectInvestor={(id) =>
                    selectWithHistory({ kind: 'investor', id }, true)
                  }
                  onOpenArticle={(a) => {
                    setMobileSheetOpen(false);
                    onOpenArticle(a);
                  }}
                />
              )}

              {inspector.kind === 'investor' && (
                <InvestorDossier
                  investor={INVESTORS.find((inv) => inv.id === inspector.id)}
                  entities={entities}
                  articles={articles}
                  onSelectLayer={(id) =>
                    selectWithHistory({ kind: 'layer', id }, true)
                  }
                  onSelectEntity={(id) =>
                    selectWithHistory({ kind: 'entity', id }, true)
                  }
                  onOpenArticle={(a) => {
                    setMobileSheetOpen(false);
                    onOpenArticle(a);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   SUB-COMPONENT: LAYER DOSSIER
   ============================================================================ */
function LayerDossier({
  layerId,
  year,
  entities,
  articles,
  theme,
  onSelectEntity,
  onSelectInvestor,
  onOpenArticle,
  onJumpToWire,
}: {
  layerId: LayerId;
  year: HorizonYear;
  entities: EconomyEntity[];
  articles: CapStackArticle[];
  theme: 'light' | 'dark';
  onSelectEntity: (id: string) => void;
  onSelectInvestor: (id: string) => void;
  onOpenArticle: (article: CapStackArticle) => void;
  onJumpToWire: (tab: CapStackTab) => void;
}) {
  const layer = LAYER_MAP[layerId];
  const yearData = layer.yearly[year];
  const maxSpend = Math.max(
    ...HORIZON_YEARS.map((y) => layer.yearly[y].annualSpendB)
  );
  const layerInvestors = INVESTORS.filter((inv) =>
    inv.layers.includes(layer.id)
  );
  const multiLayerInThis = entities.filter(
    (e) => e.layers.includes(layer.id) && e.layers.length >= 2
  );
  const layerDispatches = getArticlesForAtlasLayer(articles, layer.id).slice(
    0,
    4
  );

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#9E9B93]">
        <span className="font-mono font-semibold" style={{ color: layer.accentHex }}>
          Layer 0{layer.order} Dossier
        </span>
        <span className="font-mono tabular-nums">{year} Snapshot</span>
      </div>

      <h3 className="mt-2 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
        {layer.shortName}
      </h3>
      <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
        {layer.description}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-4 py-4 border-y border-[#ECEAE4] dark:border-[#262522]">
        <div>
          <dt className="text-xs text-[#787670] dark:text-[#9E9B93]">
            Annual Spend ({year})
          </dt>
          <dd className="mt-0.5 font-mono text-xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            ~${yearData.annualSpendB}B
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#787670] dark:text-[#9E9B93]">
            Buildout Maturity
          </dt>
          <dd
            className="mt-0.5 font-mono text-xl font-semibold tabular-nums"
            style={{ color: layer.accentHex }}
          >
            {yearData.progressPct}%
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-[#787670] dark:text-[#9E9B93]">
            Cumulative Spend Window
          </dt>
          <dd className="mt-0.5 font-mono text-sm font-medium text-[#141413] dark:text-[#F4F3EF] tabular-nums">
            {layer.cumulativeSpend2023_2026}
          </dd>
        </div>
      </dl>

      {/* Spend Trajectory Mini Bar Chart */}
      <div className="mt-5">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-3">
          Estimated Annual Spend Trajectory ($B)
        </p>
        <div className="grid grid-cols-5 gap-2 items-end h-28 pt-2">
          {HORIZON_YEARS.map((y) => {
            const val = layer.yearly[y].annualSpendB;
            const heightPct = Math.max(12, Math.round((val / maxSpend) * 100));
            const isCurrent = y === year;
            return (
              <div key={y} className="flex flex-col items-center h-full justify-end">
                <span className="font-mono text-[10px] text-[#52524E] dark:text-[#B5B2A8] tabular-nums mb-1">
                  ${val}
                </span>
                <div
                  className="w-full rounded-t transition-all duration-300"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: isCurrent
                      ? layer.accentHex
                      : theme === 'dark'
                      ? '#353430'
                      : '#D6D3CB',
                  }}
                />
                <span
                  className={`mt-1.5 font-mono text-[10px] tabular-nums ${
                    isCurrent
                      ? 'font-semibold text-[#141413] dark:text-[#F4F3EF]'
                      : 'text-[#787670] dark:text-[#9E9B93]'
                  }`}
                >
                  {y}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottleneck & Unit Economics */}
      <div className="mt-6 space-y-3 text-xs border-t border-[#ECEAE4] dark:border-[#262522] pt-4">
        <div>
          <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
            Primary Bottleneck:{' '}
          </span>
          <span className="text-[#52524E] dark:text-[#B5B2A8]">
            {layer.dominantBottleneck}
          </span>
        </div>
        <div>
          <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
            Unit Economics:{' '}
          </span>
          <span className="text-[#52524E] dark:text-[#B5B2A8]">
            {layer.unitEconomics}
          </span>
        </div>
      </div>

      {/* Milestones */}
      <div className="mt-5 border-t border-[#ECEAE4] dark:border-[#262522] pt-4">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Progress Milestones
        </p>
        <ul className="space-y-1.5 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
          {layer.milestones.map((m, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="font-mono text-[#787670] dark:text-[#9E9B93] shrink-0">
                0{idx + 1}.
              </span>
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Key Funding Backers */}
      <div className="mt-5 border-t border-[#ECEAE4] dark:border-[#262522] pt-4">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2.5">
          Key Capital Backers ({layerInvestors.length})
        </p>
        <div className="space-y-2">
          {layerInvestors.slice(0, 6).map((inv) => (
            <button
              key={inv.id}
              type="button"
              onClick={() => onSelectInvestor(inv.id)}
              className="w-full text-left flex items-baseline justify-between gap-2 py-1 border-b border-[#F4F2ED] dark:border-[#22211E] last:border-b-0 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
            >
              <span className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] truncate">
                {inv.name}
              </span>
              <span className="text-[11px] text-[#787670] dark:text-[#9E9B93] shrink-0">
                {inv.investorClass} · {inv.hq.split(',')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Live CapStack Dispatches */}
      {layerDispatches.length > 0 && (
        <div className="mt-5 border-t border-[#ECEAE4] dark:border-[#262522] pt-4">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF]">
              Latest CapStack Wire
            </p>
            <button
              type="button"
              onClick={() => onJumpToWire(ATLAS_LAYER_TO_CAPSTACK[layer.id])}
              className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Open full wire →
            </button>
          </div>
          <div className="space-y-2.5">
            {layerDispatches.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpenArticle(a)}
                className="w-full text-left group pb-2 border-b border-[#F4F2ED] dark:border-[#22211E] last:border-b-0 cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  <span className="font-medium text-[#52524E] dark:text-[#B5B2A8] truncate">
                    {a.firm} · {FORMAT_LABELS[a.contentType] || a.contentType}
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

      {/* Multi-Layer Players */}
      {multiLayerInThis.length > 0 && (
        <div className="mt-5 border-t border-[#ECEAE4] dark:border-[#262522] pt-4">
          <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
            Cross-Layer Companies Here
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
            {multiLayerInThis.slice(0, 8).map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onSelectEntity(e.id)}
                className="text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:underline cursor-pointer"
              >
                {e.name}{' '}
                <span className="font-mono text-[10px] text-[#787670] dark:text-[#9E9B93]">
                  ({e.layers.length}L)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT: ENTITY DOSSIER
   ============================================================================ */
function EntityDossier({
  entity,
  articles,
  onSelectLayer,
  onSelectInvestor,
  onOpenArticle,
}: {
  entity: EconomyEntity | undefined;
  articles: CapStackArticle[];
  onSelectLayer: (id: LayerId) => void;
  onSelectInvestor: (id: string) => void;
  onOpenArticle: (article: CapStackArticle) => void;
}) {
  if (!entity) {
    return (
      <div className="py-12 text-center text-sm text-[#787670] dark:text-[#9E9B93]">
        Select a company or layer to inspect details.
      </div>
    );
  }

  const linkedInvestors = INVESTORS.filter(
    (inv) =>
      entity.backers.includes(inv.id) || inv.portfolioIds.includes(entity.id)
  );
  const entityArticles = getArticlesForEntity(articles, entity.id, entity.name);
  const recentDispatches = entityArticles.slice(0, 5);

  const sortedEntityLayers = [...entity.layers].sort(
    (a, b) => LAYER_MAP[b].order - LAYER_MAP[a].order
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs text-[#66645E] dark:text-[#9E9B93]">
        <span>Company · {entity.category}</span>
        <span className="font-mono font-medium text-[#141413] dark:text-[#F4F3EF]">
          {entity.layers.length} {entity.layers.length === 1 ? 'Layer' : 'Layers'}
        </span>
      </div>

      <h3 className="mt-2 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
        {entity.name}
      </h3>
      <p className="mt-1 text-xs text-[#787670] dark:text-[#9E9B93]">
        {entity.hqOrAffiliation} · {entity.estimatedScale}
      </p>

      <p className="mt-3 pb-4 border-b border-[#ECEAE4] dark:border-[#262522] text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
        {entity.summary}
      </p>

      {/* Multi-Layer Footprint Breakdown */}
      <div className="mt-5">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-3">
          Cross-Layer Footprint
        </p>
        <div className="space-y-3.5">
          {sortedEntityLayers.map((lid) => {
            const layer = LAYER_MAP[lid];
            const roleText =
              entity.layerRoles[lid] ||
              `Active participant in ${layer.shortName}.`;
            return (
              <div
                key={lid}
                className="pb-3 border-b border-[#F0EEE9] dark:border-[#242320] last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectLayer(lid)}
                  className="flex items-center gap-2 text-xs font-medium hover:underline cursor-pointer"
                  style={{ color: layer.accentHex }}
                >
                  <span className="font-mono">L{layer.order}</span>
                  <span>{layer.shortName}</span>
                </button>
                <p className="mt-1 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                  {roleText}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {entity.flagshipProducts.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
          <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-1.5">
            Flagship Products &amp; Systems
          </p>
          <p className="text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            {entity.flagshipProducts.join(' · ')}
          </p>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Associated PE, Financial &amp; VC Backers ({linkedInvestors.length})
        </p>
        {linkedInvestors.length === 0 ? (
          <p className="text-xs text-[#787670] dark:text-[#9E9B93]">
            Self-funded / public balance sheet or no specific backers mapped.
          </p>
        ) : (
          <div className="space-y-1.5">
            {linkedInvestors.map((inv) => (
              <button
                key={inv.id}
                type="button"
                onClick={() => onSelectInvestor(inv.id)}
                className="w-full text-left flex items-baseline justify-between gap-2 py-1 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] cursor-pointer"
              >
                <span className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF]">
                  {inv.name}
                </span>
                <span className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  {inv.investorClass} · {inv.subType.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {recentDispatches.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
          <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2.5">
            Live CapStack Wire &amp; 8-K Filings ({entityArticles.length})
          </p>
          <div className="space-y-2.5">
            {recentDispatches.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpenArticle(a)}
                className="w-full text-left group pb-2 border-b border-[#F4F2ED] dark:border-[#22211E] last:border-b-0 cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  <span className="truncate">
                    {FORMAT_LABELS[a.contentType] || a.contentType}
                    {a.series ? ` · ${a.series}` : ''}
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
    </div>
  );
}

/* ============================================================================
   SUB-COMPONENT: INVESTOR DOSSIER
   ============================================================================ */
function InvestorDossier({
  investor,
  entities,
  articles,
  onSelectLayer,
  onSelectEntity,
  onOpenArticle,
}: {
  investor: Investor | undefined;
  entities: EconomyEntity[];
  articles: CapStackArticle[];
  onSelectLayer: (id: LayerId) => void;
  onSelectEntity: (id: string) => void;
  onOpenArticle: (article: CapStackArticle) => void;
}) {
  if (!investor) return null;

  const portfolioEntities = entities.filter(
    (e) =>
      investor.portfolioIds.includes(e.id) || e.backers.includes(investor.id)
  );
  const investorArticles = getArticlesForInvestor(
    articles,
    investor.id,
    investor.name
  ).slice(0, 4);

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#9E9B93]">
        <span>
          {investor.investorClass === 'PE'
            ? 'Private Equity & Infra'
            : investor.investorClass === 'Financial'
            ? 'Financial Institution / Sovereign'
            : 'Venture Capital'}
        </span>
        <span>{investor.hq}</span>
      </div>

      <h3 className="mt-2 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
        {investor.name}
      </h3>
      <p className="mt-1 text-xs text-[#787670] dark:text-[#9E9B93]">
        {investor.subType}
      </p>

      <div className="mt-4 py-3.5 border-y border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
          Estimated AI Capital Scope
        </p>
        <p className="mt-0.5 font-mono text-sm font-semibold text-[#141413] dark:text-[#F4F3EF]">
          {investor.estimatedAiCapital}
        </p>
        <p className="mt-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
          Primary Mechanism
        </p>
        <p className="mt-0.5 text-xs text-[#52524E] dark:text-[#B5B2A8]">
          {investor.instrument}
        </p>
      </div>

      <p className="mt-4 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
        {investor.thesis}
      </p>

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Active Economy Layers
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {investor.layers.map((lid) => {
            const l = LAYER_MAP[lid];
            return (
              <button
                key={lid}
                type="button"
                onClick={() => onSelectLayer(lid)}
                className="font-medium hover:underline cursor-pointer"
                style={{ color: l.accentHex }}
              >
                L{l.order} {l.shortName}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Representative Deals &amp; Vehicles
        </p>
        <ul className="space-y-1.5 text-xs text-[#52524E] dark:text-[#B5B2A8]">
          {investor.headlineDeals.map((deal, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="font-mono text-[#787670] dark:text-[#9E9B93]">
                0{idx + 1}.
              </span>
              <span>{deal}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
        <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2">
          Highlighted Portfolio in Stack ({portfolioEntities.length})
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
          {portfolioEntities.map((ent) => (
            <button
              key={ent.id}
              type="button"
              onClick={() => onSelectEntity(ent.id)}
              className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              {ent.name}
            </button>
          ))}
        </div>
      </div>

      {investorArticles.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
          <p className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF] mb-2.5">
            Latest CapStack Research &amp; Briefings
          </p>
          <div className="space-y-2.5">
            {investorArticles.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpenArticle(a)}
                className="w-full text-left group pb-2 border-b border-[#F4F2ED] dark:border-[#22211E] last:border-b-0 cursor-pointer"
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  <span className="truncate">
                    {FORMAT_LABELS[a.contentType] || a.contentType}
                    {a.series ? ` · ${a.series}` : ''}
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
    </div>
  );
}
