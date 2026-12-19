import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AnalyzedReview,
  ApiHealthResponse,
  AppScreen,
  DataScopeFilter,
  HindsightRecallResponse,
  HindsightStatusResponse,
  RecommendationItem,
  ReviewDraft,
  TrendWeekRange,
} from '../models/feedback';
import { feedbackRepository } from '../repositories/feedbackRepository';
import {
  buildEvidenceRecommendations,
  computeDashboardMetrics,
  computeTrendAlerts,
  computeWeeklyTrends,
} from '../services/analyticsService';
import { aiAnalysisService, AiTrendNarrativeResponse } from '../services/aiAnalysisService';
import { hindsightService } from '../services/hindsightService';
import { FEEDBACK_CATEGORIES } from '../data/categories';

export function useFeedbackViewModel() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('dashboard');
  const [liveReviews, setLiveReviews] = useState<AnalyzedReview[]>(() =>
    feedbackRepository.loadLiveReviews(),
  );
  const [sampleEnabled, setSampleEnabled] = useState<boolean>(() =>
    feedbackRepository.isSampleEnabled(),
  );
  const sampleReviews = useMemo(() => feedbackRepository.loadSampleReviews(), []);

  const [dataScope, setDataScope] = useState<DataScopeFilter>('all');
  const [trendRange, setTrendRange] = useState<TrendWeekRange>(7);

  // API Health
  const [health, setHealth] = useState<ApiHealthResponse | null>(null);

  // Async action states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // AI Recommendations state
  const [aiRecommendations, setAiRecommendations] = useState<RecommendationItem[] | null>(null);
  const [isGeneratingRecs, setIsGeneratingRecs] = useState(false);
  const [recsError, setRecsError] = useState<string | null>(null);

  // AI Trend Narrative state
  const [aiTrendNarrative, setAiTrendNarrative] = useState<AiTrendNarrativeResponse | null>(null);
  const [isGeneratingTrend, setIsGeneratingTrend] = useState(false);
  const [trendError, setTrendError] = useState<string | null>(null);

  // Hindsight Memory Insights state
  const [hindsightStatus, setHindsightStatus] = useState<HindsightStatusResponse | null>(null);
  const [hindsightRecall, setHindsightRecall] = useState<HindsightRecallResponse | null>(null);
  const [isLoadingHindsight, setIsLoadingHindsight] = useState(false);
  const [hindsightError, setHindsightError] = useState<string | null>(null);

  const visibleReviews = useMemo(() => {
    const combined: AnalyzedReview[] = [];
    if (dataScope === 'all') {
      combined.push(...liveReviews);
      if (sampleEnabled) combined.push(...sampleReviews);
    } else if (dataScope === 'live') {
      combined.push(...liveReviews);
    } else {
      if (sampleEnabled) combined.push(...sampleReviews);
    }
    return combined.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt)));
  }, [liveReviews, sampleReviews, sampleEnabled, dataScope]);

  const metrics = useMemo(() => computeDashboardMetrics(visibleReviews), [visibleReviews]);
  const weeklyTrends = useMemo(
    () => computeWeeklyTrends(visibleReviews, trendRange),
    [visibleReviews, trendRange],
  );
  const trendAlerts = useMemo(() => computeTrendAlerts(weeklyTrends), [weeklyTrends]);

  const baselineRecommendations = useMemo(
    () => buildEvidenceRecommendations(metrics),
    [metrics],
  );

  const activeRecommendations = aiRecommendations ?? baselineRecommendations;

  // Persist live reviews whenever updated
  useEffect(() => {
    feedbackRepository.saveLiveReviews(liveReviews);
  }, [liveReviews]);

  useEffect(() => {
    feedbackRepository.setSampleEnabled(sampleEnabled);
  }, [sampleEnabled]);

  // Auto-dismiss success banner cleanly
  useEffect(() => {
    if (!successBanner) return;
    const t = window.setTimeout(() => setSuccessBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [successBanner]);

  const refreshHealth = useCallback(async () => {
    try {
      const result = await aiAnalysisService.checkHealth();
      setHealth(result);
    } catch {
      setHealth(null);
    }
  }, []);

  const checkHindsight = useCallback(async () => {
    setIsLoadingHindsight(true);
    setHindsightError(null);
    try {
      const status = await hindsightService.getStatus();
      setHindsightStatus(status);
      if (status.connected) {
        const recall = await hindsightService.recallMemories('customer feedback complaints and recommendations');
        setHindsightRecall(recall);
      } else {
        setHindsightRecall(null);
      }
    } catch (err) {
      setHindsightError(err instanceof Error ? err.message : 'Unable to reach Hindsight status endpoint.');
    } finally {
      setIsLoadingHindsight(false);
    }
  }, []);

  const recallHindsightQuery = useCallback(async (query: string) => {
    setIsLoadingHindsight(true);
    setHindsightError(null);
    try {
      const res = await hindsightService.recallMemories(query);
      setHindsightRecall(res);
    } catch (err) {
      setHindsightError(err instanceof Error ? err.message : 'Unable to recall memories from Hindsight.');
    } finally {
      setIsLoadingHindsight(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    checkHindsight();
  }, [refreshHealth, checkHindsight]);

  const analyzeAndAddBatch = useCallback(
    async (drafts: ReviewDraft[]): Promise<boolean> => {
      const cleanDrafts = drafts
        .map((d, idx) => ({
          id: d.id || `live-${Date.now()}-${idx}`,
          text: d.text.trim(),
          customerName: d.customerName?.trim() || undefined,
          date: d.date || new Date().toISOString().slice(0, 10),
          productOrService: d.productOrService?.trim() || undefined,
        }))
        .filter((d) => d.text.length > 0);

      if (cleanDrafts.length === 0) {
        setAnalysisError('Please enter at least one non-empty customer review.');
        return false;
      }

      setIsAnalyzing(true);
      setAnalysisError(null);
      setSuccessBanner(null);

      try {
        const { analyses } = await aiAnalysisService.analyzeReviews(cleanDrafts);
        const analysisMap = new Map(analyses.map((a) => [a.reviewId, a]));

        const now = new Date().toISOString();
        const created: AnalyzedReview[] = [];
        cleanDrafts.forEach((d) => {
          const analysis = analysisMap.get(d.id);
          if (!analysis) return;
          created.push({
            id: d.id,
            text: d.text,
            customerName: d.customerName,
            date: d.date,
            productOrService: d.productOrService,
            source: 'live',
            createdAt: now,
            analysis,
          });
        });

        if (created.length === 0) {
          throw new Error('No classifications were returned for the submitted reviews. Please retry.');
        }

        setLiveReviews((prev) => [...created, ...prev]);
        setAiRecommendations(null);
        setAiTrendNarrative(null);
        if (dataScope === 'sample') setDataScope('all');
        setSuccessBanner(
          `Analysed ${created.length} review${created.length === 1 ? '' : 's'} across 20 categories and updated all insights.`,
        );
        return true;
      } catch (err) {
        setAnalysisError(
          err instanceof Error
            ? err.message
            : 'Failed to analyse reviews. Please check your connection and try again.',
        );
        return false;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [dataScope],
  );

  const updateReview = useCallback(
    async (
      reviewId: string,
      updates: { text: string; customerName?: string; date: string; productOrService?: string },
      reanalyze: boolean,
    ): Promise<boolean> => {
      const target =
        liveReviews.find((r) => r.id === reviewId) || sampleReviews.find((r) => r.id === reviewId);
      if (!target) return false;

      if (target.source === 'sample') {
        // Editing a sample review promotes an updated copy into live storage if reanalyzed, or blocks mutation cleanly
        if (reanalyze) {
          return analyzeAndAddBatch([
            {
              text: updates.text,
              customerName: updates.customerName,
              date: updates.date,
              productOrService: updates.productOrService,
            },
          ]);
        }
        return false;
      }

      if (reanalyze) {
        setIsAnalyzing(true);
        setAnalysisError(null);
        try {
          const { analyses } = await aiAnalysisService.analyzeReviews([
            {
              id: target.id,
              text: updates.text.trim(),
              customerName: updates.customerName?.trim() || undefined,
              date: updates.date,
              productOrService: updates.productOrService?.trim() || undefined,
            },
          ]);
          const nextAnalysis = analyses[0];
          if (!nextAnalysis) throw new Error('Re-analysis did not return a result.');

          setLiveReviews((prev) =>
            prev.map((r) =>
              r.id === reviewId
                ? {
                    ...r,
                    text: updates.text.trim(),
                    customerName: updates.customerName?.trim() || undefined,
                    date: updates.date,
                    productOrService: updates.productOrService?.trim() || undefined,
                    analysis: nextAnalysis,
                  }
                : r,
            ),
          );
          setAiRecommendations(null);
          setAiTrendNarrative(null);
          setSuccessBanner('Review updated and re-analysed.');
          return true;
        } catch (err) {
          setAnalysisError(err instanceof Error ? err.message : 'Unable to re-analyse review.');
          return false;
        } finally {
          setIsAnalyzing(false);
        }
      }

      setLiveReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                text: updates.text.trim(),
                customerName: updates.customerName?.trim() || undefined,
                date: updates.date,
                productOrService: updates.productOrService?.trim() || undefined,
              }
            : r,
        ),
      );
      setSuccessBanner('Review details updated.');
      return true;
    },
    [liveReviews, sampleReviews, analyzeAndAddBatch],
  );

  const deleteReview = useCallback((reviewId: string) => {
    setLiveReviews((prev) => prev.filter((r) => r.id !== reviewId));
    setAiRecommendations(null);
    setAiTrendNarrative(null);
    setSuccessBanner('Review deleted and dashboard recalculated.');
  }, []);

  const clearLiveReviews = useCallback(() => {
    setLiveReviews([]);
    setAiRecommendations(null);
    setAiTrendNarrative(null);
    setSuccessBanner('Cleared all live submitted reviews.');
  }, []);

  const generateAiRecommendations = useCallback(async () => {
    if (visibleReviews.length === 0) {
      setRecsError('Add at least one analysed review before generating AI recommendations.');
      return;
    }
    setIsGeneratingRecs(true);
    setRecsError(null);
    try {
      const sampleComplaints = visibleReviews
        .filter((r) => r.analysis.overallSentiment === 'negative')
        .slice(0, 15)
        .map((r) => ({
          category: r.analysis.categories[0]?.categoryId || 'customer_satisfaction',
          text: r.text,
          severity: r.analysis.severity,
        }));
      const sampleStrengths = visibleReviews
        .filter((r) => r.analysis.overallSentiment === 'positive')
        .slice(0, 10)
        .map((r) => ({
          category: r.analysis.categories[0]?.categoryId || 'customer_satisfaction',
          text: r.text,
        }));

      const res = await aiAnalysisService.generateRecommendations({
        totalReviews: metrics.totalReviews,
        satisfactionPct: metrics.satisfactionPct,
        categoryAggregates: metrics.categoryAggregates,
        sampleComplaints,
        sampleStrengths,
      });
      setAiRecommendations(res.recommendations);
      setSuccessBanner('Generated fresh AI recommendations grounded in your active reviews.');
    } catch (err) {
      setRecsError(err instanceof Error ? err.message : 'Could not generate AI recommendations.');
    } finally {
      setIsGeneratingRecs(false);
    }
  }, [visibleReviews, metrics]);

  const generateAiTrendNarrative = useCallback(async () => {
    if (visibleReviews.length < 2) {
      setTrendError('At least 2 reviews are needed to generate AI trend insights.');
      return;
    }
    setIsGeneratingTrend(true);
    setTrendError(null);
    try {
      const categoryTrends = FEEDBACK_CATEGORIES.map((cat) => ({
        categoryId: cat.id,
        categoryName: cat.name,
        weeklyNegativeCounts: weeklyTrends.map((w) => w.categoryNegative[cat.id]),
        weeklyTotalCounts: weeklyTrends.map((w) => w.categoryTotal[cat.id]),
      })).filter((c) => c.weeklyTotalCounts.some((n) => n > 0));

      const res = await aiAnalysisService.generateTrendInsights({
        weekRange: trendRange,
        weeklyPoints: weeklyTrends,
        categoryTrends,
      });
      setAiTrendNarrative(res);
    } catch (err) {
      setTrendError(err instanceof Error ? err.message : 'Could not generate AI trend intelligence.');
    } finally {
      setIsGeneratingTrend(false);
    }
  }, [visibleReviews.length, weeklyTrends, trendRange]);

  return {
    activeScreen,
    setActiveScreen,
    liveReviews,
    sampleReviews,
    visibleReviews,
    sampleEnabled,
    setSampleEnabled,
    dataScope,
    setDataScope,
    trendRange,
    setTrendRange,
    metrics,
    weeklyTrends,
    trendAlerts,
    activeRecommendations,
    hasAiRecommendations: aiRecommendations !== null,
    health,
    refreshHealth,
    isAnalyzing,
    analysisError,
    setAnalysisError,
    successBanner,
    setSuccessBanner,
    analyzeAndAddBatch,
    updateReview,
    deleteReview,
    clearLiveReviews,
    isGeneratingRecs,
    recsError,
    generateAiRecommendations,
    resetToBaselineRecs: () => setAiRecommendations(null),
    aiTrendNarrative,
    isGeneratingTrend,
    trendError,
    generateAiTrendNarrative,
    hindsightStatus,
    hindsightRecall,
    isLoadingHindsight,
    hindsightError,
    checkHindsight,
    recallHindsightQuery,
  };
}

export type FeedbackViewModel = ReturnType<typeof useFeedbackViewModel>;
