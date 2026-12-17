import { useState } from 'react';
import { ArrowDown, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  DEPARTMENT_WORKFLOWS,
  LAYER_MAP,
  LayerId,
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

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#E4E2DC] dark:border-[#262522]">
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
            function below to inspect the task-to-silicon execution path and human
            verification checkpoint.
          </p>
        </div>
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

      {/* Balanced 2-Column Execution Architecture Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* LEFT: Workflow Brief & Human Checkpoint */}
        <div className="xl:col-span-5 xl:sticky xl:top-20 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6 space-y-5">
          <div>
            <p className="text-xs text-[#66645E] dark:text-[#9E9B93]">
              {dept.name} · Representative Daily Workflow
            </p>
            <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-medium text-[#141413] dark:text-[#F4F3EF] leading-snug">
              {dept.dailyTaskTitle}
            </h3>
            <p className="mt-3 text-sm text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              {dept.taskSummary}
            </p>
          </div>

          <div className="pt-4 border-t border-[#ECEAE4] dark:border-[#262522]">
            <p className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF]">
              Common Production Tools
            </p>
            <p className="mt-1.5 text-xs text-[#52524E] dark:text-[#B5B2A8] leading-relaxed">
              {dept.primaryTools.join(' · ')}
            </p>
          </div>

          <div className="pt-4 border-t border-[#ECEAE4] dark:border-[#262522] flex items-start gap-2.5">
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

        {/* RIGHT: Interactive 4-Layer Task-to-Silicon Path */}
        <div className="xl:col-span-7 bg-[#FFFFFF] dark:bg-[#171715] border border-[#E4E2DC] dark:border-[#2A2925] rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#ECEAE4] dark:border-[#262522]">
            <span className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF]">
              End-to-End Execution Path Across the 4 Layers
            </span>
            <span className="text-[11px] text-[#787670] dark:text-[#9E9B93]">
              Click any step to inspect details
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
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
        </div>
      </div>
    </section>
  );
}
