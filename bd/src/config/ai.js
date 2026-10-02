/**
 * AI-assisted content: configuration. Everything is read from the environment
 * on the server; nothing here is sent to the browser.
 *
 *   AI_CONTENT_ENABLED=true          turn generation on (off by default)
 *   AI_PROVIDER=anthropic            which provider adapter to use
 *   AI_MODEL=claude-opus-5-5         model id for that provider
 *   AI_EFFORT=medium                 provider effort level (Anthropic: low|medium|high|xhigh|max)
 *   AI_MAX_TOKENS=16000              output cap per generation
 *   ANTHROPIC_API_KEY=...            the provider's own credential (read by its SDK)
 *   AI_DAILY_GENERATION_LIMIT=200    generations per day across all admins
 *   AI_RATE_LIMIT=10                 generations per admin per minute
 *   AI_BULK_GENERATION_ENABLED=false allow queued bulk generation
 *   AI_BULK_MAX_ITEMS=50             items per bulk job
 */

const flag = (name, fallback = false) => {
  const v = process.env[name];
  return v == null || v === '' ? fallback : v === 'true';
};
const int = (name, fallback) => {
  const v = Number.parseInt(process.env[name], 10);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

// Read on use: app.js loads .env after imports are evaluated.
export const aiConfig = () => ({
  enabled: flag('AI_CONTENT_ENABLED'),
  provider: process.env.AI_PROVIDER || 'anthropic',
  model: process.env.AI_MODEL || 'claude-opus-5-5',
  effort: process.env.AI_EFFORT || 'medium',
  maxTokens: int('AI_MAX_TOKENS', 16000),
  dailyLimit: int('AI_DAILY_GENERATION_LIMIT', 200),
  perMinute: int('AI_RATE_LIMIT', 10),
  bulkEnabled: flag('AI_BULK_GENERATION_ENABLED'),
  bulkMaxItems: int('AI_BULK_MAX_ITEMS', 50),
});

/** USD per million tokens, for cost estimates in the usage log (input, output). */
export const MODEL_PRICES = {
  'claude-opus-5-5': [4, 20],
  'claude-sonnet-5-5': [2, 10],
  'claude-haiku-4-5': [1, 5],
};

export const CONTENT_STATUSES = ['draft', 'pending_review', 'approved', 'published', 'rejected', 'archived'];
