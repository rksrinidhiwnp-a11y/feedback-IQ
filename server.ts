import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

const CATEGORY_CATALOG = [
  'product_quality: Product Quality — Product quality, durability, freshness, and defects.',
  'staff_behaviour: Staff Behaviour — Staff friendliness, professionalism, and customer service.',
  'waiting_time: Waiting Time — Delays, queues, and service speed.',
  'order_accuracy: Order Accuracy — Incorrect orders, missing items, and order mistakes.',
  'packaging: Packaging — Packaging quality, safety, and presentation.',
  'pricing: Pricing — Affordability, expensive products, discounts, and value for money.',
  'product_damage: Product Damage — Broken, damaged, defective, or spoiled products.',
  'delivery_experience: Delivery Experience — Late delivery, delivery delays, and delivery behaviour.',
  'cleanliness_hygiene: Cleanliness and Hygiene — Store cleanliness, hygiene, and sanitation.',
  'customer_support: Customer Support — Response time, complaint handling, and support quality.',
  'availability_stock: Availability and Stock — Out-of-stock products and product availability.',
  'product_variety: Product Variety — Limited choices, variety, and availability of options.',
  'payment_experience: Payment Experience — Payment failures, billing problems, and refund delays.',
  'website_app_experience: Website and App Experience — Navigation, usability, bugs, and loading speed.',
  'return_refund_experience: Return and Refund Experience — Return policies, refund delays, and exchange issues.',
  'communication: Communication — Updates, notifications, and communication quality.',
  'order_processing: Order Processing — Order confirmation, preparation, and processing delays.',
  'customer_satisfaction: Customer Satisfaction — Overall satisfaction and customer expectations.',
  'staff_knowledge: Staff Knowledge — Product knowledge and ability to answer questions.',
  'product_value: Product Value — Whether the product meets customer expectations and its price.',
];

const VALID_CATEGORY_IDS = new Set([
  'product_quality',
  'staff_behaviour',
  'waiting_time',
  'order_accuracy',
  'packaging',
  'pricing',
  'product_damage',
  'delivery_experience',
  'cleanliness_hygiene',
  'customer_support',
  'availability_stock',
  'product_variety',
  'payment_experience',
  'website_app_experience',
  'return_refund_experience',
  'communication',
  'order_processing',
  'customer_satisfaction',
  'staff_knowledge',
  'product_value',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getHindsightConfig(): { url: string; apiKey: string | null } | null {
  const rawUrl = process.env.HINDSIGHT_API_URL?.trim();
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    // Block cloud metadata and private link-local addresses
    if (
      hostname === '169.254.169.254' ||
      hostname === 'metadata.google.internal' ||
      hostname === '0.0.0.0'
    ) {
      return null;
    }
    return {
      url: rawUrl.replace(/\/+$/, ''),
      apiKey: process.env.HINDSIGHT_API_KEY?.trim() || null,
    };
  } catch {
    return null;
  }
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'The Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API quota reached. Please wait a moment and retry, or check your billing tier in Settings > Secrets.',
    };
  }
  if (raw.includes('JSON')) {
    return {
      status: 502,
      message: 'The AI returned an unexpected response format. Please retry the analysis.',
    };
  }
  return {
    status: 502,
    message: 'Unable to complete AI analysis right now. Please try again shortly.',
  };
}

function safeParseJson<T>(text: string | undefined): T {
  if (!text) throw new Error('Empty JSON output from model');
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate) as T;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Health and integration readiness endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const geminiConfigured = getGeminiClient() !== null;
  const hindsightConfigured = getHindsightConfig() !== null;
  res.json({
    status: 'ok',
    geminiConfigured,
    hindsightConfigured,
    backendMode: 'express-gemini',
  });
});

// Analyze a batch of customer reviews across 20 categories
app.post('/api/analyze-reviews', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to run live AI analysis.',
      });
      return;
    }

    const body = req.body as {
      reviews?: Array<{
        id?: unknown;
        text?: unknown;
        customerName?: unknown;
        date?: unknown;
        productOrService?: unknown;
      }>;
    };

    if (!Array.isArray(body?.reviews) || body.reviews.length === 0) {
      res.status(400).json({ error: 'Provide at least one review to analyze.' });
      return;
    }

    if (body.reviews.length > 25) {
      res.status(400).json({ error: 'Please submit up to 25 reviews per batch.' });
      return;
    }

    const sanitizedReviews = body.reviews
      .map((item, idx) => {
        const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 2000) : '';
        if (!text) return null;
        return {
          id:
            typeof item?.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 80)
              : `rev-${idx + 1}`,
          text,
          customerName:
            typeof item?.customerName === 'string'
              ? item.customerName.trim().slice(0, 100) || undefined
              : undefined,
          date:
            typeof item?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
              ? item.date
              : new Date().toISOString().slice(0, 10),
          productOrService:
            typeof item?.productOrService === 'string'
              ? item.productOrService.trim().slice(0, 120) || undefined
              : undefined,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (sanitizedReviews.length === 0) {
      res.status(400).json({ error: 'All submitted reviews were empty.' });
      return;
    }

    const systemInstruction = `You are FeedbackIQ, a senior customer experience analyst for small businesses.
Analyze each customer review across the following 20 categories ONLY (use exact snake_case IDs):
${CATEGORY_CATALOG.join('\n')}

Rules:
- A single review can belong to MULTIPLE categories. Do NOT force a review into just one category.
- Recognize synonyms and paraphrases (e.g., "arrived two days late", "delivery took too long", "package delayed" -> delivery_experience).
- Capture mixed sentiment accurately: if a review praises staff but criticizes delivery, assign staff_behaviour as positive and delivery_experience as negative.
- Detect repeated complaint patterns across the batch and give matching repeated complaints the same concise repeatedIssueGroup label (e.g., "Late Delivery", "Damaged Parcel", "Slow Support Reply").
- Keep explanations concise, plain-language business prose (1–2 sentences).
- Return ONLY valid JSON matching the requested schema.`;

    const promptPayload = JSON.stringify(
      sanitizedReviews.map((r) => ({
        id: r.id,
        text: r.text,
        productOrService: r.productOrService || null,
        date: r.date,
      })),
    );

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: `Analyze these customer reviews:\n${promptPayload}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            analyses: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  reviewId: { type: 'string' },
                  overallSentiment: { type: 'string', enum: ['positive', 'negative', 'neutral'] },
                  categories: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        categoryId: { type: 'string' },
                        sentiment: { type: 'string', enum: ['positive', 'negative', 'neutral'] },
                        excerpt: { type: 'string' },
                      },
                      required: ['categoryId', 'sentiment', 'excerpt'],
                    },
                  },
                  keywords: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  actualComplaint: { type: ['string', 'null'] },
                  positiveExperience: { type: ['string', 'null'] },
                  severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
                  urgencyScore: { type: 'integer' },
                  isRepeatedComplaint: { type: 'boolean' },
                  repeatedIssueGroup: { type: ['string', 'null'] },
                  explanation: { type: 'string' },
                },
                required: [
                  'reviewId',
                  'overallSentiment',
                  'categories',
                  'keywords',
                  'actualComplaint',
                  'positiveExperience',
                  'severity',
                  'urgencyScore',
                  'isRepeatedComplaint',
                  'repeatedIssueGroup',
                  'explanation',
                ],
              },
            },
          },
          required: ['analyses'],
        },
      },
    });

    const parsed = safeParseJson<{
      analyses: Array<{
        reviewId: string;
        overallSentiment: 'positive' | 'negative' | 'neutral';
        categories: Array<{
          categoryId: string;
          sentiment: 'positive' | 'negative' | 'neutral';
          excerpt: string;
        }>;
        keywords: string[];
        actualComplaint: string | null;
        positiveExperience: string | null;
        severity: 'low' | 'medium' | 'high' | 'critical';
        urgencyScore: number;
        isRepeatedComplaint: boolean;
        repeatedIssueGroup: string | null;
        explanation: string;
      }>;
    }>(interaction.output_text);

    const now = new Date().toISOString();
    const cleaned = (parsed.analyses || []).map((a) => ({
      ...a,
      categories: (a.categories || []).filter((c) => VALID_CATEGORY_IDS.has(c.categoryId)),
      keywords: (a.keywords || []).slice(0, 8),
      urgencyScore: Math.max(1, Math.min(10, Math.round(Number(a.urgencyScore) || 3))),
      analyzedBy: 'gemini' as const,
      analyzedAt: now,
    }));

    res.json({ analyses: cleaned, model: MODEL_NAME });
  } catch (err) {
    console.error('Error in /api/analyze-reviews:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// Generate prioritized business recommendations from real aggregated feedback
app.post('/api/recommendations', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to generate AI recommendations.',
      });
      return;
    }

    const body = req.body as {
      totalReviews?: number;
      satisfactionPct?: number;
      categorySummary?: unknown[];
      sampleComplaints?: unknown[];
      sampleStrengths?: unknown[];
    };

    if (!Array.isArray(body?.categorySummary) || body.categorySummary.length === 0) {
      res.status(400).json({ error: 'Analyzed category metrics are required to generate recommendations.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: `You are a practical customer experience consultant for small businesses.
Generate concrete, evidence-backed recommendations organized into 5 sections:
- high: Critical issues needing immediate attention
- medium: Problems to address soon
- low: Small improvements that lift satisfaction
- growth: Business growth opportunities (retention, loyalty, sales)
- strength: Positive feedback opportunities (what customers appreciate & how to keep doing it)

Rules:
- Base EVERY recommendation strictly on the provided category metrics and review excerpts. Never invent problems that are not in the data.
- Use exact snake_case categoryId values from the provided summary.
- Keep language clear, specific, and practical for a small business owner.
- Include 2–3 recommendations for high/medium/strength where supported, and 1–2 for low/growth.`,
      input: JSON.stringify({
        totalReviews: Number(body.totalReviews) || 0,
        satisfactionPct: Number(body.satisfactionPct) || 0,
        categorySummary: body.categorySummary.slice(0, 20),
        sampleComplaints: Array.isArray(body.sampleComplaints) ? body.sampleComplaints.slice(0, 18) : [],
        sampleStrengths: Array.isArray(body.sampleStrengths) ? body.sampleStrengths.slice(0, 12) : [],
      }),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  section: { type: 'string', enum: ['high', 'medium', 'low', 'growth', 'strength'] },
                  title: { type: 'string' },
                  categoryId: { type: 'string' },
                  identifiedProblem: { type: 'string' },
                  supportingEvidence: { type: 'array', items: { type: 'string' } },
                  suggestedAction: { type: 'string' },
                  expectedBenefit: { type: 'string' },
                  difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Complex'] },
                  timeline: { type: 'string' },
                },
                required: [
                  'section',
                  'title',
                  'categoryId',
                  'identifiedProblem',
                  'supportingEvidence',
                  'suggestedAction',
                  'expectedBenefit',
                  'difficulty',
                  'timeline',
                ],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const parsed = safeParseJson<{
      recommendations: Array<{
        section: 'high' | 'medium' | 'low' | 'growth' | 'strength';
        title: string;
        categoryId: string;
        identifiedProblem: string;
        supportingEvidence: string[];
        suggestedAction: string;
        expectedBenefit: string;
        difficulty: 'Easy' | 'Moderate' | 'Complex';
        timeline: string;
      }>;
    }>(interaction.output_text);

    const sanitized = (parsed.recommendations || []).filter((r) => VALID_CATEGORY_IDS.has(r.categoryId));
    res.json({ recommendations: sanitized, model: MODEL_NAME });
  } catch (err) {
    console.error('Error in /api/recommendations:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// Generate plain-language trend intelligence across 5–7 weeks
app.post('/api/trend-insights', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to generate AI trend insights.',
      });
      return;
    }

    const body = req.body as {
      weekRange?: number;
      weeklyPoints?: unknown[];
      categoryTrends?: unknown[];
    };

    if (!Array.isArray(body?.weeklyPoints) || body.weeklyPoints.length === 0) {
      res.status(400).json({ error: 'Weekly trend data is required.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: `You are FeedbackIQ's trend intelligence analyst.
Compare the supplied weekly customer feedback metrics (5, 6, or 7 weeks) and explain:
- Which categories are improving
- Which categories are getting worse
- Which complaints are increasing or decreasing
- Which problems remain unresolved across multiple weeks
- Which issues appeared suddenly
- Which improvements are showing positive results

STRICT HONESTY RULE:
- Mention percentage changes ONLY when the previous comparison period count is >= 1. If previous count is 0, say it is a new emergence without inventing a percentage.
- Keep executiveSummary crisp (3–4 sentences max) in simple business language.`,
      input: JSON.stringify({
        weekRange: Number(body.weekRange) || body.weeklyPoints.length,
        weeklyPoints: body.weeklyPoints.slice(0, 7),
        categoryTrends: Array.isArray(body.categoryTrends) ? body.categoryTrends.slice(0, 20) : [],
      }),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            highlights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    enum: ['improving', 'worsening', 'unresolved', 'emerging', 'positive_result'],
                  },
                  category: { type: 'string' },
                  insight: { type: 'string' },
                  action: { type: 'string' },
                },
                required: ['type', 'category', 'insight', 'action'],
              },
            },
          },
          required: ['executiveSummary', 'highlights'],
        },
      },
    });

    const parsed = safeParseJson<{
      executiveSummary: string;
      highlights: Array<{
        type: 'improving' | 'worsening' | 'unresolved' | 'emerging' | 'positive_result';
        category: string;
        insight: string;
        action: string;
      }>;
    }>(interaction.output_text);

    res.json({ ...parsed, model: MODEL_NAME });
  } catch (err) {
    console.error('Error in /api/trend-insights:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// Hindsight Memory Insights — server-side proxy preserving honest integration behavior
app.get('/api/hindsight/status', async (_req: Request, res: Response) => {
  const cfg = getHindsightConfig();
  const now = new Date().toISOString();

  if (!cfg) {
    res.json({
      configured: false,
      connected: false,
      endpointHost: null,
      lastCheckedAt: now,
      message:
        'Hindsight service endpoint is not configured in this environment. Set HINDSIGHT_API_URL (and optional HINDSIGHT_API_KEY) on the server to retrieve live historical memories.',
    });
    return;
  }

  let host: string | null = null;
  try {
    host = new URL(cfg.url).host;
  } catch {
    host = null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
    const response = await fetch(`${cfg.url}/health`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (response.ok) {
      res.json({
        configured: true,
        connected: true,
        endpointHost: host,
        lastCheckedAt: now,
        message: 'Connected to Hindsight memory service.',
      });
    } else {
      res.json({
        configured: true,
        connected: false,
        endpointHost: host,
        lastCheckedAt: now,
        message: `Hindsight service responded with HTTP ${response.status}. Verify service availability.`,
      });
    }
  } catch {
    res.json({
      configured: true,
      connected: false,
      endpointHost: host,
      lastCheckedAt: now,
      message: 'Could not reach the configured Hindsight endpoint. Please check the server and retry.',
    });
  }
});

app.post('/api/hindsight/recall', async (req: Request, res: Response) => {
  const cfg = getHindsightConfig();
  const now = new Date().toISOString();

  if (!cfg) {
    res.status(503).json({
      configured: false,
      connected: false,
      memories: [],
      recalledAt: now,
      message:
        'Hindsight integration is not configured on the server. Memory Insights will not fabricate historical memories or replace Hindsight with local storage.',
    });
    return;
  }

  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 400) : 'customer feedback insights';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const upstream = await fetch(`${cfg.url}/v1/memories/recall`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      res.status(502).json({
        configured: true,
        connected: false,
        memories: [],
        recalledAt: now,
        message: `Hindsight recall returned HTTP ${upstream.status}.`,
      });
      return;
    }

    const data = (await upstream.json()) as { memories?: unknown[] };
    res.json({
      configured: true,
      connected: true,
      memories: Array.isArray(data.memories) ? data.memories : [],
      recalledAt: now,
      message: 'Retrieved historical insights from Hindsight.',
    });
  } catch {
    res.status(502).json({
      configured: true,
      connected: false,
      memories: [],
      recalledAt: now,
      message: 'Hindsight service is temporarily unreachable. Please retry in a moment.',
    });
  }
});

async function startServer() {
  const runningFromDist = path.basename(__dirname) === 'dist';
  const isProd = process.env.NODE_ENV === 'production' || runningFromDist;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = runningFromDist ? __dirname : path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FeedbackIQ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FeedbackIQ server:', err);
  process.exit(1);
});
