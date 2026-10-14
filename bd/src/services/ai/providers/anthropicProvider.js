/**
 * Anthropic Messages API over HTTPS (no SDK dependency).
 *
 * Structured output: the model is given one tool whose input_schema is the
 * expected JSON shape and is forced to call it, so the answer arrives as a
 * JSON object rather than free text.
 */
import AppError from '../../../utils/AppError.js';
import logger from '../../../utils/logger.js';
import { aiConfig } from '../../../config/ai.js';

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';
const TIMEOUT_MS = 90 * 1000;
const RETRIES = 2;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const anthropicProvider = {
  name: 'anthropic',

  async generateStructured({ system, prompt, schema, schemaName = 'content', maxTokens }) {
    const config = aiConfig();
    const body = {
      model: config.model,
      max_tokens: Math.min(maxTokens || config.maxTokens, config.maxTokens),
      system,
      messages: [{ role: 'user', content: prompt }],
      tools: [{ name: schemaName, description: 'Return the content in this exact structure.', input_schema: schema }],
      tool_choice: { type: 'tool', name: schemaName },
    };

    let lastError;
    for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': config.apiKey, 'anthropic-version': API_VERSION },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          const block = (json.content || []).find((c) => c.type === 'tool_use' && c.name === schemaName);
          if (!block) throw new AppError('The AI response did not contain structured content.', 502);
          return {
            data: block.input,
            usage: { inputTokens: json.usage?.input_tokens || 0, outputTokens: json.usage?.output_tokens || 0 },
            model: json.model || config.model,
            stopReason: json.stop_reason,
          };
        }
        // Retry only what may succeed later: rate limits and server errors.
        const retryable = res.status === 429 || res.status >= 500;
        lastError = new AppError(`AI provider error ${res.status}: ${json.error?.message || 'request failed'}`, retryable ? 503 : 502);
        if (!retryable) break;
        const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * (attempt + 1);
        await sleep(Math.min(wait, 20000));
      } catch (error) {
        lastError = error.name === 'AbortError' ? new AppError('The AI provider did not respond in time.', 504) : error;
        if (error instanceof AppError && error.statusCode === 502) break;
      } finally {
        clearTimeout(timer);
      }
    }
    logger.warn(`AI generation failed: ${lastError?.message}`);
    throw lastError;
  },
};

export default anthropicProvider;
