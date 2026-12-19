import React, { useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnalyzedReview, ReviewDraft } from '../../models/feedback';
import { CATEGORY_MAP } from '../../data/categories';
import { FeedbackViewModel } from '../../viewmodels/useFeedbackViewModel';
import {
  ErrorNotice,
  SentimentLabelInline,
  SeverityLabelInline,
} from '../shared/StatusHelpers';

type InputMode = 'structured' | 'paste';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const AddFeedbackScreen: React.FC<{ vm: FeedbackViewModel }> = ({ vm }) => {
  const [mode, setMode] = useState<InputMode>('structured');
  const [rows, setRows] = useState<ReviewDraft[]>([
    { text: '', customerName: '', date: todayIso(), productOrService: '' },
  ]);
  const [pasteText, setPasteText] = useState('');
  const [pasteDate, setPasteDate] = useState(todayIso());
  const [pasteProduct, setPasteProduct] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Edit state for submitted reviews
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    text: string;
    customerName: string;
    date: string;
    productOrService: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearLive, setConfirmClearLive] = useState(false);

  const parsedBatchLines = useMemo(() => {
    const raw = pasteText.trim();
    if (!raw) return [];
    const byBlank = raw
      .split(/\n\s*\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (byBlank.length > 1) return byBlank;
    return raw
      .split(/\n+/)
      .map((s) => s.replace(/^[-*•\d.)]+\s*/, '').trim())
      .filter(Boolean);
  }, [pasteText]);

  const updateRow = (index: number, patch: Partial<ReviewDraft>) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    setValidationError(null);
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { text: '', customerName: '', date: todayIso(), productOrService: '' },
    ]);
  };

  const removeRow = (index: number) => {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const loadExampleReviews = () => {
    setMode('structured');
    setValidationError(null);
    setRows([
      {
        text: 'The product arrived two days late, the box was damaged, and customer support did not respond.',
        customerName: 'Samira K.',
        date: todayIso(),
        productOrService: 'Ceramic Pour-Over Kit',
      },
      {
        text: 'Staff were super friendly and helped explain every roast option clearly, though the checkout line was slow.',
        customerName: 'Derek L.',
        date: todayIso(),
        productOrService: 'In-Store Visit',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    vm.setAnalysisError(null);

    let drafts: ReviewDraft[] = [];
    if (mode === 'structured') {
      drafts = rows.filter((r) => r.text.trim().length > 0);
      if (drafts.length === 0) {
        setValidationError('Please enter at least one customer review before submitting.');
        return;
      }
      const tooShort = drafts.find((d) => d.text.trim().length < 5);
      if (tooShort) {
        setValidationError('Each review should be at least 5 characters long for accurate analysis.');
        return;
      }
    } else {
      if (parsedBatchLines.length === 0) {
        setValidationError('Paste one or more customer reviews (separated by line breaks or blank lines).');
        return;
      }
      drafts = parsedBatchLines.map((text) => ({
        text,
        date: pasteDate || todayIso(),
        productOrService: pasteProduct.trim() || undefined,
      }));
    }

    if (drafts.length > 25) {
      setValidationError('Please submit up to 25 reviews in a single batch.');
      return;
    }

    const ok = await vm.analyzeAndAddBatch(drafts);
    if (ok) {
      setRows([{ text: '', customerName: '', date: todayIso(), productOrService: '' }]);
      setPasteText('');
      setPasteProduct('');
    }
  };

  const startEdit = (review: AnalyzedReview) => {
    setEditingId(review.id);
    setEditDraft({
      text: review.text,
      customerName: review.customerName || '',
      date: review.date,
      productOrService: review.productOrService || '',
    });
  };

  const saveEdit = async (reanalyze: boolean) => {
    if (!editingId || !editDraft || !editDraft.text.trim()) return;
    const ok = await vm.updateReview(editingId, editDraft, reanalyze);
    if (ok) {
      setEditingId(null);
      setEditDraft(null);
    }
  };

  const submittedList = vm.liveReviews;

  return (
    <div className="space-y-6">
      {/* Submission Form Card */}
      <section className="fq-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Submit Customer Reviews</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Personal customer details are optional. Each review is classified across all 20 categories using Gemini AI.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMode('structured');
                  setValidationError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'structured'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Individual / Multi-Row
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('paste');
                  setValidationError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'paste'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Paste Batch
              </button>
            </div>
            <button
              type="button"
              onClick={loadExampleReviews}
              className="text-xs font-medium text-[#2B66AF] hover:underline whitespace-nowrap cursor-pointer"
            >
              Load example
            </button>
          </div>
        </div>

        {/* Service connection note */}
        {vm.health && !vm.health.geminiConfigured && (
          <div className="mb-4 rounded-lg bg-[#FDF5E8] border border-[#F2D5A5] px-4 py-2.5 text-xs text-[#8A540E]">
            Live AI service key is not configured yet on the server. Add GEMINI_API_KEY in Settings &gt; Secrets to analyse new submissions.
          </div>
        )}

        {(validationError || vm.analysisError) && (
          <div className="mb-4">
            <ErrorNotice
              message={validationError || vm.analysisError || ''}
              onDismiss={() => {
                setValidationError(null);
                vm.setAnalysisError(null);
              }}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'structured' ? (
            <div className="space-y-4">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#F8FAFD] border border-slate-200/80 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 tabular-nums">
                      Review {idx + 1}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="text-xs text-slate-500 hover:text-[#B83B54] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Review text <span className="text-[#CE4B63]">*</span>
                    </label>
                    <textarea
                      value={row.text}
                      onChange={(e) => updateRow(idx, { text: e.target.value })}
                      rows={3}
                      placeholder="Paste or type a customer review (e.g., delivery speed, product quality, staff service, packaging)..."
                      className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Customer name (optional)
                      </label>
                      <input
                        type="text"
                        value={row.customerName || ''}
                        onChange={(e) => updateRow(idx, { customerName: e.target.value })}
                        placeholder="Anonymous"
                        className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Date (optional)
                      </label>
                      <input
                        type="date"
                        value={row.date}
                        onChange={(e) => updateRow(idx, { date: e.target.value })}
                        className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Product or service (optional)
                      </label>
                      <input
                        type="text"
                        value={row.productOrService || ''}
                        onChange={(e) => updateRow(idx, { productOrService: e.target.value })}
                        placeholder="e.g., Delivery order, Espresso Bar"
                        className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addRow}
                disabled={rows.length >= 25}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-dashed border-slate-300 text-slate-700 hover:border-[#3B82D6] hover:text-[#2B66AF] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add another review row
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600">
                    Paste multiple reviews (one per line or separated by blank lines)
                  </label>
                  <span className="text-xs text-[#2B66AF] font-medium tabular-nums">
                    {parsedBatchLines.length} review{parsedBatchLines.length === 1 ? '' : 's'} detected
                  </span>
                </div>
                <textarea
                  value={pasteText}
                  onChange={(e) => {
                    setPasteText(e.target.value);
                    setValidationError(null);
                  }}
                  rows={8}
                  placeholder={`My order arrived late and the box was crushed.\n\nFriendly staff and spotless store, though prices feel a little high.\n\nSupport answered quickly and sent a replacement right away!`}
                  className="w-full rounded-lg bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Shared review date (optional)
                  </label>
                  <input
                    type="date"
                    value={pasteDate}
                    onChange={(e) => setPasteDate(e.target.value)}
                    className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Shared product or service (optional)
                  </label>
                  <input
                    type="text"
                    value={pasteProduct}
                    onChange={(e) => setPasteProduct(e.target.value)}
                    placeholder="e.g., Online Store Orders"
                    className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82D6]/25 focus:border-[#3B82D6]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
            <p className="text-xs text-slate-500 tabular-nums">
              {vm.health?.geminiConfigured
                ? 'Backend AI status: Connected to Gemini server endpoint'
                : 'Backend AI status: Waiting for server API key configuration'}
            </p>
            <button
              type="submit"
              disabled={vm.isAnalyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#3B82D6] hover:bg-[#3171BE] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              {vm.isAnalyzing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {vm.isAnalyzing
                  ? 'Analysing across 20 categories…'
                  : mode === 'paste' && parsedBatchLines.length > 1
                    ? `Analyse ${parsedBatchLines.length} Reviews`
                    : rows.filter((r) => r.text.trim()).length > 1
                      ? `Analyse ${rows.filter((r) => r.text.trim()).length} Reviews`
                      : 'Analyse & Save Feedback'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Live Submitted Feedback List */}
      <section className="fq-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Your Live Submitted Reviews ({submittedList.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored separately from sample demonstration data. Edit, re-analyse, or remove entries anytime.
            </p>
          </div>

          {submittedList.length > 0 && !confirmClearLive && (
            <button
              type="button"
              onClick={() => setConfirmClearLive(true)}
              className="text-xs font-medium text-[#B83B54] hover:underline cursor-pointer"
            >
              Clear live reviews
            </button>
          )}
          {confirmClearLive && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600">Remove all live reviews?</span>
              <button
                type="button"
                onClick={() => {
                  vm.clearLiveReviews();
                  setConfirmClearLive(false);
                }}
                className="px-2.5 py-1 rounded-md bg-[#CE4B63] text-white font-medium cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearLive(false)}
                className="px-2 py-1 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {submittedList.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No live reviews submitted yet. Use the form above or click &ldquo;Load example&rdquo; to analyse your first batch.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {submittedList.map((review) => {
              const isEditing = editingId === review.id && editDraft;
              return (
                <article key={review.id} className="py-4 first:pt-1 last:pb-1">
                  {isEditing ? (
                    <div className="space-y-3 bg-[#F8FAFD] rounded-xl p-4 border border-slate-200">
                      <textarea
                        rows={3}
                        value={editDraft.text}
                        onChange={(e) => setEditDraft({ ...editDraft, text: e.target.value })}
                        className="w-full rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={editDraft.customerName}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, customerName: e.target.value })
                          }
                          placeholder="Customer name"
                          className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm"
                        />
                        <input
                          type="date"
                          value={editDraft.date}
                          onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                          className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm tabular-nums"
                        />
                        <input
                          type="text"
                          value={editDraft.productOrService}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, productOrService: e.target.value })
                          }
                          placeholder="Product / service"
                          className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(true)}
                          disabled={vm.isAnalyzing}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82D6] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save &amp; Re-analyse
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(false)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Save details only
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditDraft(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <SentimentLabelInline sentiment={review.analysis.overallSentiment} />
                          <span aria-hidden="true">·</span>
                          <SeverityLabelInline severity={review.analysis.severity} />
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{review.date}</span>
                          {review.customerName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-slate-700">{review.customerName}</span>
                            </>
                          )}
                          {review.productOrService && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{review.productOrService}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">{review.text}</p>
                        <p className="text-xs text-slate-500">
                          {review.analysis.explanation}
                        </p>
                        <p className="text-xs text-[#2B66AF]">
                          {review.analysis.categories
                            .map((c) => `${CATEGORY_MAP[c.categoryId]?.name || c.categoryId}: ${c.sentiment}`)
                            .join(' · ')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(review)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {confirmDeleteId === review.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                vm.deleteReview(review.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#CE4B63] text-white text-xs font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(review.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#B83B54] hover:bg-[#FCEEEF] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
