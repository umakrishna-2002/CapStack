import {
  EconomyEntity,
  HORIZON_YEARS,
  HorizonYear,
  INVESTORS,
  LAYERS,
  LayerId,
} from '../data/aiEconomyData';

interface HeroMetricsStripProps {
  year: HorizonYear;
  onYearChange: (year: HorizonYear) => void;
  entities: EconomyEntity[];
  liveDispatchCount: number;
  activeLayerId: LayerId | null;
  onSelectLayer: (layerId: LayerId) => void;
}

export function HeroMetricsStrip({
  year,
  onYearChange,
  entities,
  liveDispatchCount,
  activeLayerId,
  onSelectLayer,
}: HeroMetricsStripProps) {
  const yearIndex = HORIZON_YEARS.indexOf(year);

  const totalSpendB = LAYERS.reduce(
    (sum, layer) => sum + layer.yearly[year].annualSpendB,
    0
  );

  const weightedProgress = Math.round(
    LAYERS.reduce((sum, layer) => sum + layer.yearly[year].progressPct, 0) /
      LAYERS.length
  );

  const multiLayerCount = entities.filter((e) => e.layers.length >= 2).length;
  const infraAndChipShare = Math.round(
    ((LAYERS[0].yearly[year].annualSpendB +
      LAYERS[1].yearly[year].annualSpendB) /
      totalSpendB) *
      100
  );

  return (
    <section className="border-b border-[#E4E2DC] dark:border-[#262522] bg-[#FFFFFF] dark:bg-[#141412]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Top Editorial Intro + Year Horizon Control */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#ECEAE4] dark:border-[#242320]">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
              Unified AI Economy Architecture &amp; Live CapStack Wire · 2023–2027P
            </p>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-medium tracking-tight text-[#141413] dark:text-[#F4F3EF] leading-[1.12]">
              The Four Layers of the AI Economy
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              Trace capital flows, multi-layer companies, estimated spend, and live
              institutional dispatches &amp; SEC Form 8-K filings—from silicon
              foundries and gigawatt datacenters up to enterprise applications.
            </p>
          </div>

          {/* Interactive Horizon Year Selector */}
          <div className="w-full lg:w-[380px] shrink-0 bg-[#F8F7F4] dark:bg-[#1B1A18] border border-[#E4E2DC] dark:border-[#2A2925] rounded-lg p-4">
            <div className="flex items-baseline justify-between mb-3">
              <span className="text-xs font-medium text-[#52524E] dark:text-[#B5B2A8]">
                Estimate Horizon
              </span>
              <span className="font-mono text-sm font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                {year}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={HORIZON_YEARS.length - 1}
              step={1}
              value={yearIndex}
              onChange={(e) => onYearChange(HORIZON_YEARS[Number(e.target.value)])}
              aria-label="Select estimate year horizon"
              className="w-full atlas-slider"
            />

            <div className="mt-2.5 flex items-center justify-between gap-1">
              {HORIZON_YEARS.map((y) => {
                const selected = y === year;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => onYearChange(y)}
                    className={`px-2 py-1 text-xs font-mono tabular-nums rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-[#141413] dark:bg-[#F4F3EF] text-[#F8F7F4] dark:text-[#141413] font-medium'
                        : 'text-[#66645E] dark:text-[#9E9B93] hover:text-[#141413] dark:hover:text-[#F4F3EF] hover:bg-[#ECEAE4] dark:hover:bg-[#262522]'
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4-Column Tabular KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 py-6 border-b border-[#ECEAE4] dark:border-[#242320]">
          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Est. Annual AI Spend ({year})
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              ~${totalSpendB}B
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              {infraAndChipShare}% concentrated in Chips &amp; Infra
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Avg. Stack Buildout
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {weightedProgress}%
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              Hardware leads · Applications ramping
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Multi-Layer Entities
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {multiLayerCount}
              <span className="text-base font-normal text-[#787670] dark:text-[#8F8C84]">
                /{entities.length}
              </span>
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              Companies &amp; leaders spanning 2–4 layers
            </p>
          </div>

          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              Live Wire &amp; Backers
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
              {liveDispatchCount > 0 ? liveDispatchCount : INVESTORS.length}
            </p>
            <p className="mt-1 text-xs text-[#787670] dark:text-[#8F8C84]">
              {liveDispatchCount > 0
                ? `Live RSS & 8-Ks · ${INVESTORS.length} PE/FI/VC mapped`
                : 'PE Funds · Investment Banks · VC'}
            </p>
          </div>
        </div>

        {/* Dynamic Spend Share Bar across the 4 Layers */}
        <div className="pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-[#52524E] dark:text-[#B5B2A8]">
              Estimated Annual Spend Allocation by Layer ({year})
            </span>
            <span className="text-xs text-[#787670] dark:text-[#8F8C84]">
              Click any segment to inspect layer economics
            </span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-sm bg-[#ECEAE4] dark:bg-[#262522]">
            {LAYERS.map((layer) => {
              const spend = layer.yearly[year].annualSpendB;
              const pct = (spend / totalSpendB) * 100;
              const isSelected = activeLayerId === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: layer.accentHex,
                    opacity: activeLayerId && !isSelected ? 0.45 : 0.9,
                  }}
                  title={`${layer.shortName}: ~$${spend}B (${Math.round(pct)}%)`}
                  className="h-full transition-opacity duration-200 hover:opacity-100 cursor-pointer border-r border-[#FFFFFF]/60 dark:border-[#141412]/60 last:border-r-0 focus-visible:outline-none"
                />
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {LAYERS.map((layer) => {
              const spend = layer.yearly[year].annualSpendB;
              const pct = Math.round((spend / totalSpendB) * 100);
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  className="text-left group flex items-baseline justify-between gap-2 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm"
                >
                  <span className="text-xs text-[#52524E] dark:text-[#B5B2A8] group-hover:text-[#141413] dark:group-hover:text-[#F4F3EF] truncate">
                    <span
                      className="inline-block w-2 h-2 rounded-[2px] mr-1.5 align-middle"
                      style={{ backgroundColor: layer.accentHex }}
                      aria-hidden="true"
                    />
                    L{layer.order} {layer.shortName}
                  </span>
                  <span className="font-mono text-xs font-medium text-[#141413] dark:text-[#F4F3EF] tabular-nums shrink-0">
                    ${spend}B · {pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
