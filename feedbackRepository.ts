import { AnalyzedReview } from '../models/feedback';
import { buildSampleReviews } from '../data/sampleReviews';

const LIVE_STORAGE_KEY = 'feedbackiq_live_reviews_v2';
const SAMPLE_ENABLED_KEY = 'feedbackiq_sample_enabled_v2';

export const feedbackRepository = {
  loadLiveReviews(): AnalyzedReview[] {
    try {
      const raw = window.localStorage.getItem(LIVE_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveLiveReviews(reviews: AnalyzedReview[]): void {
    try {
      const onlyLive = reviews.filter((r) => r.source === 'live');
      window.localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify(onlyLive));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  isSampleEnabled(): boolean {
    try {
      const raw = window.localStorage.getItem(SAMPLE_ENABLED_KEY);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  },

  setSampleEnabled(enabled: boolean): void {
    try {
      window.localStorage.setItem(SAMPLE_ENABLED_KEY, String(enabled));
    } catch {
      // Ignore storage errors gracefully
    }
  },

  loadSampleReviews(): AnalyzedReview[] {
    return buildSampleReviews();
  },
};
