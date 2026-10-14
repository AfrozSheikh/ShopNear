/**
 * AI provider abstraction. Every provider implements:
 *
 *   generateStructured({ system, prompt, schema, schemaName, maxTokens })
 *     → { data, usage: { inputTokens, outputTokens }, model, stopReason }
 *
 * `data` must match `schema` (a JSON Schema object); the content service
 * validates it again regardless. Summaries, translations, metadata and FAQs are
 * all structured generations with different prompt templates
 * (services/ai/prompts.js), so a provider only needs this one method.
 *
 * Only the content service calls providers. API keys never leave the server.
 */
import AppError from '../../../utils/AppError.js';
import { aiConfig } from '../../../config/ai.js';
import anthropicProvider from './anthropicProvider.js';
import mockProvider from './mockProvider.js';

const disabledProvider = {
  name: 'disabled',
  async generateStructured() {
    throw new AppError('AI generation is turned off. Set AI_CONTENT_ENABLED=true and configure a provider.', 503);
  },
};

export const getProvider = () => {
  const config = aiConfig();
  if (!config.enabled) return disabledProvider;
  if (config.provider === 'anthropic') {
    if (!config.apiKey) {
      return { ...disabledProvider, async generateStructured() { throw new AppError('ANTHROPIC_API_KEY is not set on the server.', 503); } };
    }
    return anthropicProvider;
  }
  // The mock writes from the fact sheet without any AI; for local testing only.
  if (config.provider === 'mock' && process.env.NODE_ENV !== 'production') return mockProvider;
  return { ...disabledProvider, async generateStructured() { throw new AppError(`Unknown or disallowed AI_PROVIDER: ${config.provider}`, 503); } };
};
