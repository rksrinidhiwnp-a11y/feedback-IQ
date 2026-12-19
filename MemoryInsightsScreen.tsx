import React, { useState } from 'react';
import { History, Loader2, RefreshCw, Search, ServerOff, CheckCircle2 } from 'lucide-react';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import { ErrorNotice } from '../shared/StatusHelpers';

export const MemoryInsightsScreen: React.FC<{ vm: FeedbackViewModel }> = ({ vm }) => {
  const [query, setQuery] = useState('customer feedback complaints and past recommendations');

  const { hindsightStatus, hindsightRecall, isLoadingHindsight, hindsightError } = vm;

  const handleRecall = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    vm.recallHindsightQuery(trimmed);
  };

  return (
    <div className="space-y-6">
      {/* Hindsight Connection Status Panel */}
      <section className="fq-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2">
            {hindsightStatus?.connected ? (
              <CheckCircle2 className="w-4 h-4 text-[#269B6C] shrink-0" />
            ) : (
              <ServerOff className="w-4 h-4 text-[#B86A14] shrink-0" />
            )}
            <h2 className="text-base font-semibold text-slate-900">
              Hindsight Integration Status:{' '}
              <span
                className={
                  hindsightStatus?.connected ? 'text-[#1D7E57]' : 'text-[#B86A14]'
                }
              >
                {isLoadingHindsight
                  ? 'Checking connection…'
                  : hindsightStatus?.connected
                    ? 'Connected'
                    : hindsightStatus?.configured
                      ? 'Unavailable'
                      : 'Not configured'}
              </span>
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            {hindsightStatus?.message ||
              'Checking connection to the Hindsight memory retrieval service.'}
          </p>
          {hindsightStatus?.endpointHost && (
            <p className="text-xs text-slate-500 font-mono">
              Endpoint host: {hindsightStatus.endpointHost}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={vm.checkHindsight}
          disabled={isLoadingHindsight}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoadingHindsight ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span>Retry Connection</span>
        </button>
      </section>

      {hindsightError && (
        <ErrorNotice message={hindsightError} onRetry={vm.checkHindsight} />
      )}

      {/* Historical Memory Query Bar */}
      <section className="fq-card p-5 sm:p-6">
        <form onSubmit={handleRecall} className="space-y-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Retrieve Historical Insights from Hindsight
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Queries the server-side Hindsight memory endpoint for previous complaints, past recommendations, and longitudinal comparisons.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search past feedback memories, complaints, or recommendations..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingHindsight || !hindsightStatus?.connected}
              className="px-4 py-2 rounded-lg bg-[#7B61D9] hover:bg-[#6A50C6] disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Recall Memories
            </button>
          </div>
        </form>
      </section>

      {/* Memory Retrieval Content */}
      {isLoadingHindsight ? (
        <div className="fq-card p-10 text-center text-sm text-slate-600 flex flex-col items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-[#7B61D9]" />
          <p>Contacting Hindsight memory service…</p>
        </div>
      ) : hindsightStatus?.connected && hindsightRecall && hindsightRecall.memories.length > 0 ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {hindsightRecall.memories.map((mem) => (
            <article key={mem.id} className="fq-card p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-medium text-[#5A43AD] capitalize">{mem.memoryType}</span>
                <span className="tabular-nums">{mem.recordedAt}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900">{mem.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{mem.summary}</p>
              {mem.previousRecommendation && (
                <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span className="font-medium text-slate-700">Past recommendation: </span>
                  {mem.previousRecommendation}
                </p>
              )}
              {mem.comparisonNote && (
                <p className="text-xs text-[#2B66AF]">
                  <span className="font-medium">Comparison: </span>
                  {mem.comparisonNote}
                </p>
              )}
            </article>
          ))}
        </section>
      ) : (
        <section className="fq-card p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F2EEFC] text-[#7B61D9] flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {hindsightStatus?.connected
                  ? 'No historical memories matched this query'
                  : 'Waiting for Hindsight memory connection'}
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                {hindsightStatus?.connected
                  ? 'Hindsight is connected, and no stored memories matched your search query yet.'
                  : 'FeedbackIQ preserves your Hindsight integration strictly and does not replace it with browser local storage or fabricated memory insights. Once HINDSIGHT_API_URL is connected on the server, all past insight panels below will populate directly from Hindsight.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            {[
              {
                title: 'Previous Feedback Insights',
                note: 'Historical multi-category sentiment snapshots retrieved from Hindsight.',
              },
              {
                title: 'Previously Identified Complaints',
                note: 'Recurring issues flagged in earlier review batches.',
              },
              {
                title: 'Past Recommendations',
                note: 'Action items issued in previous reporting cycles.',
              },
              {
                title: 'Comparisons with Current Feedback',
                note: 'Direct deltas showing which issues resolved or returned.',
              },
              {
                title: 'Relevant Historical Context',
                note: 'Seasonal notes, launch events, and operational changes.',
              },
              {
                title: 'Server Environment Setup',
                note: 'Configure HINDSIGHT_API_URL and optional HINDSIGHT_API_KEY in server secrets.',
              },
            ].map((slot) => (
              <div key={slot.title} className="py-2">
                <h4 className="text-sm font-semibold text-slate-800">{slot.title}</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{slot.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
