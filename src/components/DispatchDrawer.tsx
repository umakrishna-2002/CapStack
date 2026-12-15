import { useEffect } from 'react';
import { Bookmark, ExternalLink, Layers, X } from 'lucide-react';
import {
  CAPSTACK_LAYER_META,
  CapStackArticle,
  FORMAT_LABELS,
  findAtlasTargetForFirm,
  formatDispatchDate,
  safeExternalUrl,
} from '../lib/capstack';
import { LayerId } from '../data/aiEconomyData';

interface DispatchDrawerProps {
  article: CapStackArticle | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onTraceEntityInStack: (entityId: string) => void;
  onTraceInvestorInStack: (investorId: string) => void;
  onTraceLayerInStack: (layerId: LayerId) => void;
}

export function DispatchDrawer({
  article,
  isSaved,
  onClose,
  onToggleSave,
  onTraceEntityInStack,
  onTraceInvestorInStack,
  onTraceLayerInStack,
}: DispatchDrawerProps) {
  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  const primaryMeta =
    CAPSTACK_LAYER_META[article.primaryLayer] ?? CAPSTACK_LAYER_META.capital;
  const atlasTarget = findAtlasTargetForFirm(article.firm);
  const href = safeExternalUrl(article.url);

  const handleTrace = () => {
    if (atlasTarget?.kind === 'entity') {
      onTraceEntityInStack(atlasTarget.id);
      onClose();
      return;
    }
    if (atlasTarget?.kind === 'investor') {
      onTraceInvestorInStack(atlasTarget.id);
      onClose();
      return;
    }
    if (primaryMeta.atlasLayerId) {
      onTraceLayerInStack(primaryMeta.atlasLayerId);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/55 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-drawer-title"
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#171715] h-full border-l border-[#E4E2DC] dark:border-[#2A2925] flex flex-col">
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-[#E4E2DC] dark:border-[#262522] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span
              className="font-mono font-semibold shrink-0"
              style={{ color: primaryMeta.color }}
            >
              {primaryMeta.shortLabel}
            </span>
            <span aria-hidden="true" className="text-[#A8A59C]">
              ·
            </span>
            <span className="font-medium text-[#141413] dark:text-[#F4F3EF] truncate">
              {article.firm}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch drawer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#52524E] dark:text-[#B5B2A8] hover:text-[#141413] dark:hover:text-[#F4F3EF] border border-[#E4E2DC] dark:border-[#2E2D29] rounded-md cursor-pointer shrink-0"
          >
            <span>Close</span>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
            {FORMAT_LABELS[article.contentType] || article.contentType}
            {article.series ? ` · ${article.series}` : ''}
            {' · '}
            <span className="font-mono tabular-nums">
              {formatDispatchDate(article.publishedAt)}
            </span>
          </p>

          <h2
            id="dispatch-drawer-title"
            className="mt-2.5 font-serif text-2xl font-medium text-[#141413] dark:text-[#F4F3EF] leading-snug"
          >
            {article.title}
          </h2>

          {/* Layer tags */}
          <div className="mt-4 py-3 border-y border-[#ECEAE4] dark:border-[#262522] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="text-[#787670] dark:text-[#9E9B93]">
              Mapped Layers:
            </span>
            {article.layers.map((tag, idx) => {
              const meta = CAPSTACK_LAYER_META[tag];
              return (
                <span key={tag}>
                  {idx > 0 && (
                    <span className="text-[#C9C5BA] dark:text-[#44433E] mr-3" aria-hidden="true">
                      /
                    </span>
                  )}
                  {meta.atlasLayerId ? (
                    <button
                      type="button"
                      onClick={() => {
                        onTraceLayerInStack(meta.atlasLayerId!);
                        onClose();
                      }}
                      style={{ color: meta.color }}
                      className="font-medium hover:underline cursor-pointer"
                    >
                      {meta.label}
                    </button>
                  ) : (
                    <span
                      className="font-medium text-[#141413] dark:text-[#F4F3EF]"
                    >
                      {meta.label}
                    </span>
                  )}
                </span>
              );
            })}
          </div>

          <p className="mt-5 text-sm sm:text-[15px] text-[#3B3A37] dark:text-[#D6D3CB] leading-relaxed">
            {article.summary ||
              'No summary excerpt provided in feed. Open the original primary source below to read the full dispatch.'}
          </p>

          {article.firmType && (
            <dl className="mt-6 pt-4 border-t border-[#ECEAE4] dark:border-[#262522] grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-[#787670] dark:text-[#9E9B93]">
                  Organization
                </dt>
                <dd className="mt-0.5 font-medium text-[#141413] dark:text-[#F4F3EF]">
                  {article.firm}
                </dd>
              </div>
              <div>
                <dt className="text-[#787670] dark:text-[#9E9B93]">
                  Sector Classification
                </dt>
                <dd className="mt-0.5 font-medium text-[#141413] dark:text-[#F4F3EF]">
                  {article.firmType}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E4E2DC] dark:border-[#262522] bg-[#F8F7F4] dark:bg-[#131311] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(article.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#141413] dark:bg-[#F4F3EF] text-[#F8F7F4] dark:text-[#141413] border-[#141413] dark:border-[#F4F3EF]'
                  : 'bg-[#FFFFFF] dark:bg-[#1B1A18] text-[#141413] dark:text-[#F4F3EF] border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            {(atlasTarget || primaryMeta.atlasLayerId) && (
              <button
                type="button"
                onClick={handleTrace}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#141413] dark:text-[#F4F3EF] bg-[#FFFFFF] dark:bg-[#1B1A18] border border-[#E4E2DC] dark:border-[#2E2D29] hover:border-[#141413] dark:hover:border-[#9E9B93] rounded-md transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Trace in Stack</span>
              </button>
            )}
          </div>

          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#F8F7F4] dark:text-[#141413] bg-[#141413] dark:bg-[#F4F3EF] hover:bg-[#2B2A28] dark:hover:bg-[#E4E2DC] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>Read Original</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
