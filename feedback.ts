export type Sentiment = 'positive' | 'negative' | 'neutral';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type CategoryId =
  | 'product_quality'
  | 'staff_behaviour'
  | 'waiting_time'
  | 'order_accuracy'
  | 'packaging'
  | 'pricing'
  | 'product_damage'
  | 'delivery_experience'
  | 'cleanliness_hygiene'
  | 'customer_support'
  | 'availability_stock'
  | 'product_variety'
  | 'payment_experience'
  | 'website_app_experience'
  | 'return_refund_experience'
  | 'communication'
  | 'order_processing'
  | 'customer_satisfaction'
  | 'staff_knowledge'
  | 'product_value';

export interface FeedbackCategoryDefinition {
  id: CategoryId;
  index: number;
  name: string;
  shortName: string;
  description: string;
  keywords: string[];
  accentGroup: 'blue' | 'purple' | 'green';
}

export type ReviewDataSource = 'sample' | 'live';

export interface ReviewDraft {
  id?: string;
  text: string;
  customerName?: string;
  date: string; // YYYY-MM-DD
  productOrService?: string;
}

export interface ReviewRecord {
  id: string;
  text: string;
  customerName?: string;
  date: string; // YYYY-MM-DD
  productOrService?: string;
  source: ReviewDataSource;
  createdAt: string;
}

export interface CategoryClassification {
  categoryId: CategoryId;
  sentiment: Sentiment;
  excerpt: string;
}

export interface ReviewAnalysis {
  reviewId: string;
  overallSentiment: Sentiment;
  categories: CategoryClassification[];
  keywords: string[];
  actualComplaint: string | null;
  positiveExperience: string | null;
  severity: Severity;
  urgencyScore: number; // 1–10
  isRepeatedComplaint: boolean;
  repeatedIssueGroup: string | null;
  explanation: string;
  analyzedBy: 'gemini' | 'sample-baseline';
  analyzedAt: string;
}

export interface AnalyzedReview extends ReviewRecord {
  analysis: ReviewAnalysis;
}

export interface CategoryAggregate {
  category: FeedbackCategoryDefinition;
  total: number;
  positive: number;
  negative: number;
  neutral: number;
  negativeRate: number;
  positiveRate: number;
  topKeywords: { word: string; count: number }[];
  representativeReviews: AnalyzedReview[];
  commonComplaints: string[];
  commonStrengths: string[];
  suggestedImprovement: string;
  explanation: string;
}

export interface RepeatedIssueCluster {
  label: string;
  categoryId: CategoryId;
  categoryName: string;
  count: number;
  severity: Severity;
  exampleExcerpts: string[];
  sampleReviewIds: string[];
}

export interface WeeklyDataPoint {
  weekNumber: number; // 1..N (oldest -> newest)
  weekLabel: string; // "Week 1" .. "Week 7"
  startDate: string;
  endDate: string;
  rangeLabel: string;
  totalReviews: number;
  positive: number;
  negative: number;
  neutral: number;
  satisfactionPct: number | null;
  categoryNegative: Record<CategoryId, number>;
  categoryTotal: Record<CategoryId, number>;
}

export type TrendDirection =
  | 'improving'
  | 'worsening'
  | 'unresolved'
  | 'emerging'
  | 'positive_result'
  | 'stable';

export interface ComputedTrendAlert {
  id: string;
  categoryId: CategoryId;
  categoryName: string;
  direction: TrendDirection;
  previousCount: number;
  currentCount: number;
  changePct: number | null;
  dataSufficient: boolean;
  summary: string;
  suggestion: string;
}

export type RecommendationSection =
  | 'high'
  | 'medium'
  | 'low'
  | 'growth'
  | 'strength';

export type ImplementationDifficulty = 'Easy' | 'Moderate' | 'Complex';

export interface RecommendationItem {
  id: string;
  section: RecommendationSection;
  title: string;
  categoryId: CategoryId;
  categoryName: string;
  identifiedProblem: string;
  supportingEvidence: string[];
  suggestedAction: string;
  expectedBenefit: string;
  difficulty: ImplementationDifficulty;
  timeline: string;
  source: 'gemini' | 'evidence-rule';
}

export interface HindsightMemoryRecord {
  id: string;
  title: string;
  categoryId?: CategoryId;
  categoryName?: string;
  recordedAt: string;
  summary: string;
  memoryType: 'complaint' | 'insight' | 'recommendation' | 'comparison';
  previousRecommendation?: string;
  comparisonNote?: string;
}

export interface HindsightStatusResponse {
  configured: boolean;
  connected: boolean;
  endpointHost: string | null;
  lastCheckedAt: string;
  message: string;
}

export interface HindsightRecallResponse {
  configured: boolean;
  connected: boolean;
  memories: HindsightMemoryRecord[];
  message: string;
  recalledAt: string;
}

export interface ApiHealthResponse {
  status: 'ok';
  geminiConfigured: boolean;
  hindsightConfigured: boolean;
  backendMode: string;
}

export type AppScreen =
  | 'dashboard'
  | 'add-feedback'
  | 'analysis'
  | 'trends'
  | 'recommendations'
  | 'memory';

export type DataScopeFilter = 'all' | 'live' | 'sample';
export type TrendWeekRange = 5 | 6 | 7;
