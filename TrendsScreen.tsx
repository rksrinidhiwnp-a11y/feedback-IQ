import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { CategoryId, TrendWeekRange } from '../../models/feedback';
import { CATEGORY_MAP, FEEDBACK_CATEGORIES } from '../../data/categories';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import { EmptyStatePanel, ErrorNotice } from '../shared/StatusHelpers';

const LINE_PALETTE = ['#3B82D6', '#CE4B63', '#7B61D9', '#269B6C', '#C9821E'];

const DIRECTION_LABEL: Record<string, { label: string; color: string }> = {
  improving: { label: 'Improving', color: 'text-[#1D7E57]' },
  positive_result: { label: 'Positive Result', color: 'text-[#1D7E57]' },
  worsening: { label: 'Getting Worse', color: 'text-[#B83B54]' },
  emerging: { label: 'New / Emerging', color: 'text-[#B86A14]' },
  unresolved: { label: 'Unresolved', color: 'text-[#6B54B8]' },
  stable: { label: 'Stable', color: 'text-slate-600' },
};

const COMPARE_DEFAULTS: CategoryId[] = [
  'delivery_experience',
  'product_damage',
  'packaging',
  'waiting_time',
];

export const TrendsScreen: React.FC<{ vm: FeedbackViewModel }> = ({ vm }) => {
  const { weeklyTrends, trendAlerts, trendRange, setTrendRange, visibleReviews } = vm;
  const [selectedCompare, setSelectedCompare] = useState<CategoryId[]>(COMPARE_DEFAULTS);

  const toggleCompareCategory = (id: CategoryId) => {
    setSelectedCompare((prev) => {
      if (prev.includes(id)) {
        return prev.length === 1 ? prev : prev.filter((x) => x !== id);
      }
      if (prev.length >= 5) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const chartRows = useMemo(
    () =>
      weeklyTrends.map((w) => ({
        weekLabel: w.weekLabel,
        rangeLabel: w.rangeLabel,
        satisfactionPct: w.satisfactionPct ?? 0,
        hasReviews: w.totalReviews > 0,
        totalReviews: w.totalReviews,
        positive: w.positive,
        negative: w.negative,
        neutral: w.neutral,
        product_damage: w.categoryNegative.product_damage,
        delivery_experience: w.categoryNegative.delivery_experience,
        staff_behaviour: w.categoryNegative.staff_behaviour,
        waiting_time: w.categoryNegative.waiting_time,
        packaging: w.categoryNegative.packaging,
        ...selectedCompare.reduce(
          (acc, catId) => {
            acc[`cmp_${catId}`] = w.categoryNegative[catId];
            return acc;
          },
          {} as Record<string, number>,
        ),
      })),
    [weeklyTrends, selectedCompare],
  );

  if (visibleReviews.length === 0) {
    return (
      <EmptyStatePanel
        icon={<TrendingUp className="w-5 h-5" />}
        title="No weekly trend data yet"
        description="Add customer feedback across multiple dates to compare 5-, 6-, and 7-week satisfaction and complaint movements."
        actionLabel="Add Feedback"
        onAction={() => vm.setActiveScreen('add-feedback')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Range Switcher & Progression Strip */}
      <section className="fq-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Selected comparison window</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-sm font-medium text-slate-800">
            {weeklyTrends.map((w, idx) => (
              <React.Fragment key={w.weekLabel}>
                <span className="tabular-nums" title={w.rangeLabel}>
                  {w.weekLabel}
                </span>
                {idx < weeklyTrends.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {weeklyTrends[0]?.rangeLabel} through {weeklyTrends[weeklyTrends.length - 1]?.rangeLabel}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 shrink-0 self-start md:self-auto">
          {([5, 6, 7] as TrendWeekRange[]).map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setTrendRange(range)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                trendRange === range
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Last {range} Weeks
            </button>
          ))}
        </div>
      </section>

      {/* Chart 1: Overall Satisfaction Trend */}
      <section className="fq-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Overall Customer Satisfaction Trend (%)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Share of positive reviews each week over the last {trendRange} weeks
          </p>
        </div>
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartRows} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="satFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82D6" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#3B82D6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#475569' }} tickLine={false} />
              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                formatter={(val, _name, item) => {
                  const row = item?.payload as { hasReviews?: boolean; totalReviews?: number } | undefined;
                  if (!row?.hasReviews) return ['No reviews logged', 'Satisfaction'];
                  return [`${val ?? 0}% (${row.totalReviews ?? 0} reviews)`, 'Satisfaction'];
                }}
              />
              <Area
                type="monotone"
                dataKey="satisfactionPct"
                stroke="#3B82D6"
                strokeWidth={2.5}
                fill="url(#satFill)"
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Charts 2, 3, 4: Positive, Negative, Neutral Feedback Trends */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="fq-card p-5">
          <h3 className="text-base font-semibold text-slate-900">2. Positive Feedback Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Weekly count of positive reviews</p>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 10.5, fill: '#64748B' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10.5, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="positive" name="Positive" fill="#269B6C" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fq-card p-5">
          <h3 className="text-base font-semibold text-slate-900">3. Negative Feedback Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Weekly count of negative reviews</p>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 10.5, fill: '#64748B' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10.5, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="negative" name="Negative" fill="#CE4B63" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fq-card p-5">
          <h3 className="text-base font-semibold text-slate-900">4. Neutral Feedback Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Weekly count of neutral reviews</p>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 10.5, fill: '#64748B' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10.5, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="neutral" name="Neutral" fill="#8B73E6" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Chart 5: Interactive Category-Wise Complaint Comparison */}
      <section className="fq-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            5. Category-Wise Complaint Trends
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select up to 5 categories to compare weekly negative mentions side by side.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {FEEDBACK_CATEGORIES.map((cat) => {
            const active = selectedCompare.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCompareCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#EBF3FD] border-[#9EC3F0] text-[#225390]'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {cat.shortName}
              </button>
            );
          })}
        </div>

        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartRows} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#475569' }} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {selectedCompare.map((catId, idx) => (
                <Line
                  key={catId}
                  type="monotone"
                  dataKey={`cmp_${catId}`}
                  name={CATEGORY_MAP[catId]?.name || catId}
                  stroke={LINE_PALETTE[idx % LINE_PALETTE.length]}
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Charts 6–10: Dedicated Requested Key Category Trends */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {[
          { num: 6, key: 'product_damage', title: 'Product Damage Trend', color: '#CE4B63' },
          { num: 7, key: 'delivery_experience', title: 'Delivery Complaint Trend', color: '#3B82D6' },
          { num: 8, key: 'staff_behaviour', title: 'Staff Behaviour Trend', color: '#7B61D9' },
          { num: 9, key: 'waiting_time', title: 'Waiting Time Trend', color: '#269B6C' },
          { num: 10, key: 'packaging', title: 'Packaging Complaint Trend', color: '#C9821E' },
        ].map((item) => (
          <div key={item.key} className="fq-card p-5">
            <h3 className="text-base font-semibold text-slate-900">
              {item.num}. {item.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              Weekly negative mentions across {trendRange} weeks
            </p>
            <div className="w-full h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRows} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="weekLabel" tick={{ fontSize: 10.5, fill: '#64748B' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10.5, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey={item.key}
                    name="Complaints"
                    stroke={item.color}
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </section>

      {/* Trend Intelligence Section */}
      <section className="fq-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Trend Intelligence</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares earlier vs recent weeks. Percentage changes appear only when baseline volume is sufficient.
            </p>
          </div>
          <button
            type="button"
            onClick={vm.generateAiTrendNarrative}
            disabled={vm.isGeneratingTrend}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7B61D9] hover:bg-[#6A50C6] disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            {vm.isGeneratingTrend ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{vm.isGeneratingTrend ? 'Generating summary…' : 'Generate AI Trend Summary'}</span>
          </button>
        </div>

        {vm.trendError && (
          <ErrorNotice message={vm.trendError} onRetry={vm.generateAiTrendNarrative} />
        )}

        {vm.aiTrendNarrative && (
          <div className="rounded-xl bg-[#F2EEFC]/60 border border-[#DDD3F6] p-4 space-y-3">
            <p className="text-xs font-semibold text-[#5A43AD]">Gemini AI Executive Summary</p>
            <p className="text-sm text-slate-800 leading-relaxed">
              {vm.aiTrendNarrative.executiveSummary}
            </p>
            {vm.aiTrendNarrative.highlights?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E3DAF8]">
                {vm.aiTrendNarrative.highlights.map((h, i) => (
                  <div key={i} className="text-xs space-y-0.5">
                    <p className="font-semibold text-slate-900">
                      {h.category} · {DIRECTION_LABEL[h.type]?.label || h.type}
                    </p>
                    <p className="text-slate-700">{h.insight}</p>
                    <p className="text-[#2B66AF]">{h.action}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {trendAlerts.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            Not enough multi-week complaint variation yet to flag statistically meaningful trend shifts.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {trendAlerts.map((alert) => {
              const style = DIRECTION_LABEL[alert.direction] || DIRECTION_LABEL.stable;
              const Icon =
                alert.direction === 'worsening'
                  ? ArrowUpRight
                  : alert.direction === 'improving' || alert.direction === 'positive_result'
                    ? ArrowDownRight
                    : ArrowRight;
              return (
                <div key={alert.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold inline-flex items-center gap-1 ${style.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {style.label}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-medium text-slate-900">{alert.categoryName}</span>
                    </div>
                    <p className="text-sm text-slate-800">{alert.summary}</p>
                    <p className="text-xs text-slate-500">Suggested focus: {alert.suggestion}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0 text-xs tabular-nums text-slate-500">
                    <p className="font-mono text-slate-800 font-semibold">
                      {alert.previousCount} → {alert.currentCount}
                    </p>
                    <p>
                      {alert.dataSufficient && alert.changePct !== null
                        ? `${alert.changePct > 0 ? '+' : ''}${alert.changePct}% change`
                        : 'Low baseline'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
