import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  MessageSquare,
  TrendingUp,
} from 'lucide-react';
import { CategoryId } from '../../models/feedback';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import {
  EmptyStatePanel,
  SentimentLabelInline,
  SeverityLabelInline,
} from '../shared/StatusHelpers';

const COLORS = {
  positive: '#269B6C',
  negative: '#CE4B63',
  neutral: '#8B73E6',
  blue: '#3B82D6',
};

export const DashboardScreen: React.FC<{
  vm: FeedbackViewModel;
  onInspectCategory: (categoryId: CategoryId) => void;
}> = ({ vm, onInspectCategory }) => {
  const { metrics, visibleReviews } = vm;

  const categoryChartData = useMemo(
    () =>
      metrics.categoryAggregates.map((agg) => ({
        id: agg.category.id,
        name: agg.category.shortName,
        fullName: agg.category.name,
        positive: agg.positive,
        negative: agg.negative,
        neutral: agg.neutral,
        total: agg.total,
      })),
    [metrics.categoryAggregates],
  );

  const donutData = useMemo(
    () =>
      [
        { name: 'Positive', value: metrics.positiveReviews, color: COLORS.positive },
        { name: 'Neutral', value: metrics.neutralReviews, color: COLORS.neutral },
        { name: 'Negative', value: metrics.negativeReviews, color: COLORS.negative },
      ].filter((d) => d.value > 0),
    [metrics.positiveReviews, metrics.neutralReviews, metrics.negativeReviews],
  );

  if (visibleReviews.length === 0) {
    return (
      <EmptyStatePanel
        icon={<MessageSquare className="w-5 h-5" />}
        title="No customer feedback to display yet"
        description="Submit your first customer reviews to unlock 20-category sentiment analysis, satisfaction scoring, top complaints, and weekly trends."
        actionLabel="Add Feedback"
        onAction={() => vm.setActiveScreen('add-feedback')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Core Review Counts */}
      <section aria-label="Core feedback metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fq-card p-5">
          <p className="text-xs font-medium text-slate-500">Total Reviews</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.totalReviews}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">Across 20 tracked categories</p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-[#1D7E57]">Positive Reviews</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.positiveReviews}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.totalReviews > 0
              ? `${Math.round((metrics.positiveReviews / metrics.totalReviews) * 100)}% of total`
              : '—'}
          </p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-[#B83B54]">Negative Reviews</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.negativeReviews}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.totalReviews > 0
              ? `${Math.round((metrics.negativeReviews / metrics.totalReviews) * 100)}% of total`
              : '—'}
          </p>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-[#6B54B8]">Neutral Reviews</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.neutralReviews}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {metrics.totalReviews > 0
              ? `${Math.round((metrics.neutralReviews / metrics.totalReviews) * 100)}% of total`
              : '—'}
          </p>
        </div>
      </section>

      {/* Row 2: Intelligence Summary KPIs */}
      <section aria-label="Intelligence highlights" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fq-card p-5 bg-[#EBF3FD]/55 border-[#C8DDF7]">
          <p className="text-xs font-medium text-[#2B66AF]">Overall Satisfaction</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.satisfactionPct}%
          </p>
          <div className="w-full h-1.5 rounded-full bg-white mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3B82D6]"
              style={{ width: `${metrics.satisfactionPct}%` }}
            />
          </div>
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-slate-500">Most Reported Complaint</p>
          {metrics.mostReportedComplaint ? (
            <>
              <button
                type="button"
                onClick={() => onInspectCategory(metrics.mostReportedComplaint!.categoryId)}
                className="font-display text-lg font-bold text-slate-900 mt-1.5 text-left hover:text-[#2B66AF] transition-colors cursor-pointer line-clamp-1"
              >
                {metrics.mostReportedComplaint.name}
              </button>
              <p className="text-xs text-[#B83B54] mt-1 tabular-nums">
                {metrics.mostReportedComplaint.count} negative mentions
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 mt-2">No negative complaints recorded</p>
          )}
        </div>

        <div className="fq-card p-5">
          <p className="text-xs font-medium text-slate-500">Most Improved Category</p>
          {metrics.mostImprovedCategory ? (
            <>
              <button
                type="button"
                onClick={() => onInspectCategory(metrics.mostImprovedCategory!.categoryId)}
                className="font-display text-lg font-bold text-slate-900 mt-1.5 text-left hover:text-[#1D7E57] transition-colors cursor-pointer line-clamp-1"
              >
                {metrics.mostImprovedCategory.name}
              </button>
              <p className="text-xs text-[#1D7E57] mt-1 inline-flex items-center gap-1 tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" />
                {metrics.mostImprovedCategory.changePct !== null
                  ? `${metrics.mostImprovedCategory.changePct}% fewer complaints`
                  : 'Positive recent momentum'}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 mt-2">Needs 4+ weeks of reviews</p>
          )}
        </div>

        <div className="fq-card p-5 bg-[#F2EEFC]/55 border-[#D7CCF5]">
          <p className="text-xs font-medium text-[#5A43AD]">Critical Issues</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {metrics.criticalIssuesCount}
          </p>
          <p className="text-xs text-slate-600 mt-1.5 inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-[#CE4B63]" />
            High &amp; critical negative reviews
          </p>
        </div>
      </section>

      {/* Main Charts Row: 20-Category Horizontal Bar Chart + Donut */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        <div className="fq-card p-5 sm:p-6 xl:col-span-2 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                20-Category Sentiment Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Positive, neutral, and negative mentions per category. Select a bar to inspect details.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#269B6C]" />
                Positive
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#8B73E6]" />
                Neutral
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#CE4B63]" />
                Negative
              </span>
            </div>
          </div>

          <div className="w-full h-[560px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={96}
                  tick={{ fontSize: 11.5, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(59, 130, 214, 0.06)' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [value, String(name).charAt(0).toUpperCase() + String(name).slice(1)]}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { fullName?: string; total?: number } | undefined;
                    return row ? `${row.fullName} · ${row.total} total mentions` : '';
                  }}
                />
                <Bar
                  dataKey="positive"
                  stackId="a"
                  fill={COLORS.positive}
                  radius={[0, 0, 0, 0]}
                  maxBarSize={18}
                  className="cursor-pointer"
                  onClick={(barData) => {
                    const id = (barData as { payload?: { id?: CategoryId } })?.payload?.id;
                    if (id) onInspectCategory(id);
                  }}
                />
                <Bar
                  dataKey="neutral"
                  stackId="a"
                  fill={COLORS.neutral}
                  radius={[0, 0, 0, 0]}
                  maxBarSize={18}
                  className="cursor-pointer"
                  onClick={(barData) => {
                    const id = (barData as { payload?: { id?: CategoryId } })?.payload?.id;
                    if (id) onInspectCategory(id);
                  }}
                />
                <Bar
                  dataKey="negative"
                  stackId="a"
                  fill={COLORS.negative}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                  className="cursor-pointer"
                  onClick={(barData) => {
                    const id = (barData as { payload?: { id?: CategoryId } })?.payload?.id;
                    if (id) onInspectCategory(id);
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sentiment Distribution Donut */}
        <div className="fq-card p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Sentiment Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Overall share across all {metrics.totalReviews} analysed reviews
            </p>
          </div>

          <div className="relative h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={102}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                  formatter={(value) => {
                    const num = Number(value ?? 0);
                    const pct = metrics.totalReviews > 0 ? Math.round((num / metrics.totalReviews) * 100) : 0;
                    return [`${num} reviews (${pct}%)`, 'Count'];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {metrics.satisfactionPct}%
              </span>
              <span className="text-xs text-slate-500">Satisfied</span>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-100 text-sm">
            {[
              { label: 'Positive', count: metrics.positiveReviews, color: COLORS.positive },
              { label: 'Neutral', count: metrics.neutralReviews, color: COLORS.neutral },
              { label: 'Negative', count: metrics.negativeReviews, color: COLORS.negative },
            ].map((row) => {
              const pct =
                metrics.totalReviews > 0 ? Math.round((row.count / metrics.totalReviews) * 100) : 0;
              return (
                <div key={row.label} className="py-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: row.color }}
                    />
                    {row.label}
                  </span>
                  <span className="tabular-nums text-slate-900 font-semibold">
                    {row.count}
                    <span className="text-slate-400 font-normal ml-1.5">{pct}%</span>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-auto pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => vm.setActiveScreen('analysis')}
              className="w-full py-2.5 px-4 rounded-lg bg-[#EBF3FD] hover:bg-[#DCEBFA] text-[#2B66AF] text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Open Detailed AI Analysis</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Top 5 Customer Complaints & Top 5 Business Strengths */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fq-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Top 5 Customer Complaints</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Categories receiving the highest negative mention volume
            </p>
          </div>

          {metrics.topComplaints.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No negative complaints detected in the current selection.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.topComplaints.map((item, idx) => (
                <button
                  key={item.category.id}
                  type="button"
                  onClick={() => onInspectCategory(item.category.id)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors rounded-md px-2 -mx-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span className="font-medium text-slate-900 truncate">
                        {item.category.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 ml-6 truncate">
                      {item.commonComplaints[0] || item.category.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#B83B54] tabular-nums">
                      {item.negative} negative
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {item.negativeRate}% of {item.total}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="fq-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Top 5 Business Strengths</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Categories earning the strongest positive customer recognition
            </p>
          </div>

          {metrics.topStrengths.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">No positive mentions detected in the current selection.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.topStrengths.map((item, idx) => (
                <button
                  key={item.category.id}
                  type="button"
                  onClick={() => onInspectCategory(item.category.id)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors rounded-md px-2 -mx-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span className="font-medium text-slate-900 truncate">
                        {item.category.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 ml-6 truncate">
                      {item.commonStrengths[0] || item.category.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#1D7E57] tabular-nums">
                      {item.positive} positive
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {item.positiveRate}% of {item.total}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Feedback */}
      <section className="fq-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recent Customer Feedback</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest analysed reviews with sentiment and multi-category labels
            </p>
          </div>
          <button
            type="button"
            onClick={() => vm.setActiveScreen('analysis')}
            className="text-xs font-medium text-[#2B66AF] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all {visibleReviews.length} reviews
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleReviews.slice(0, 6).map((review) => (
            <article key={review.id} className="py-4 first:pt-1 last:pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <SentimentLabelInline sentiment={review.analysis.overallSentiment} />
                  <span aria-hidden="true">·</span>
                  <SeverityLabelInline severity={review.analysis.severity} />
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{review.date}</span>
                  {review.customerName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700 font-medium">{review.customerName}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{review.source === 'live' ? 'Live AI' : 'Sample demo'}</span>
                </div>
                {review.productOrService && (
                  <span className="text-xs text-slate-500">{review.productOrService}</span>
                )}
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{review.text}</p>
              <p className="text-xs text-slate-500 mt-2">
                Categories:{' '}
                {review.analysis.categories
                  .map((c) => {
                    const label =
                      metrics.categoryAggregates.find((a) => a.category.id === c.categoryId)
                        ?.category.name || c.categoryId;
                    return `${label} (${c.sentiment})`;
                  })
                  .join(' · ')}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
