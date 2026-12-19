import { HindsightRecallResponse, HindsightStatusResponse } from '../models/feedback';
import { apiRequest } from './apiClient';

export const hindsightService = {
  getStatus(): Promise<HindsightStatusResponse> {
    return apiRequest<HindsightStatusResponse>('/hindsight/status');
  },

  recallMemories(query: string): Promise<HindsightRecallResponse> {
    return apiRequest<HindsightRecallResponse>('/hindsight/recall', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },
};
