import { useCallback, useEffect, useState } from 'react';
import {
  HorizonYear,
  INITIAL_ENTITIES,
  LayerId,
} from './data/aiEconomyData';
import {
  CapStackArticle,
  CapStackSourceStatus,
  CapStackTab,
  normalizeCapStackFeed,
} from './lib/capstack';
import { ActiveSection, TopBar } from './components/TopBar';
import { HeroMetricsStrip } from './components/HeroMetricsStrip';
import { InspectorTarget, StackExplorer } from './components/StackExplorer';
import { LiveWireHub } from './components/LiveWireHub';
import { CapitalLandscape } from './components/CapitalLandscape';
import { DailyOperationsAtlas } from './components/DailyOperationsAtlas';
import { DispatchDrawer } from './components/DispatchDrawer';
import { EditorialFooter } from './components/EditorialFooter';
import {
  SignalsAndProjects,
  XbrlCapexPayload,
} from './components/SignalsAndProjects';

const STORAGE_SAVED_KEY = 'ai_wire_saved_v1';
const STORAGE_THEME_KEY = 'ai_wire_theme_v1';

function isJsonResponse(res: Response | null): boolean {
  if (!res || !res.ok) return false;
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  return contentType.includes('json');
}

function staticDataUrl(fileName: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}data/${fileName}`;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('stack');
  const [year, setYear] = useState<HorizonYear>('2026E');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Fallback to light
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Read-only CapStack feed & SEC EDGAR XBRL CapEx state
  const [articles, setArticles] = useState<CapStackArticle[]>([]);
  const [sources, setSources] = useState<CapStackSourceStatus[]>([]);
  const [capexData, setCapexData] = useState<XbrlCapexPayload | null>(null);
  const [feedGeneratedAt, setFeedGeneratedAt] = useState<string | null>(null);
  const [feedLoading, setFeedLoading] = useState<boolean>(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [wireInitialTab, setWireInitialTab] = useState<CapStackTab>('home');
  const [activeArticle, setActiveArticle] = useState<CapStackArticle | null>(
    null
  );

  // Client-only reading bookmarks (matching CapStack's static reader UX)
  const [savedIds, setSavedIds] = useState<Set<string>>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_SAVED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  });

  const [inspector, setInspector] = useState<InspectorTarget>({
    kind: 'layer',
    id: 'infrastructure',
  });
  const [capitalLayerFilter, setCapitalLayerFilter] = useState<LayerId | 'all'>(
    'all'
  );
  const [pendingScroll, setPendingScroll] = useState<{
    selector: string;
    fallbackSelector?: string;
    block?: ScrollLogicalPosition;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    if (!pendingScroll) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const target =
          document.querySelector(pendingScroll.selector) ??
          (pendingScroll.fallbackSelector
            ? document.querySelector(pendingScroll.fallbackSelector)
            : null);
        if (target) {
          target.scrollIntoView({
            behavior: 'smooth',
            block: pendingScroll.block ?? 'start',
          });
        }
        setPendingScroll(null);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [pendingScroll, activeSection]);

  const loadUnifiedFeed = useCallback(async () => {
    setFeedLoading(true);
    setFeedError(null);
    try {
      const [articlesRes, statusRes, capexRes] = await Promise.all([
        fetch(staticDataUrl('articles.json'), { cache: 'no-store' }),
        fetch(staticDataUrl('sync-status.json'), { cache: 'no-store' }).catch(
          () => null
        ),
        fetch(staticDataUrl('capex-metrics.json'), { cache: 'no-store' }).catch(
          () => null
        ),
      ]);

      if (!isJsonResponse(articlesRes)) {
        throw new Error(`HTTP ${articlesRes.status}`);
      }

      const articlesJson = await articlesRes.json();
      const statusJson =
        statusRes && isJsonResponse(statusRes) ? await statusRes.json() : null;

      const normalized = normalizeCapStackFeed({
        generatedAt:
          articlesJson.generatedAt ?? statusJson?.generatedAt ?? null,
        engineMode: 'capstack-local-engine',
        items: articlesJson.items,
        sourceStatus: statusJson?.sourceStatus ?? articlesJson.sourceStatus,
      });

      setArticles(normalized.items);
      setSources(normalized.sources);
      setFeedGeneratedAt(normalized.generatedAt);

      if (capexRes && isJsonResponse(capexRes)) {
        const capexJson = (await capexRes.json()) as XbrlCapexPayload;
        setCapexData(capexJson);
      }
    } catch (err) {
      setFeedError(
        err instanceof Error
          ? err.message
          : 'Unable to load CapStack data snapshots'
      );
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUnifiedFeed();
  }, [loadUnifiedFeed]);

  const handleToggleSave = (articleId: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(articleId)) next.delete(articleId);
      else next.add(articleId);
      try {
        window.localStorage.setItem(
          STORAGE_SAVED_KEY,
          JSON.stringify([...next])
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const requestScrollTo = (
    selector: string,
    block: ScrollLogicalPosition = 'start',
    fallbackSelector?: string
  ) => {
    setPendingScroll({
      selector,
      fallbackSelector,
      block,
      nonce: Date.now() + Math.random(),
    });
  };

  const handleJumpToCapital = (layerId?: LayerId) => {
    setCapitalLayerFilter(layerId ?? 'all');
    setActiveSection('capital');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToWire = (tab: CapStackTab) => {
    setWireInitialTab(tab);
    setActiveSection('wire');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectInvestorInStack = (investorId: string) => {
    setInspector({ kind: 'investor', id: investorId });
    setActiveSection('stack');
    requestScrollTo('#stack-workspace', 'start');
  };

  const handleInspectEntityInStack = (entityId: string) => {
    setInspector({ kind: 'entity', id: entityId });
    setActiveSection('stack');
    requestScrollTo(
      `[data-entity-id="${CSS.escape(entityId)}"]`,
      'center',
      '#stack-workspace'
    );
  };

  const handleInspectLayerInStack = (layerId: LayerId) => {
    setInspector({ kind: 'layer', id: layerId });
    setActiveSection('stack');
    requestScrollTo(`#stack-layer-${layerId}`, 'start', '#stack-workspace');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] dark:bg-[#0E0E0D] text-[#141413] dark:text-[#F4F3EF]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
      />

      <main className="flex-1 pt-[100px] md:pt-16">
        {activeSection === 'stack' && (
          <HeroMetricsStrip
            year={year}
            onYearChange={setYear}
            entities={INITIAL_ENTITIES}
            liveDispatchCount={articles.length}
            activeLayerId={inspector.kind === 'layer' ? inspector.id : null}
            onSelectLayer={handleInspectLayerInStack}
          />
        )}

        {activeSection === 'stack' && (
          <StackExplorer
            year={year}
            entities={INITIAL_ENTITIES}
            articles={articles}
            inspector={inspector}
            theme={theme}
            onSelectInspector={setInspector}
            onJumpToCapital={handleJumpToCapital}
            onJumpToWire={handleJumpToWire}
            onOpenArticle={setActiveArticle}
          />
        )}

        {activeSection === 'wire' && (
          <LiveWireHub
            key={wireInitialTab}
            articles={articles}
            sources={sources}
            generatedAt={feedGeneratedAt}
            loading={feedLoading}
            error={feedError}
            initialTab={wireInitialTab}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onReloadFeed={() => void loadUnifiedFeed()}
            onOpenArticle={setActiveArticle}
            onTraceEntityInStack={handleInspectEntityInStack}
            onTraceInvestorInStack={handleInspectInvestorInStack}
            onTraceLayerInStack={handleInspectLayerInStack}
          />
        )}

        {activeSection === 'signals' && (
          <SignalsAndProjects
            year={year}
            articles={articles}
            capexData={capexData}
            onOpenArticle={setActiveArticle}
            onInspectEntityInStack={handleInspectEntityInStack}
            onInspectInvestorInStack={handleInspectInvestorInStack}
            onInspectLayerInStack={handleInspectLayerInStack}
            onJumpToWire={handleJumpToWire}
          />
        )}

        {activeSection === 'capital' && (
          <CapitalLandscape
            key={capitalLayerFilter}
            year={year}
            initialLayerFilter={capitalLayerFilter}
            entities={INITIAL_ENTITIES}
            articles={articles}
            theme={theme}
            onInspectInvestorInStack={handleInspectInvestorInStack}
            onInspectEntityInStack={handleInspectEntityInStack}
            onOpenArticle={setActiveArticle}
          />
        )}

        {activeSection === 'operations' && (
          <DailyOperationsAtlas
            onInspectLayerInStack={handleInspectLayerInStack}
          />
        )}
      </main>

      <EditorialFooter
        year={year}
        articles={articles}
        sourceCount={sources.length}
        generatedAt={feedGeneratedAt}
        onSelectLayer={handleInspectLayerInStack}
        onSelectSection={setActiveSection}
        onJumpToWire={handleJumpToWire}
      />

      <DispatchDrawer
        article={activeArticle}
        isSaved={activeArticle ? savedIds.has(activeArticle.id) : false}
        onClose={() => setActiveArticle(null)}
        onToggleSave={handleToggleSave}
        onTraceEntityInStack={handleInspectEntityInStack}
        onTraceInvestorInStack={handleInspectInvestorInStack}
        onTraceLayerInStack={handleInspectLayerInStack}
      />
    </div>
  );
}
