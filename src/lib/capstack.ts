import { LayerId } from '../data/aiEconomyData';

export type CapStackTab =
  | 'home'
  | 'all'
  | 'capital'
  | 'chips'
  | 'infra'
  | 'software'
  | 'apps'
  | 'filings'
  | 'saved';

export type CapStackLayerTag = 'capital' | 'chips' | 'infra' | 'software' | 'apps';

export interface RawCapStackArticle {
  id: string;
  firm: string;
  firmType?: string;
  category?: string;
  series?: string;
  sourceId?: string;
  contentType: string;
  title: string;
  url: string;
  publishedAt?: string;
  summary?: string;
  aiLayers?: string[];
  isAiRelated?: boolean;
}

export interface CapStackArticle extends RawCapStackArticle {
  layers: CapStackLayerTag[];
  primaryLayer: CapStackLayerTag;
}

export interface CapStackSourceStatus {
  sourceId: string;
  firm: string;
  series: string;
  kind: 'rss' | 'html' | 'sec_edgar';
  category: string;
  status: 'ok' | 'error' | 'pending';
  itemCount: number;
  retainedCount?: number;
  officialPageUrl?: string;
  lastFetchedAt: string | null;
  error?: string;
}

export interface CapStackFeedResponse {
  generatedAt: string | null;
  engineMode: 'capstack-local-engine' | 'self-hosted-live' | 'hybrid-live';
  items: CapStackArticle[];
  sources: CapStackSourceStatus[];
}

export const FORMAT_LABELS: Record<string, string> = {
  briefing: 'Briefing',
  article: 'Article',
  podcast: 'Podcast',
  press: 'Press Release',
  filing: 'SEC 8-K Filing',
};

export const CAPSTACK_LAYER_META: Record<
  CapStackLayerTag,
  { label: string; shortLabel: string; color: string; atlasLayerId?: LayerId }
> = {
  capital: {
    label: 'Capital & Research',
    shortLabel: 'Capital',
    color: '#141413',
  },
  chips: {
    label: 'L1 · Chips & Silicon',
    shortLabel: 'L1 Chips',
    color: '#9F1239',
    atlasLayerId: 'chip',
  },
  infra: {
    label: 'L2 · Infra & Power',
    shortLabel: 'L2 Infra',
    color: '#B45309',
    atlasLayerId: 'infrastructure',
  },
  software: {
    label: 'L3 · Software & Models',
    shortLabel: 'L3 Software',
    color: '#1D4ED8',
    atlasLayerId: 'software',
  },
  apps: {
    label: 'L4 · Applications',
    shortLabel: 'L4 Apps',
    color: '#166534',
    atlasLayerId: 'application',
  },
};

export const ATLAS_LAYER_TO_CAPSTACK: Record<LayerId, CapStackLayerTag> = {
  chip: 'chips',
  infrastructure: 'infra',
  software: 'software',
  application: 'apps',
};

const CAPITAL_TYPES = new Set([
  'Asset Manager',
  'Investment Bank',
  'Private Equity',
  'Venture Capital',
]);

const AI_LAYER_TO_TAG: Record<string, CapStackLayerTag> = {
  'Chip Development': 'chips',
  Datacenters: 'infra',
  Power: 'infra',
  Compute: 'software',
};

const CATEGORY_TO_TAG: Record<string, CapStackLayerTag> = {
  financial: 'capital',
  chip_builders: 'chips',
  infrastructure: 'infra',
  cloud_labs: 'software',
  applications: 'apps',
};

export function classifyCapStackLayers(item: RawCapStackArticle): CapStackLayerTag[] {
  const layers: CapStackLayerTag[] = [];
  const add = (tag?: CapStackLayerTag) => {
    if (tag && !layers.includes(tag)) layers.push(tag);
  };

  if (item.firmType && CAPITAL_TYPES.has(item.firmType)) add('capital');
  else if (item.firmType === 'Chip & Infra Builders') add('chips');
  else if (item.firmType === 'Infrastructure & Datacenters') add('infra');
  else if (item.firmType === 'Cloud & AI Labs') add('software');
  else if (item.firmType === 'Applications') add('apps');
  else if (item.category && CATEGORY_TO_TAG[item.category]) {
    add(CATEGORY_TO_TAG[item.category]);
  }

  if (Array.isArray(item.aiLayers)) {
    for (const raw of item.aiLayers) {
      add(AI_LAYER_TO_TAG[raw]);
    }
  }

  return layers.length > 0 ? layers : ['capital'];
}

export interface RawSyncSourceStatus {
  id: string;
  firm: string;
  series: string;
  type: 'rss' | 'html' | 'sec_json' | string;
  url?: string;
  officialPageUrl?: string;
  status: 'ok' | 'error' | 'pending' | string;
  itemCount?: number;
  retainedCount?: number;
  error?: string | null;
}

export function normalizeRawSyncSources(
  rawSources: RawSyncSourceStatus[] | undefined,
  generatedAt: string | null
): CapStackSourceStatus[] {
  if (!Array.isArray(rawSources)) return [];
  return rawSources.map((src) => ({
    sourceId: src.id,
    firm: src.firm,
    series: src.series,
    kind:
      src.type === 'sec_json' || src.type === 'sec_edgar'
        ? 'sec_edgar'
        : src.type === 'html'
          ? 'html'
          : 'rss',
    category: src.type,
    status:
      src.status === 'ok' || src.status === 'error' ? src.status : 'pending',
    itemCount: typeof src.itemCount === 'number' ? src.itemCount : 0,
    retainedCount: typeof src.retainedCount === 'number' ? src.retainedCount : 0,
    officialPageUrl: src.officialPageUrl || src.url,
    lastFetchedAt: generatedAt,
    ...(src.error ? { error: String(src.error) } : {}),
  }));
}

export function normalizeCapStackFeed(raw: {
  generatedAt?: string | null;
  engineMode?: 'capstack-local-engine' | 'self-hosted-live' | 'hybrid-live';
  items?: RawCapStackArticle[];
  sources?: CapStackSourceStatus[];
  sourceStatus?: RawSyncSourceStatus[];
}): CapStackFeedResponse {
  const generatedAt = raw.generatedAt ?? null;
  const items: CapStackArticle[] = (raw.items || []).map((item) => {
    const layers = classifyCapStackLayers(item);
    return {
      ...item,
      layers,
      primaryLayer: layers[0] || 'capital',
    };
  });

  items.sort((a, b) => sortByPublishedDesc(a, b));
  const sources =
    Array.isArray(raw.sources) && raw.sources.length > 0
      ? raw.sources
      : normalizeRawSyncSources(raw.sourceStatus, generatedAt);

  return {
    generatedAt,
    engineMode: raw.engineMode ?? 'capstack-local-engine',
    items,
    sources,
  };
}

export function parseTimestamp(iso?: string): number | null {
  if (!iso) return null;
  const ts = new Date(iso).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export function sortByPublishedDesc(
  a: { publishedAt?: string },
  b: { publishedAt?: string }
): number {
  const ta = parseTimestamp(a.publishedAt);
  const tb = parseTimestamp(b.publishedAt);
  if (ta === null && tb === null) return 0;
  if (ta === null) return 1;
  if (tb === null) return -1;
  return tb - ta;
}

export function formatDispatchDate(iso?: string): string {
  const ts = parseTimestamp(iso);
  if (ts === null) return '—';
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function safeExternalUrl(rawUrl?: string): string {
  if (!rawUrl) return '#';
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.href
      : '#';
  } catch {
    return '#';
  }
}

// Explicit mapping from Atlas entity IDs -> CapStack firm names
const ENTITY_ID_TO_CAPSTACK_FIRMS: Record<string, string[]> = {
  alphabet: ['Google', 'Google Cloud', 'Google DeepMind'],
  amazon: ['AWS'],
  microsoft: ['Microsoft', 'Microsoft Azure', 'GitHub'],
  nvidia: ['NVIDIA'],
  meta: ['Meta'],
  openai: ['OpenAI'],
  oracle: ['Oracle'],
  amd: ['AMD'],
  broadcom: ['Broadcom'],
  arm: ['Arm'],
  micron: ['Micron Technology'],
  marvell: ['Marvell Technology'],
  intel: ['Intel'],
  'equinix-dlr': ['Equinix', 'Digital Realty'],
  vertiv: ['Vertiv'],
  'constellation-vistra': ['Constellation Energy'],
  databricks: ['Databricks'],
  huggingface: ['Hugging Face'],
  palantir: ['Palantir'],
  salesforce: ['Salesforce'],
};

// Explicit mapping from Atlas investor IDs -> CapStack firm names
const INVESTOR_ID_TO_CAPSTACK_FIRMS: Record<string, string[]> = {
  'morgan-stanley': ['Morgan Stanley'],
  jpmorgan: ['J.P. Morgan'],
  'blackrock-gip': ['BlackRock'],
  blackstone: ['Blackstone'],
  fidelity: ['Fidelity'],
  goldman: ['Goldman Sachs'],
  apollo: ['Apollo Global'],
  kkr: ['KKR'],
  'blue-owl': ['Blue Owl Capital'],
  brookfield: ['Brookfield'],
  sequoia: ['Sequoia Capital'],
  a16z: ['Andreessen Horowitz'],
};

// Reverse lookup from CapStack firm name -> Atlas target (entity or investor)
export function findAtlasTargetForFirm(
  firm: string
): { kind: 'entity' | 'investor'; id: string } | null {
  for (const [entityId, firms] of Object.entries(ENTITY_ID_TO_CAPSTACK_FIRMS)) {
    if (firms.includes(firm)) {
      return { kind: 'entity', id: entityId };
    }
  }
  for (const [investorId, firms] of Object.entries(INVESTOR_ID_TO_CAPSTACK_FIRMS)) {
    if (firms.includes(firm)) {
      return { kind: 'investor', id: investorId };
    }
  }
  return null;
}

export function getArticlesForEntity(
  articles: CapStackArticle[],
  entityId: string,
  entityName: string
): CapStackArticle[] {
  const mappedFirms = ENTITY_ID_TO_CAPSTACK_FIRMS[entityId];
  const lowerName = entityName.toLowerCase();
  return articles.filter((a) => {
    if (mappedFirms && mappedFirms.includes(a.firm)) return true;
    const firmLower = a.firm.toLowerCase();
    return firmLower === lowerName || lowerName.includes(firmLower);
  });
}

export function getArticlesForInvestor(
  articles: CapStackArticle[],
  investorId: string,
  investorName: string
): CapStackArticle[] {
  const mappedFirms = INVESTOR_ID_TO_CAPSTACK_FIRMS[investorId];
  const lowerName = investorName.toLowerCase();
  return articles.filter((a) => {
    if (mappedFirms && mappedFirms.includes(a.firm)) return true;
    const firmLower = a.firm.toLowerCase();
    return firmLower === lowerName || lowerName.includes(firmLower);
  });
}

export function getArticlesForAtlasLayer(
  articles: CapStackArticle[],
  layerId: LayerId
): CapStackArticle[] {
  const tag = ATLAS_LAYER_TO_CAPSTACK[layerId];
  return articles.filter((a) => a.layers.includes(tag));
}
