import {
  ApiHealthResponse,
  CategoryAggregate,
  RecommendationItem,
  ReviewAnalysis,
  ReviewDraft,
  TrendWeekRange,
  WeeklyDataPoint,
} from '../models/feedback';
import { CATEGORY_MAP } from '../data/categories';
import { apiRequest } from './apiClient';

export interface AiTrendNarrativeResponse {
  executiveSummary: string;
  highlights: Array<{
    type: 'improving' | 'worsening' | 'unresolved' | 'emerging' | 'positive_result';
    category: string;
    insight: string;
    action: string;
  }>;
  model?: string;
}

export const aiAnalysisService = {
  checkHealth(): Promise<ApiHealthResponse> {
    return apiRequest<ApiHealthResponse>('/health');
  },

  async analyzeReviews(reviews: Array<ReviewDraft & { id: string }>): Promise<{
    analyses: ReviewAnalysis[];
    model?: string;
  }> {
    return apiRequest<{ analyses: ReviewAnalysis[]; model?: string }>('/analyze-reviews', {
      method: 'POST',
      body: JSON.stringify({ reviews }),
    });
  },

  async generateRecommendations(payload: {
    totalReviews: number;
    satisfactionPct: number;
    categoryAggregates: CategoryAggregate[];
    sampleComplaints: Array<{ category: string; text: string; severity: string }>;
    sampleStrengths: Array<{ category: string; text: string }>;
  }): Promise<{ recommendations: RecommendationItem[]; model?: string }> {
    const categorySummary = payload.categoryAggregates
      .filter((c) => c.total > 0)
      .map((c) => ({
        categoryId: c.category.id,
        categoryName: c.category.name,
        total: c.total,
        positive: c.positive,
        negative: c.negative,
        neutral: c.neutral,
        keywords: c.topKeywords.slice(0, 5).map((k) => k.word),
      }));

    const res = await apiRequest<{
      recommendations: Array<Omit<RecommendationItem, 'id' | 'categoryName' | 'source'>>;
      model?: string;
    }>('/recommendations', {
      method: 'POST',
      body: JSON.stringify({
        totalReviews: payload.totalReviews,
        satisfactionPct: payload.satisfactionPct,
        categorySummary,
        sampleComplaints: payload.sampleComplaints,
        sampleStrengths: payload.sampleStrengths,
      }),
    });

    return {
      model: res.model,
      recommendations: (res.recommendations || []).map((item, idx) => ({
        ...item,
        id: `ai-rec-${idx}-${item.categoryId}`,
        categoryName: CATEGORY_MAP[item.categoryId]?.name || item.categoryId,
        source: 'gemini',
      })),
    };
  },

  async generateTrendInsights(payload: {
    weekRange: TrendWeekRange;
    weeklyPoints: WeeklyDataPoint[];
    categoryTrends: Array<{
      categoryId: string;
      categoryName: string;
      weeklyNegativeCounts: number[];
      weeklyTotalCounts: number[];
    }>;
  }): Promise<AiTrendNarrativeResponse> {
    return apiRequest<AiTrendNarrativeResponse>('/trend-insights', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
