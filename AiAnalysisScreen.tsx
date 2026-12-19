import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Search,
} from 'lucide-react';
import { CategoryId, Sentiment } from '../../models/feedback';
import { CATEGORY_MAP, FEEDBACK_CATEGORIES } from '../../data/categories';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import {
  EmptyStatePanel,
  SentimentLabelInline,
  SeverityLabelInline,
} from '../shared/StatusHelpers';

type DateRangeKey = 'all' | '7' | '14' | '30' | '49';

export const AiAnalysisScreen: React.FC<{
  vm: FeedbackViewModel;
  selectedCategoryId: CategoryId;
  onSelectCategoryId: (id: CategoryId) => void;
}> = ({ vm, selectedCategoryId, onSelectCategoryId }) => {
  const [sentimentFilter, setSentimentFilter] = useState<'all' | Sentiment>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const { metrics, visibleReviews } = vm;

  const filteredReviews = useMemo(() => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    let cutoff: string | null = null;
    if (dateRange !== 'all') {
      const d = new Date(now);
      d.setDate(d.getDate() - Number(dateRange));
      cutoff = d.toISOString().slice(0, 10);
    }

    const q = searchTerm.trim().toLowerCase();

    return visibleReviews.filter((r) => {
      if (sentimentFilter !== 'all' && r.analysis.overallSentiment !== sentimentFilter) return false;
      if (categoryFilter !== 'all' && !r.analysis.categories.some((c) => c.categoryId === categoryFilter))
        return false;
      if (cutoff && r.date < cutoff) return false;
      if (q) {
        const hay = `${r.text} ${r.customerName || ''} ${r.productOrService || ''} ${r.analysis.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleReviews, sentimentFilter, categoryFilter, dateRange, searchTerm]);

  const selectedAggregate = useMemo(
    () =>
      metrics.categoryAggregates.find((a) => a.category.id === selectedCategoryId) ||
      metrics.categoryAggregates[0],
    [metrics.categoryAggregates, selectedCategoryId],
  );

  const positiveHighlights = useMemo(
    () => visibleReviews.filter((r) => r.analysis.positiveExperience).slice(0, 4),
    [visibleReviews],
  );

  const negativeHighlights = useMemo(
    () => visibleReviews.filter((r) => r.analysis.actualComplaint).slice(0, 4),
    [visibleReviews],
  );

  if (visibleReviews.length === 0) {
    return (
      <EmptyStatePanel
        icon={<BrainCircuit className="w-5 h-5" />}
        title="No analysed reviews available"
        description="Submit customer reviews to view 20-category sentiment breakdowns, repeated complaint clusters, keywords, and AI explanations."
        actionLabel="Add Feedback"
        onAction={() => vm.setActiveScreen('add-feedback')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* High-Level Intelligence Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fq-card p-5 bg-[#EBF3FD]/55 border-[#C8DDF7]">
          <p className="text-xs font-medium text-[#2B66AF]">Customer Satisfaction Score</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.satisfactionPct}%
          </p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            {metrics.positiveReviews} positive · {metrics.neutralReviews} neutral · {metrics.negativeReviews} negative
          </p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-slate-500">Repeated Complaints</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.repeatedComplaints.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.repeatedComplaints[0]
              ? `Top: ${metrics.repeatedComplaints[0].label}`
              : 'No repeated complaint groups'}
          </p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-slate-500">Emerging Issues (14 days)</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.emergingIssues.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">New negative topics appearing recently</p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-[#B83B54]">Critical Problems</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.criticalIssuesCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Flagged high or critical urgency</p>
        </div>
      </section>

      {/* Detailed Category Drilldown (All 20 Categories) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="fq-card p-4 lg:col-span-4 max-h-[540px] overflow-y-auto fq-scroll">
          <h2 className="text-sm font-semibold text-slate-900 px-2 mb-2">
            All 20 Feedback Categories
          </h2>
          <div className="divide-y divide-slate-100">
            {metrics.categoryAggregates.map((agg) => {
              const active = agg.category.id === selectedCategoryId;
              return (
                <button
                  key={agg.category.id}
                  type="button"
                  onClick={() => onSelectCategoryId(agg.category.id)}
                  className={`w-full px-2.5 py-2.5 text-left rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EBF3FD] text-[#225390]'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {agg.category.index}. {agg.category.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      +{agg.positive} / ~{agg.neutral} / −{agg.negative}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums shrink-0 text-slate-700">
                    {agg.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="fq-card p-5 sm:p-6 lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-[#2B66AF]">
                Category {selectedAggregate.category.index} of 20
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                {selectedAggregate.category.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {selectedAggregate.category.description}
              </p>
            </div>
            <div className="grid grid-cols-4 gap-3 text-center shrink-0">
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <p className="font-display text-lg font-bold text-slate-900 tabular-nums">
                  {selectedAggregate.total}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#1D7E57]">Pos</p>
                <p className="font-display text-lg font-bold text-[#1D7E57] tabular-nums">
                  {selectedAggregate.positive}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B54B8]">Neu</p>
                <p className="font-display text-lg font-bold text-[#6B54B8] tabular-nums">
                  {selectedAggregate.neutral}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B83B54]">Neg</p>
                <p className="font-display text-lg font-bold text-[#B83B54] tabular-nums">
                  {selectedAggregate.negative}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Analysis Explanation</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedAggregate.explanation}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Suggested Improvement</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedAggregate.suggestedImprovement}
              </p>
            </div>
          </div>

          {selectedAggregate.topKeywords.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Common Keywords</h3>
              <p className="text-sm text-slate-700">
                {selectedAggregate.topKeywords
                  .map((k) => `${k.word} (${k.count})`)
                  .join(' · ')}
              </p>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2">
              Representative Customer Reviews
            </h3>
            {selectedAggregate.representativeReviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No customer reviews mention {selectedAggregate.category.name} in the active selection.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {selectedAggregate.representativeReviews.map((r) => {
                  const catSentiment = r.analysis.categories.find(
                    (c) => c.categoryId === selectedAggregate.category.id,
                  )?.sentiment;
                  return (
                    <div key={r.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                        <SentimentLabelInline
                          sentiment={catSentiment || r.analysis.overallSentiment}
                        />
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{r.date}</span>
                        {r.customerName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{r.customerName}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-slate-800">{r.text}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Keywords + Repeated Complaints + Emerging Issues */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="fq-card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Most Common Keywords</h2>
          {metrics.topKeywords.length === 0 ? (
            <p className="text-sm text-slate-500">No keywords extracted yet.</p>
          ) : (
            <div className="space-y-2">
              {metrics.topKeywords.slice(0, 10).map((kw) => {
                const max = metrics.topKeywords[0]?.count || 1;
                return (
                  <div key={kw.word} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700 capitalize truncate">{kw.word}</span>
                    <div className="flex items-center gap-2 shrink-0 w-28">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#7B61D9]"
                          style={{ width: `${Math.round((kw.count / max) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-500 tabular-nums w-5 text-right">
                        {kw.count}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fq-card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Frequently Repeated Complaints</h2>
          {metrics.repeatedComplaints.length === 0 ? (
            <p className="text-sm text-slate-500">No recurring complaint clusters detected.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.repeatedComplaints.slice(0, 6).map((c) => (
                <div key={c.label} className="py-2.5 first:pt-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">{c.label}</span>
                    <span className="text-xs font-semibold text-[#B83B54] tabular-nums">
                      {c.count} reviews
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.categoryName} · {c.severity} severity
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="fq-card p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Emerging Issues</h2>
          {metrics.emergingIssues.length === 0 ? (
            <p className="text-sm text-slate-500">No brand-new complaints surfaced in the past 14 days.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.emergingIssues.map((e) => (
                <div key={e.label} className="py-2.5 first:pt-0">
                  <p className="text-sm font-medium text-slate-900">{e.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {e.categoryName} · {e.count} recent mention{e.count === 1 ? '' : 's'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Positive vs Negative Feedback Snapshots */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fq-card p-5">
          <h2 className="text-base font-semibold text-[#1D7E57] mb-3">Positive Customer Experiences</h2>
          <div className="divide-y divide-slate-100">
            {positiveHighlights.map((r) => (
              <div key={r.id} className="py-3 first:pt-0">
                <p className="text-sm text-slate-800 font-medium">{r.analysis.positiveExperience}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">&ldquo;{r.text}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>
        <div className="fq-card p-5">
          <h2 className="text-base font-semibold text-[#B83B54] mb-3">Key Customer Complaints</h2>
          <div className="divide-y divide-slate-100">
            {negativeHighlights.map((r) => (
              <div key={r.id} className="py-3 first:pt-0">
                <p className="text-sm text-slate-800 font-medium">{r.analysis.actualComplaint}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">&ldquo;{r.text}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filterable Full Review Breakdown */}
      <section className="fq-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              All Analysed Reviews ({filteredReviews.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Filter by sentiment, category, date range, or keyword to audit individual classifications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search reviews or keywords"
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
              />
            </div>

            <select
              aria-label="Filter by sentiment"
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value as 'all' | Sentiment)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white"
            >
              <option value="all">All sentiments</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryId)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white max-w-[200px]"
            >
              <option value="all">All 20 categories</option>
              {FEEDBACK_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.index}. {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white"
            >
              <option value="all">All dates</option>
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="49">Last 7 weeks</option>
            </select>
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No reviews match the current filter criteria.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredReviews.map((review) => (
              <article key={review.id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <SentimentLabelInline sentiment={review.analysis.overallSentiment} />
                    <span aria-hidden="true">·</span>
                    <SeverityLabelInline severity={review.analysis.severity} />
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Urgency {review.analysis.urgencyScore}/10</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{review.date}</span>
                    {review.customerName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">{review.customerName}</span>
                      </>
                    )}
                  </div>
                  <span>{review.source === 'live' ? 'Analysed by Gemini' : 'Sample demo baseline'}</span>
                </div>

                <p className="text-sm text-slate-900 leading-relaxed">{review.text}</p>
                <p className="text-xs text-slate-600">{review.analysis.explanation}</p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {review.analysis.categories.map((cls) => (
                    <button
                      key={`${review.id}-${cls.categoryId}`}
                      type="button"
                      onClick={() => onSelectCategoryId(cls.categoryId)}
                      className="text-slate-600 hover:text-[#2B66AF] cursor-pointer"
                    >
                      <span className="font-medium">{CATEGORY_MAP[cls.categoryId]?.name}</span>
                      <span
                        className={
                          cls.sentiment === 'positive'
                            ? 'text-[#1D7E57] ml-1'
                            : cls.sentiment === 'negative'
                              ? 'text-[#B83B54] ml-1'
                              : 'text-[#6B54B8] ml-1'
                        }
                      >
                        ({cls.sentiment})
                      </span>
                    </button>
                  ))}
                </div>

                {review.analysis.keywords.length > 0 && (
                  <p className="text-xs text-slate-400">
                    Keywords: {review.analysis.keywords.join(', ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
