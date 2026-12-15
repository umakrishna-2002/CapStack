import { useState } from 'react';
import { ArrowDown, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  DEPARTMENT_WORKFLOWS,
  LAYER_MAP,
  LayerId,
  WorkdayBlock,
} from '../data/aiEconomyData';

interface DailyOperationsAtlasProps {
  onInspectLayerInStack: (layerId: LayerId) => void;
}

export function DailyOperationsAtlas({
  onInspectLayerInStack,
}: DailyOperationsAtlasProps) {
  const [activeDeptId, setActiveDeptId] = useState<string>(
    DEPARTMENT_WORKFLOWS[0].id
  );
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const dept =
    DEPARTMENT_WORKFLOWS.find((d) => d.id === activeDeptId) ??
    DEPARTMENT_WORKFLOWS[0];

  const renderWorkdayBar = (title: string, blocks: WorkdayBlock[]) => {
    const total = blocks.reduce((acc, b) => acc + b.hours, 0);
    const kindColors: Record<WorkdayBlock['kind'], string> = {
      manual: '#C9C5BA',
      'ai-assisted': '#1D4ED8',
      strategic: '#166534',
    };

    return (
      <div>
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-medium text-[#141413] dark:text-[#F4F3EF]">
            {title}
          </span>
          <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] tabular-nums">
            {total.toFixed(1)} hrs / day
          </span>
        </div>

        <div className="flex h-8 w-full overflow-hidden rounded-md border border-[#E4E2DC] dark:border-[#2E2D29]">
          {blocks.map((block, idx) => {
            const widthPct = (block.hours / total) * 100;
            const bg = kindColors[block.kind];
            const textColor = block.kind === 'manual' ? '#141413' : '#F8F7F4';
            return (
              <div
                key={idx}
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: bg,
                  color: textColor,
                }}
                title={`${block.label}: ${block.hours} hrs`}
                className="h-full flex items-center justify-center px-1.5 border-r border-[#FFFFFF]/40 dark:border-[#141412]/40 last:border-r-0 overflow-hidden"
              >
                {widthPct >= 14 && (
                  <span className="font-mono text-[11px] font-medium tabular-nums truncate">
                    {block.hours.toFixed(1)}h
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5">
          {blocks.map((block, idx) => (
            <div
              key={idx}
              className="flex items-baseline justify-between gap-2 text-xs"
            >
              <span className="text-[#52524E] dark:text-[#B5B2A8] truncate">
                <span
                  className="inline-block w-2 h-2 rounded-[2px] mr-1.5 align-middle"
                  style={{ backgroundColor: kindColors[block.kind] }}
                  aria-hidden="true"
                />
                {block.label}
              </span>
              <span className="font-mono text-[#141413] dark:text-[#F4F3EF] tabular-nums shrink-0">
                {block.hours.toFixed(1)}h
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const manualBefore = dept.workdayBefore
    .filter((b) => b.kind === 'manual')
    .reduce((s, b) => s + b.hours, 0);
  const manualAfter = dept.workdayAfter
    .filter((b) => b.kind === 'manual')
    .reduce((s, b) => s + b.hours, 0);
  const strategicBefore = dept.workdayBefore
    .filter((b) => b.kind === 'strategic')
    .reduce((s, b) => s + b.hours, 0);
  const strategicAfter = dept.workdayAfter
    .filter((b) => b.kind === 'strategic')
    .reduce((s, b) => s + b.hours, 0);

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-[#66645E] dark:text-[#9E9B93]">
            Enterprise Operations · How the 4-Layer Stack Powers Daily Work
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            How Companies Use AI Day-to-Day
          </h2>
          <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
            Every enterprise prompt or autonomous agent action travels down through
            all four layers of the AI economy in milliseconds. Select a corporate
            function below to inspect the live task-to-silicon execution path,
            workday hour reallocation, and real-world deployments.
          </p>
        </div>

        <span className="font-mono text-xs text-[#66645E] dark:text-[#9E9B93] shrink-0">
          {dept.adoptionRate}
        </span>
      </div>

      {/* Department Selector Tabs */}
      <div
        role="tablist"
        aria-label="Corporate functions"
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#ECEAE4] dark:bg-[#1D1C1A] rounded-lg"
      >
        {DEPARTMENT_WORKFLOWS.map((d) => {
          const isActive = d.id === dept.id;
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveDeptId(d.id);
                setActiveStepIndex(0);
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#FFFFFF] dark:bg-[#2B2A27] text-[#141413] dark:text-[#F4F3EF] shadow-xs'
                  : 'text-[#52524E] dark:text-[#A8A59C] hover:text-[#141413] dark:hover:text-[#F4F3EF]'
              }`}
            >
              {d.shortName}
            </button>
          );
        })}
      </div>

      {/* Primary Visual Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-7 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
          <div className="pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              {dept.name} · Representative Daily Workflow
            </p>
            <h3 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[#141413] dark:text-[#F4F3EF]">
              {dept.dailyTaskTitle}
            </h3>
            <p className="mt-2 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              {dept.taskSummary}
            </p>
            <p className="mt-3 text-xs text-[#66645E] dark:text-[#9E9B93]">
              <strong className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                Common Tools:
              </strong>{' '}
              {dept.primaryTools.join(' · ')}
            </p>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF]">
                End-to-End Execution Path Across the 4 Layers
              </span>
              <span className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
                Click any step to inspect details
              </span>
            </div>

            <div className="space-y-2.5">
              {dept.stackExecution.map((step, idx) => {
                const layer = LAYER_MAP[step.layerId];
                const isFocused = activeStepIndex === idx;
                return (
                  <div key={step.layerId}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveStepIndex(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveStepIndex(idx);
                        }
                      }}
                      className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                        isFocused
                          ? 'bg-[#F8F7F4] dark:bg-[#1E1D1B] border-[#141413] dark:border-[#F4F3EF]'
                          : 'bg-[#FFFFFF] dark:bg-[#151513] border-[#E4E2DC] dark:border-[#2A2925] hover:border-[#B5B2A8] dark:hover:border-[#52524E]'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className="font-mono font-semibold"
                            style={{ color: layer.accentHex }}
                          >
                            L{layer.order} {layer.shortName}
                          </span>
                          <span aria-hidden="true" className="text-[#A8A59C]">
                            ·
                          </span>
                          <span className="font-medium text-[#141413] dark:text-[#F4F3EF]">
                            {step.actor}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectLayerInStack(step.layerId);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          <span>View Layer</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="mt-1.5 text-sm font-medium text-[#141413] dark:text-[#F4F3EF]">
                        {step.action}
                      </p>
                      <p className="mt-1 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                        {step.detail}
                      </p>
                    </div>

                    {idx < dept.stackExecution.length - 1 && (
                      <div className="flex justify-center py-0.5 text-[#A8A59C] dark:text-[#52524E]">
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-[#ECEAE4] dark:border-[#262522] flex items-start gap-2.5">
              <CheckCircle2
                className="w-4 h-4 text-[#166534] dark:text-[#4ADE80] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs leading-relaxed">
                <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  Human Verification Checkpoint:{' '}
                </span>
                <span className="text-[#52524E] dark:text-[#B5B2A8]">
                  {dept.humanCheckpoint}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Workday Shift & Quantitative Benchmarks */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
            <div className="pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
              <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
                Daily 8-Hour Workday Reallocation
              </h3>
              <p className="mt-1 text-xs text-[#52524E] dark:text-[#B5B2A8]">
                Illustrative shift in how a specialist in {dept.shortName} spends an
                8-hour workday before vs. after production AI adoption.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-[#52524E] dark:text-[#B5B2A8]">
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#C9C5BA] mr-1.5 align-middle" />
                Manual Routine
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#1D4ED8] mr-1.5 align-middle" />
                AI-Assisted &amp; Review
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-[2px] bg-[#166534] mr-1.5 align-middle" />
                High-Leverage Strategy
              </span>
            </div>

            <div className="mt-5 space-y-6">
              {renderWorkdayBar('Traditional Workday (Pre-AI)', dept.workdayBefore)}
              {renderWorkdayBar(
                'AI-Augmented Workday (2025–2026)',
                dept.workdayAfter
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#ECEAE4] dark:border-[#262522] grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  Manual Routine Reduced
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                  -{(manualBefore - manualAfter).toFixed(1)} hrs/day
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
                  Strategic Focus Gained
                </p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#166534] dark:text-[#4ADE80] tabular-nums">
                  +{(strategicAfter - strategicBefore).toFixed(1)} hrs/day
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
            <h3 className="text-sm font-semibold text-[#141413] dark:text-[#F4F3EF] pb-3 border-b border-[#ECEAE4] dark:border-[#262522]">
              Measured Operational Impact
            </h3>
            <dl className="divide-y divide-[#F0EEE9] dark:divide-[#242320]">
              {dept.metrics.map((m, idx) => (
                <div key={idx} className="py-3.5 first:pt-3 last:pb-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-xs font-medium text-[#52524E] dark:text-[#B5B2A8]">
                      {m.label}
                    </dt>
                    <dd className="font-mono text-base font-semibold text-[#141413] dark:text-[#F4F3EF] tabular-nums">
                      {m.value}
                    </dd>
                  </div>
                  <p className="mt-1 text-xs text-[#787670] dark:text-[#9E9B93]">
                    {m.context}
                  </p>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Real-World Corporate Deployments Strip */}
      <div className="bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
          <h3 className="font-serif text-xl font-medium text-[#141413] dark:text-[#F4F3EF]">
            Production Corporate Examples · {dept.name}
          </h3>
          <span className="text-xs text-[#787670] dark:text-[#9E9B93]">
            Documented public enterprise rollouts (2024–2025)
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#ECEAE4] dark:divide-[#262522]">
          {dept.deployments.map((item, idx) => (
            <div
              key={idx}
              className={`${idx > 0 ? 'pt-5 md:pt-0 md:pl-6' : ''}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-base font-semibold text-[#141413] dark:text-[#F4F3EF]">
                  {item.company}
                </h4>
                <span className="text-xs text-[#787670] dark:text-[#9E9B93]">
                  {item.industry}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                {item.useCase}
              </p>
              <p className="mt-2 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
                {item.measuredOutcome}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
