import {
  AnalyzedReview,
  CategoryAggregate,
  CategoryId,
  ComputedTrendAlert,
  RecommendationItem,
  RepeatedIssueCluster,
  Severity,
  TrendWeekRange,
  WeeklyDataPoint,
} from '../models/feedback';
import { CATEGORY_DEFAULT_ACTIONS, CATEGORY_IDS, CATEGORY_MAP, FEEDBACK_CATEGORIES } from '../data/categories';

export interface DashboardMetrics {
  totalReviews: number;
  positiveReviews: number;
  negativeReviews: number;
  neutralReviews: number;
  satisfactionPct: number;
  mostReportedComplaint: { categoryId: CategoryId; name: string; count: number } | null;
  mostImprovedCategory: { categoryId: CategoryId; name: string; changePct: number | null; delta: number } | null;
  criticalIssuesCount: number;
  categoryAggregates: CategoryAggregate[];
  topComplaints: CategoryAggregate[];
  topStrengths: CategoryAggregate[];
  topKeywords: { word: string; count: number }[];
  repeatedComplaints: RepeatedIssueCluster[];
  emergingIssues: RepeatedIssueCluster[];
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function severityWeight(s: Severity): number {
  if (s === 'critical') return 4;
  if (s === 'high') return 3;
  if (s === 'medium') return 2;
  return 1;
}

export function computeDashboardMetrics(reviews: AnalyzedReview[]): DashboardMetrics {
  const totalReviews = reviews.length;
  let positiveReviews = 0;
  let negativeReviews = 0;
  let neutralReviews = 0;
  let criticalIssuesCount = 0;

  const keywordCounts = new Map<string, number>();

  const perCategory = new Map<
    CategoryId,
    {
      positive: number;
      negative: number;
      neutral: number;
      keywords: Map<string, number>;
      reviews: AnalyzedReview[];
      complaints: string[];
      strengths: string[];
    }
  >();

  FEEDBACK_CATEGORIES.forEach((cat) => {
    perCategory.set(cat.id, {
      positive: 0,
      negative: 0,
      neutral: 0,
      keywords: new Map(),
      reviews: [],
      complaints: [],
      strengths: [],
    });
  });

  const repeatedMap = new Map<
    string,
    {
      label: string;
      categoryId: CategoryId;
      count: number;
      maxSeverity: Severity;
      excerpts: string[];
      reviewIds: string[];
    }
  >();

  reviews.forEach((review) => {
    const { analysis } = review;
    if (analysis.overallSentiment === 'positive') positiveReviews += 1;
    else if (analysis.overallSentiment === 'negative') negativeReviews += 1;
    else neutralReviews += 1;

    if (analysis.severity === 'critical' || (analysis.severity === 'high' && analysis.overallSentiment === 'negative')) {
      criticalIssuesCount += 1;
    }

    analysis.keywords.forEach((kw) => {
      const clean = kw.trim().toLowerCase();
      if (clean.length > 1) {
        keywordCounts.set(clean, (keywordCounts.get(clean) || 0) + 1);
      }
    });

    const seenInReview = new Set<CategoryId>();
    analysis.categories.forEach((cls) => {
      const bucket = perCategory.get(cls.categoryId);
      if (!bucket) return;
      if (cls.sentiment === 'positive') bucket.positive += 1;
      else if (cls.sentiment === 'negative') bucket.negative += 1;
      else bucket.neutral += 1;

      if (!seenInReview.has(cls.categoryId)) {
        bucket.reviews.push(review);
        seenInReview.add(cls.categoryId);
      }

      analysis.keywords.forEach((kw) => {
        const clean = kw.trim().toLowerCase();
        if (clean.length > 1) {
          bucket.keywords.set(clean, (bucket.keywords.get(clean) || 0) + 1);
        }
      });

      if (cls.sentiment === 'negative' && cls.excerpt) {
        bucket.complaints.push(cls.excerpt);
      }
      if (cls.sentiment === 'positive' && cls.excerpt) {
        bucket.strengths.push(cls.excerpt);
      }
    });

    if (analysis.repeatedIssueGroup && analysis.overallSentiment !== 'positive') {
      const key = analysis.repeatedIssueGroup.trim().toLowerCase();
      const firstNegCat =
        analysis.categories.find((c) => c.sentiment === 'negative')?.categoryId ||
        analysis.categories[0]?.categoryId ||
        'customer_satisfaction';
      const existing = repeatedMap.get(key);
      if (existing) {
        existing.count += 1;
        if (severityWeight(analysis.severity) > severityWeight(existing.maxSeverity)) {
          existing.maxSeverity = analysis.severity;
        }
        if (existing.excerpts.length < 3) existing.excerpts.push(review.text);
        existing.reviewIds.push(review.id);
      } else {
        repeatedMap.set(key, {
          label: analysis.repeatedIssueGroup.trim(),
          categoryId: firstNegCat,
          count: 1,
          maxSeverity: analysis.severity,
          excerpts: [review.text],
          reviewIds: [review.id],
        });
      }
    }
  });

  const satisfactionPct = totalReviews > 0 ? Math.round((positiveReviews / totalReviews) * 100) : 0;

  const categoryAggregates: CategoryAggregate[] = FEEDBACK_CATEGORIES.map((category) => {
    const bucket = perCategory.get(category.id)!;
    const total = bucket.positive + bucket.negative + bucket.neutral;
    const topKeywords = Array.from(bucket.keywords.entries())
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const negativeRate = total > 0 ? Math.round((bucket.negative / total) * 100) : 0;
    const positiveRate = total > 0 ? Math.round((bucket.positive / total) * 100) : 0;

    let explanation = `No customer reviews currently mention ${category.name}.`;
    if (total > 0) {
      if (bucket.negative > bucket.positive) {
        explanation = `${category.name} is trending negative with ${bucket.negative} of ${total} mentions raising concerns (${negativeRate}%). Focus remediation on the highlighted complaints.`;
      } else if (bucket.positive > bucket.negative) {
        explanation = `${category.name} is a net strength with ${bucket.positive} of ${total} positive mentions (${positiveRate}%). Protect current standards as volume grows.`;
      } else {
        explanation = `${category.name} receives mixed feedback (${bucket.positive} positive, ${bucket.negative} negative, ${bucket.neutral} neutral), indicating inconsistent execution.`;
      }
    }

    return {
      category,
      total,
      positive: bucket.positive,
      negative: bucket.negative,
      neutral: bucket.neutral,
      negativeRate,
      positiveRate,
      topKeywords,
      representativeReviews: bucket.reviews.slice(0, 6),
      commonComplaints: bucket.complaints.slice(0, 4),
      commonStrengths: bucket.strengths.slice(0, 4),
      suggestedImprovement: CATEGORY_DEFAULT_ACTIONS[category.id],
      explanation,
    };
  });

  const topComplaints = [...categoryAggregates]
    .filter((c) => c.negative > 0)
    .sort((a, b) => b.negative - a.negative || b.negativeRate - a.negativeRate)
    .slice(0, 5);

  const topStrengths = [...categoryAggregates]
    .filter((c) => c.positive > 0)
    .sort((a, b) => b.positive - a.positive || b.positiveRate - a.positiveRate)
    .slice(0, 5);

  const mostReportedComplaint =
    topComplaints.length > 0
      ? {
          categoryId: topComplaints[0].category.id,
          name: topComplaints[0].category.name,
          count: topComplaints[0].negative,
        }
      : null;

  // Most improved category: compare last 2 weeks vs prior 2 weeks from dataset
  const weekly6 = computeWeeklyTrends(reviews, 6);
  let bestImproved: { categoryId: CategoryId; name: string; changePct: number | null; delta: number } | null = null;
  if (totalReviews >= 4 && weekly6.length >= 4) {
    const earlier = weekly6.slice(0, 3);
    const recent = weekly6.slice(3, 6);
    FEEDBACK_CATEGORIES.forEach((cat) => {
      const prevNeg = earlier.reduce((sum, w) => sum + w.categoryNegative[cat.id], 0);
      const currNeg = recent.reduce((sum, w) => sum + w.categoryNegative[cat.id], 0);
      const prevPos = earlier.reduce(
        (sum, w) => sum + Math.max(0, w.categoryTotal[cat.id] - w.categoryNegative[cat.id]),
        0,
      );
      const currPos = recent.reduce(
        (sum, w) => sum + Math.max(0, w.categoryTotal[cat.id] - w.categoryNegative[cat.id]),
        0,
      );
      const delta = prevNeg - currNeg + (currPos - prevPos) * 0.5;
      if (delta > 0 && (prevNeg > 0 || currPos > prevPos)) {
        const changePct = prevNeg > 0 ? Math.round(((prevNeg - currNeg) / prevNeg) * 100) : null;
        if (!bestImproved || delta > bestImproved.delta) {
          bestImproved = {
            categoryId: cat.id,
            name: cat.name,
            changePct,
            delta,
          };
        }
      }
    });
  }

  const repeatedComplaints: RepeatedIssueCluster[] = Array.from(repeatedMap.values())
    .filter((entry) => entry.count >= 2)
    .sort((a, b) => b.count - a.count || severityWeight(b.maxSeverity) - severityWeight(a.maxSeverity))
    .map((e) => ({
      label: e.label,
      categoryId: e.categoryId,
      categoryName: CATEGORY_MAP[e.categoryId]?.name || e.categoryId,
      count: e.count,
      severity: e.maxSeverity,
      exampleExcerpts: e.excerpts,
      sampleReviewIds: e.reviewIds,
    }));

  // Emerging issues: complaints appearing only in the last 14 days
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 14);
  const cutoffStr = cutoffDate.toISOString().slice(0, 10);

  const emergingMap = new Map<string, RepeatedIssueCluster>();
  reviews
    .filter((r) => r.date >= cutoffStr && r.analysis.overallSentiment === 'negative')
    .forEach((r) => {
      const label = r.analysis.repeatedIssueGroup || r.analysis.actualComplaint;
      if (!label) return;
      const hadEarlier = reviews.some(
        (other) =>
          other.date < cutoffStr &&
          other.analysis.overallSentiment === 'negative' &&
          (other.analysis.repeatedIssueGroup === r.analysis.repeatedIssueGroup && Boolean(r.analysis.repeatedIssueGroup)),
      );
      if (!hadEarlier) {
        const catId =
          r.analysis.categories.find((c) => c.sentiment === 'negative')?.categoryId || 'customer_satisfaction';
        const key = label.toLowerCase().slice(0, 40);
        const existing = emergingMap.get(key);
        if (existing) {
          existing.count += 1;
          existing.sampleReviewIds.push(r.id);
          if (existing.exampleExcerpts.length < 2) existing.exampleExcerpts.push(r.text);
        } else {
          emergingMap.set(key, {
            label: label.length > 52 ? `${label.slice(0, 50)}…` : label,
            categoryId: catId,
            categoryName: CATEGORY_MAP[catId]?.name || catId,
            count: 1,
            severity: r.analysis.severity,
            exampleExcerpts: [r.text],
            sampleReviewIds: [r.id],
          });
        }
      }
    });

  const topKeywords = Array.from(keywordCounts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return {
    totalReviews,
    positiveReviews,
    negativeReviews,
    neutralReviews,
    satisfactionPct,
    mostReportedComplaint,
    mostImprovedCategory: bestImproved,
    criticalIssuesCount,
    categoryAggregates,
    topComplaints,
    topStrengths,
    topKeywords,
    repeatedComplaints,
    emergingIssues: Array.from(emergingMap.values()).slice(0, 5),
  };
}

export function computeWeeklyTrends(reviews: AnalyzedReview[], weekCount: TrendWeekRange): WeeklyDataPoint[] {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const buckets: WeeklyDataPoint[] = [];

  for (let i = weekCount - 1; i >= 0; i--) {
    const end = new Date(today);
    end.setDate(today.getDate() - i * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);

    const startStr = start.toISOString().slice(0, 10);
    const endStr = end.toISOString().slice(0, 10);

    const categoryNegative = CATEGORY_IDS.reduce((acc, id) => {
      acc[id] = 0;
      return acc;
    }, {} as Record<CategoryId, number>);

    const categoryTotal = CATEGORY_IDS.reduce((acc, id) => {
      acc[id] = 0;
      return acc;
    }, {} as Record<CategoryId, number>);

    const inBucket = reviews.filter((r) => r.date >= startStr && r.date <= endStr);
    let positive = 0;
    let negative = 0;
    let neutral = 0;

    inBucket.forEach((r) => {
      if (r.analysis.overallSentiment === 'positive') positive += 1;
      else if (r.analysis.overallSentiment === 'negative') negative += 1;
      else neutral += 1;

      r.analysis.categories.forEach((c) => {
        categoryTotal[c.categoryId] += 1;
        if (c.sentiment === 'negative') categoryNegative[c.categoryId] += 1;
      });
    });

    const weekNumber = weekCount - i;
    buckets.push({
      weekNumber,
      weekLabel: `Week ${weekNumber}`,
      startDate: startStr,
      endDate: endStr,
      rangeLabel: `${formatShortDate(start)} – ${formatShortDate(end)}`,
      totalReviews: inBucket.length,
      positive,
      negative,
      neutral,
      satisfactionPct: inBucket.length > 0 ? Math.round((positive / inBucket.length) * 100) : null,
      categoryNegative,
      categoryTotal,
    });
  }

  return buckets;
}

export function computeTrendAlerts(weeklyPoints: WeeklyDataPoint[]): ComputedTrendAlert[] {
  if (weeklyPoints.length < 2) return [];

  const splitIdx = Math.floor(weeklyPoints.length / 2);
  const earlierWeeks = weeklyPoints.slice(0, splitIdx);
  const recentWeeks = weeklyPoints.slice(splitIdx);
  const alerts: ComputedTrendAlert[] = [];

  FEEDBACK_CATEGORIES.forEach((cat) => {
    const prevNeg = earlierWeeks.reduce((s, w) => s + w.categoryNegative[cat.id], 0);
    const currNeg = recentWeeks.reduce((s, w) => s + w.categoryNegative[cat.id], 0);
    const totalNeg = prevNeg + currNeg;
    if (totalNeg === 0) return;

    const prevPerWeek = prevNeg / earlierWeeks.length;
    const currPerWeek = currNeg / recentWeeks.length;

    let direction: ComputedTrendAlert['direction'] = 'stable';
    let changePct: number | null = null;
    let dataSufficient = false;
    let summary = '';

    if (prevNeg === 0 && currNeg > 0) {
      direction = 'emerging';
      dataSufficient = false;
      summary = `${currNeg} new ${cat.name.toLowerCase()} complaint${currNeg === 1 ? '' : 's'} appeared in the latest ${recentWeeks.length} weeks (none in the earlier period).`;
    } else if (prevNeg > 0 && currNeg > prevNeg && currPerWeek > prevPerWeek * 1.15) {
      direction = 'worsening';
      dataSufficient = prevNeg >= 2;
      changePct = dataSufficient ? Math.round(((currPerWeek - prevPerWeek) / prevPerWeek) * 100) : null;
      summary =
        dataSufficient && changePct !== null
          ? `${cat.name} complaints rose by ${changePct}% compared to the earlier period (${prevNeg} → ${currNeg} mentions).`
          : `${cat.name} complaints increased from ${prevNeg} to ${currNeg} mentions (baseline too small for reliable %).`;
    } else if (prevNeg > 0 && currPerWeek < prevPerWeek * 0.85) {
      direction = currNeg === 0 ? 'positive_result' : 'improving';
      dataSufficient = prevNeg >= 2;
      changePct = dataSufficient ? Math.round(((currPerWeek - prevPerWeek) / prevPerWeek) * 100) : null;
      summary =
        dataSufficient && changePct !== null
          ? `${cat.name} complaints decreased by ${Math.abs(changePct)}% (${prevNeg} → ${currNeg} mentions), showing measurable progress.`
          : `${cat.name} complaints dropped from ${prevNeg} to ${currNeg} mentions.`;
    } else if (currNeg >= 2 && prevNeg >= 2) {
      direction = 'unresolved';
      dataSufficient = true;
      changePct = Math.round(((currPerWeek - prevPerWeek) / prevPerWeek) * 100);
      summary = `${cat.name} remains an unresolved recurring issue across both periods (${prevNeg} earlier vs ${currNeg} recent mentions).`;
    } else {
      return;
    }

    alerts.push({
      id: `trend-${cat.id}`,
      categoryId: cat.id,
      categoryName: cat.name,
      direction,
      previousCount: prevNeg,
      currentCount: currNeg,
      changePct,
      dataSufficient,
      summary,
      suggestion: CATEGORY_DEFAULT_ACTIONS[cat.id],
    });
  });

  const priorityOrder: Record<ComputedTrendAlert['direction'], number> = {
    worsening: 0,
    emerging: 1,
    unresolved: 2,
    improving: 3,
    positive_result: 4,
    stable: 5,
  };

  return alerts.sort((a, b) => priorityOrder[a.direction] - priorityOrder[b.direction]);
}

export function buildEvidenceRecommendations(metrics: DashboardMetrics): RecommendationItem[] {
  const items: RecommendationItem[] = [];
  if (metrics.totalReviews === 0) return items;

  const negSorted = [...metrics.categoryAggregates]
    .filter((c) => c.negative > 0)
    .sort((a, b) => b.negative - a.negative || b.negativeRate - a.negativeRate);

  negSorted.forEach((agg) => {
    const id = agg.category.id;
    const evidence = agg.representativeReviews
      .filter((r) => r.analysis.categories.some((c) => c.categoryId === id && c.sentiment === 'negative'))
      .slice(0, 2)
      .map((r) => `"${r.text}"`);

    if (agg.negative >= 4 || (agg.negative >= 3 && agg.negativeRate >= 65)) {
      items.push({
        id: `rule-high-${id}`,
        section: 'high',
        title: `${agg.category.name} Remediation`,
        categoryId: id,
        categoryName: agg.category.name,
        identifiedProblem: `${agg.negative} negative mentions (${agg.negativeRate}% of ${agg.category.name} feedback) signal a critical friction point affecting customer trust.`,
        supportingEvidence: evidence,
        suggestedAction: CATEGORY_DEFAULT_ACTIONS[id],
        expectedBenefit: 'Rapidly lowers urgent complaints, replacement costs, and customer churn risk.',
        difficulty: id === 'packaging' || id === 'order_accuracy' ? 'Easy' : 'Moderate',
        timeline: 'Immediate (1–2 weeks)',
        source: 'evidence-rule',
      });
    } else if (agg.negative >= 2) {
      items.push({
        id: `rule-med-${id}`,
        section: 'medium',
        title: `Improve ${agg.category.name}`,
        categoryId: id,
        categoryName: agg.category.name,
        identifiedProblem: `${agg.negative} recurring negative mentions indicate inconsistent execution in ${agg.category.name}.`,
        supportingEvidence: evidence,
        suggestedAction: CATEGORY_DEFAULT_ACTIONS[id],
        expectedBenefit: 'Eliminates repeat friction points and steadies weekly satisfaction.',
        difficulty: 'Moderate',
        timeline: 'Near term (2–4 weeks)',
        source: 'evidence-rule',
      });
    } else if (agg.negative === 1) {
      items.push({
        id: `rule-low-${id}`,
        section: 'low',
        title: `Fine-tune ${agg.category.name}`,
        categoryId: id,
        categoryName: agg.category.name,
        identifiedProblem: `1 isolated negative mention in ${agg.category.name} worth monitoring before it spreads.`,
        supportingEvidence: evidence,
        suggestedAction: CATEGORY_DEFAULT_ACTIONS[id],
        expectedBenefit: 'Prevents isolated mistakes from becoming repeat complaints.',
        difficulty: 'Easy',
        timeline: 'Next cycle (4–6 weeks)',
        source: 'evidence-rule',
      });
    }
  });

  // Growth opportunities grounded in feedback (variety, pricing bundles, stock, communication)
  const growthTargets: CategoryId[] = ['product_variety', 'pricing', 'product_value', 'availability_stock', 'communication'];
  growthTargets.forEach((catId) => {
    const agg = metrics.categoryAggregates.find((c) => c.category.id === catId);
    if (!agg || agg.total === 0) return;
    if (catId === 'product_variety' || (agg.negative > 0 && agg.positive >= 1)) {
      items.push({
        id: `rule-growth-${catId}`,
        section: 'growth',
        title: `Growth Opportunity: ${agg.category.name}`,
        categoryId: catId,
        categoryName: agg.category.name,
        identifiedProblem: `Customers are actively referencing ${agg.category.name} (${agg.total} mentions), creating a clear opening to lift repeat purchases.`,
        supportingEvidence: agg.representativeReviews.slice(0, 2).map((r) => `"${r.text}"`),
        suggestedAction:
          catId === 'product_variety'
            ? 'Pilot 2–3 requested variants (such as caffeine-free or dietary choices) and promote them to repeat buyers.'
            : CATEGORY_DEFAULT_ACTIONS[catId],
        expectedBenefit: 'Expands basket size, retention, and organic word-of-mouth referrals.',
        difficulty: 'Moderate',
        timeline: '4–8 weeks',
        source: 'evidence-rule',
      });
    }
  });

  // Positive feedback opportunities (strengths to protect and amplify)
  metrics.topStrengths.slice(0, 3).forEach((agg) => {
    items.push({
      id: `rule-strength-${agg.category.id}`,
      section: 'strength',
      title: `Protect Strength: ${agg.category.name}`,
      categoryId: agg.category.id,
      categoryName: agg.category.name,
      identifiedProblem: `Customers repeatedly praise ${agg.category.name} (${agg.positive} positive mentions, ${agg.positiveRate}% positive).`,
      supportingEvidence: agg.representativeReviews
        .filter((r) => r.analysis.categories.some((c) => c.categoryId === agg.category.id && c.sentiment === 'positive'))
        .slice(0, 2)
        .map((r) => `"${r.text}"`),
      suggestedAction: `Feature verified customer praise for ${agg.category.name.toLowerCase()} in storefront copy and document the daily habits keeping standards high.`,
      expectedBenefit: 'Sustains loyalty and differentiates your business from local competitors.',
      difficulty: 'Easy',
      timeline: 'Ongoing',
      source: 'evidence-rule',
    });
  });

  return items;
}
