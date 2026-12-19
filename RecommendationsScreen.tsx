import React from 'react';
import { Lightbulb, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { RecommendationItem, RecommendationSection } from '../../models/feedback';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import { EmptyStatePanel, ErrorNotice } from '../shared/StatusHelpers';

const SECTIONS: Array<{
  key: RecommendationSection;
  code: string;
  title: string;
  description: string;
  headerColor: string;
  tintBg: string;
}> = [
  {
    key: 'high',
    code: 'A',
    title: 'High Priority',
    description: 'Critical issues that need immediate attention to prevent customer churn.',
    headerColor: 'text-[#B83B54]',
    tintBg: 'bg-[#FCEEEF]/50',
  },
  {
    key: 'medium',
    code: 'B',
    title: 'Medium Priority',
    description: 'Recurring problems that should be resolved in the next operational cycle.',
    headerColor: 'text-[#B86A14]',
    tintBg: 'bg-[#FDF5E8]/50',
  },
  {
    key: 'low',
    code: 'C',
    title: 'Low Priority',
    description: 'Targeted improvements that smooth minor friction points.',
    headerColor: 'text-[#2B66AF]',
    tintBg: 'bg-[#EBF3FD]/45',
  },
  {
    key: 'growth',
    code: 'D',
    title: 'Business Growth Opportunities',
    description: 'Evidence-backed ideas to improve retention, basket value, and sales.',
    headerColor: 'text-[#5A43AD]',
    tintBg: 'bg-[#F2EEFC]/50',
  },
  {
    key: 'strength',
    code: 'E',
    title: 'Positive Feedback Opportunities',
    description: 'What customers appreciate most and how to protect those strengths.',
    headerColor: 'text-[#1D7E57]',
    tintBg: 'bg-[#E9F7F0]/55',
  },
];

const RecommendationCard: React.FC<{ item: RecommendationItem }> = ({ item }) => (
  <article className="fq-card p-5 space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
      <span className="text-xs text-slate-500">
        {item.categoryName} · {item.difficulty} · {item.timeline}
      </span>
    </div>

    <div className="space-y-2 text-sm">
      <div>
        <span className="font-medium text-slate-700">Identified problem: </span>
        <span className="text-slate-600">{item.identifiedProblem}</span>
      </div>
      <div>
        <span className="font-medium text-slate-700">Suggested action: </span>
        <span className="text-slate-800">{item.suggestedAction}</span>
      </div>
      <div>
        <span className="font-medium text-slate-700">Expected benefit: </span>
        <span className="text-slate-600">{item.expectedBenefit}</span>
      </div>
    </div>

    {item.supportingEvidence.length > 0 && (
      <div className="pt-3 border-t border-slate-100">
        <p className="text-xs font-medium text-slate-500 mb-1.5">Supporting customer evidence</p>
        <ul className="space-y-1">
          {item.supportingEvidence.map((quote, idx) => (
            <li key={idx} className="text-xs text-slate-600 italic leading-relaxed">
              {quote}
            </li>
          ))}
        </ul>
      </div>
    )}
  </article>
);

export const RecommendationsScreen: React.FC<{ vm: FeedbackViewModel }> = ({ vm }) => {
  const { visibleReviews, activeRecommendations } = vm;

  if (visibleReviews.length === 0) {
    return (
      <EmptyStatePanel
        icon={<Lightbulb className="w-5 h-5" />}
        title="No recommendations available yet"
        description="Add and analyse customer reviews so FeedbackIQ can generate prioritized, evidence-backed actions tied directly to your data."
        actionLabel="Add Feedback"
        onAction={() => vm.setActiveScreen('add-feedback')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <section className="fq-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {vm.hasAiRecommendations
              ? 'Showing Gemini AI recommendations grounded in your reviews'
              : 'Showing evidence-based recommendations computed from your analysed reviews'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Every action below references real mentions from your active {visibleReviews.length}-review dataset.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {vm.hasAiRecommendations && (
            <button
              type="button"
              onClick={vm.resetToBaselineRecs}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Use rule baseline
            </button>
          )}
          <button
            type="button"
            onClick={vm.generateAiRecommendations}
            disabled={vm.isGeneratingRecs}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82D6] hover:bg-[#3171BE] disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            {vm.isGeneratingRecs ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {vm.isGeneratingRecs
                ? 'Generating AI plan…'
                : vm.hasAiRecommendations
                  ? 'Regenerate AI Plan'
                  : 'Generate AI Recommendations'}
            </span>
          </button>
        </div>
      </section>

      {vm.recsError && (
        <ErrorNotice message={vm.recsError} onRetry={vm.generateAiRecommendations} />
      )}

      {/* 5 Priority & Opportunity Sections */}
      {SECTIONS.map((sec) => {
        const items = activeRecommendations.filter((r) => r.section === sec.key);
        return (
          <section key={sec.key} className="space-y-3">
            <div className={`rounded-xl px-4 py-3 ${sec.tintBg} flex flex-wrap items-baseline justify-between gap-2`}>
              <div>
                <h2 className={`text-base font-bold ${sec.headerColor}`}>
                  {sec.code}. {sec.title}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{sec.description}</p>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {items.length} item{items.length === 1 ? '' : 's'}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-slate-500 px-2 py-2">
                No {sec.title.toLowerCase()} items triggered by the current feedback selection.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map((item) => (
                  <RecommendationCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
