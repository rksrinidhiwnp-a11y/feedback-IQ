import React from 'react';
import {
  LayoutDashboard,
  MessageSquarePlus,
  BrainCircuit,
  TrendingUp,
  Lightbulb,
  History,
  Plus,
} from 'lucide-react';
import { AppScreen, DataScopeFilter } from '../../models/feedback';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import { SuccessNotice } from '../shared/StatusHelpers';

interface NavItem {
  id: AppScreen;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'add-feedback', label: 'Add Feedback', shortLabel: 'Add', icon: MessageSquarePlus },
  { id: 'analysis', label: 'AI Analysis', shortLabel: 'Analysis', icon: BrainCircuit },
  { id: 'trends', label: 'Trends', shortLabel: 'Trends', icon: TrendingUp },
  { id: 'recommendations', label: 'Recommendations', shortLabel: 'Actions', icon: Lightbulb },
  { id: 'memory', label: 'Memory Insights', shortLabel: 'Memory', icon: History },
];

const SCREEN_TITLES: Record<AppScreen, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Customer Feedback Dashboard',
    subtitle: 'Real-time overview across 20 feedback categories, satisfaction metrics, and top issues.',
  },
  'add-feedback': {
    title: 'Add & Manage Feedback',
    subtitle: 'Submit individual reviews or paste batches together for multi-category AI classification.',
  },
  analysis: {
    title: 'AI Feedback Analysis',
    subtitle: 'Inspect category-level sentiment, repeated complaints, keywords, and individual review breakdowns.',
  },
  trends: {
    title: 'Historical Trends',
    subtitle: 'Weekly comparisons across 5, 6, or 7 weeks with evidence-based movement alerts.',
  },
  recommendations: {
    title: 'Actionable Recommendations',
    subtitle: 'Prioritized improvements, growth openings, and business strengths tied directly to customer evidence.',
  },
  memory: {
    title: 'Memory Insights',
    subtitle: 'Historical insight retrieval and longitudinal context powered by Hindsight integration.',
  },
};

export const AppShell: React.FC<{
  vm: FeedbackViewModel;
  children: React.ReactNode;
}> = ({ vm, children }) => {
  const meta = SCREEN_TITLES[vm.activeScreen];
  const scopeOptions: { value: DataScopeFilter; label: string }[] = [
    { value: 'all', label: `All (${vm.liveReviews.length + (vm.sampleEnabled ? vm.sampleReviews.length : 0)})` },
    { value: 'live', label: `Live (${vm.liveReviews.length})` },
    { value: 'sample', label: `Sample (${vm.sampleEnabled ? vm.sampleReviews.length : 0})` },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-900">
      {/* Clean 3-zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => vm.setActiveScreen('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
        >
          <span className="w-7 h-7 rounded-lg bg-[#EBF3FD] border border-[#C6DDF8] text-[#3B82D6] flex items-center justify-center shrink-0">
            <BrainCircuit className="w-4 h-4" />
          </span>
          <span>FeedbackIQ</span>
        </button>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const active = vm.activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => vm.setActiveScreen(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-[#2B66AF] border-[#3B82D6] font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => vm.setActiveScreen('add-feedback')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#3B82D6] hover:bg-[#3171BE] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Feedback</span>
          </button>
        </div>
      </header>

      {/* Main Content Area with Workspace Toolbar */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 leading-tight">
              {meta.title}
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">{meta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Interactive data scope switcher */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200"
              role="group"
              aria-label="Filter feedback data source"
            >
              {scopeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => vm.setDataScope(opt.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                    vm.dataScope === opt.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quiet informational disclosure separating demo data from live analyzed feedback */}
        {vm.dataScope !== 'live' && vm.sampleEnabled && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pb-3 border-b border-slate-200/70">
            <p>
              Showing {vm.liveReviews.length} live AI-analysed{' '}
              {vm.liveReviews.length === 1 ? 'review' : 'reviews'} and{' '}
              {vm.sampleReviews.length} clearly marked sample demonstration reviews (for UI preview only).
            </p>
            <button
              type="button"
              onClick={() => vm.setSampleEnabled(false)}
              className="text-[#2B66AF] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hide sample data
            </button>
          </div>
        )}

        {!vm.sampleEnabled && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pb-3 border-b border-slate-200/70">
            <p>Sample demonstration data is hidden. Only your live submitted reviews are included.</p>
            <button
              type="button"
              onClick={() => vm.setSampleEnabled(true)}
              className="text-[#2B66AF] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Restore sample data
            </button>
          </div>
        )}

        {vm.successBanner && (
          <div className="mb-5">
            <SuccessNotice
              message={vm.successBanner}
              onDismiss={() => vm.setSuccessBanner(null)}
            />
          </div>
        )}

        {children}
      </main>

      {/* Bottom Navigation Bar across all 6 main screens */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 h-[62px] px-2 sm:px-6"
      >
        <div className="max-w-3xl mx-auto h-full grid grid-cols-6 items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = vm.activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => vm.setActiveScreen(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer px-1 ${
                  active
                    ? 'text-[#2B66AF]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-8 h-6 rounded-md transition-colors ${
                    active ? 'bg-[#EBF3FD] text-[#3B82D6]' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                </span>
                <span
                  className={`text-[10px] sm:text-[11px] leading-none whitespace-nowrap truncate max-w-full ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
