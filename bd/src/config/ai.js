/**
 * AI content configuration. Everything is server-side; nothing here is sent
 * to the browser except the non-secret summary from aiConfigSummary().
 *
 * Read on use (functions, not constants): app.js loads .env after imports.
 *
 *   AI_CONTENT_ENABLED          'true' to allow generation at all (default off)
 *   AI_PROVIDER                 'anthropic' (default) | 'mock' (local testing only)
 *   AI_MODEL                    default 'claude-sonnet-5-5'
 *   ANTHROPIC_API_KEY           required for the anthropic provider
 *   AI_MAX_TOKENS               output cap per request (default 2000)
 *   AI_RATE_LIMIT               generations per admin per 10 minutes (default 20)
 *   AI_DAILY_TOKEN_BUDGET       input+output tokens per day, all admins (default 1,000,000)
 *   AI_BULK_GENERATION_ENABLED  'true' to allow bulk jobs (default off)
 *   AI_BULK_MAX_ITEMS           items per bulk job (default 200)
 *   AI_PRICE_INPUT_PER_MTOK     USD per million input tokens, for cost estimates (unset = no estimate)
 *   AI_PRICE_OUTPUT_PER_MTOK    USD per million output tokens
 *   AI_AUTO_PUBLISH_METADATA    'true' to publish validated metadata without review (default off)
 *   AI_SIMILARITY_THRESHOLD     0–1, max overlap with other content of the same type (default 0.5)
 */
const int = (name, fallback) => {
  const n = Number.parseInt(process.env[name], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const num = (name) => {
  const n = Number.parseFloat(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export const aiConfig = () => ({
  enabled: process.env.AI_CONTENT_ENABLED === 'true',
  provider: process.env.AI_PROVIDER || 'anthropic',
  model: process.env.AI_MODEL || 'claude-sonnet-5-5',
  apiKey: process.env.ANTHROPIC_API_KEY || '',
  maxTokens: Math.min(int('AI_MAX_TOKENS', 2000), 8000),
  rateLimit: int('AI_RATE_LIMIT', 20),
  dailyTokenBudget: int('AI_DAILY_TOKEN_BUDGET', 1000000),
  bulkEnabled: process.env.AI_BULK_GENERATION_ENABLED === 'true',
  bulkMaxItems: Math.min(int('AI_BULK_MAX_ITEMS', 200), 1000),
  priceInputPerMTok: num('AI_PRICE_INPUT_PER_MTOK'),
  priceOutputPerMTok: num('AI_PRICE_OUTPUT_PER_MTOK'),
  autoPublishMetadata: process.env.AI_AUTO_PUBLISH_METADATA === 'true',
  similarityThreshold: Math.min(Math.max(Number(process.env.AI_SIMILARITY_THRESHOLD) || 0.5, 0.1), 0.95),
});

/** Safe to show admins: no secrets. */
export const aiConfigSummary = () => {
  const c = aiConfig();
  return {
    enabled: c.enabled,
    provider: c.provider,
    model: c.provider === 'mock' ? 'mock (offline, no AI)' : c.model,
    keyConfigured: c.provider !== 'anthropic' || Boolean(c.apiKey),
    maxTokens: c.maxTokens,
    rateLimit: c.rateLimit,
    dailyTokenBudget: c.dailyTokenBudget,
    bulkEnabled: c.bulkEnabled,
    bulkMaxItems: c.bulkMaxItems,
    costEstimates: c.priceInputPerMTok !== null && c.priceOutputPerMTok !== null,
    autoPublishMetadata: c.autoPublishMetadata,
    similarityThreshold: c.similarityThreshold,
  };
};

export const AI_CONTENT_STATUS = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
  ARCHIVED: 'archived',
};

// Languages content can be stored in. Only English is shown on the site until
// an i18n system exists; translations are stored and reviewed for later.
export const AI_LANGUAGES = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
export const AI_DISPLAYED_LANGUAGES = ['en'];

/**
 * Which content types each entity supports. Blog articles are absent because
 * the site has no blog; comparison pages are never indexed, so they get no
 * SEO metadata.
 */
export const AI_CONTENT_MATRIX = {
  product: ['overview', 'faq', 'metadata', 'links'],
  shop: ['overview', 'faq', 'metadata', 'links'],
  service: ['overview', 'faq', 'metadata', 'links'],
  category: ['overview', 'faq', 'metadata', 'links'],
  location: ['overview', 'faq', 'metadata', 'links'],
  comparison: ['overview', 'faq'],
  research: ['research_summary', 'faq', 'metadata'],
};

// Shop categories where wrong information can cause harm: content needs review
// even if auto-publish is on, and health claims are checked more strictly.
export const SENSITIVE_SHOP_CATEGORIES = ['pharmacy', 'ayurveda', 'health_fitness', 'baby_products'];
