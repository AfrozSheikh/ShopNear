/**
 * AI provider interface. The rest of the app talks to `getProvider()` only:
 *
 *   provider.name, provider.model
 *   provider.generateStructured({ system, user, schema })
 *     → { data, text, model, stopReason, usage: { inputTokens, outputTokens } }
 *
 * Summaries, metadata and descriptions are all structured generations with a
 * different template (services/ai/content/templates.js), so one method covers
 * them. To add a provider, write an adapter with the same method and register
 * it below; select it with AI_PROVIDER.
 */
import { aiConfig } from '../../../config/ai.js';
import AnthropicProvider from './anthropicProvider.js';

const ADAPTERS = {
  anthropic: AnthropicProvider,
};

let cached = null;

export const getProvider = () => {
  const config = aiConfig();
  const key = `${config.provider}|${config.model}|${config.effort}|${config.maxTokens}`;
  if (cached?.key === key) return cached.provider;
  const Adapter = ADAPTERS[config.provider];
  if (!Adapter) throw Object.assign(new Error(`Unknown AI provider "${config.provider}"`), { code: 'config' });
  cached = { key, provider: new Adapter(config) };
  return cached.provider;
};
