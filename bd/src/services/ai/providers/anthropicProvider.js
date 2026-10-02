import Anthropic from '@anthropic-ai/sdk';

/**
 * Anthropic (Claude) adapter for the AI provider interface (./index.js).
 *
 * One call per generation: JSON-schema structured output, so the response is
 * a single JSON object we validate ourselves. Server-side fallbacks are on:
 * if a safety classifier declines the request, Anthropic re-runs it on its
 * recommended fallback model inside the same call, instead of returning a
 * refusal. The credential is read by the SDK from ANTHROPIC_API_KEY (or an
 * `ant auth login` profile) on the server; it never reaches the browser.
 */
export default class AnthropicProvider {
  constructor({ model, effort, maxTokens, client }) {
    this.name = 'anthropic';
    this.model = model;
    this.effort = effort;
    this.maxTokens = maxTokens;
    // `client` is for tests; normally the SDK resolves credentials itself.
    this.client = client || new Anthropic();
  }

  /**
   * @param {object} req
   * @param {string} req.system       fixed instructions (cacheable prefix)
   * @param {string} req.user         the task, including the untrusted source data
   * @param {object} req.schema       JSON schema the response must follow
   * @returns {Promise<{ data: object|null, text: string, model: string, stopReason: string, usage: { inputTokens: number, outputTokens: number } }>}
   */
  async generateStructured({ system, user, schema }) {
    let response;
    try {
      response = await this.client.beta.messages.create({
        model: this.model,
        max_tokens: this.maxTokens,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: user }],
        output_config: { effort: this.effort, format: { type: 'json_schema', schema } },
      });
    } catch (error) {
      // Typed SDK errors, most specific first, as stable codes for the log.
      if (error instanceof Anthropic.AuthenticationError) throw providerError('auth', 'The AI provider rejected the credentials.', error);
      if (error instanceof Anthropic.RateLimitError) throw providerError('rate_limited', 'The AI provider is rate limiting requests; try again shortly.', error);
      if (error instanceof Anthropic.BadRequestError) throw providerError('bad_request', `The AI provider rejected the request: ${error.message}`, error);
      if (error instanceof Anthropic.APIError) throw providerError('provider_error', `AI provider error ${error.status ?? ''}`.trim(), error);
      throw providerError('connection', 'Could not reach the AI provider.', error);
    }

    const usage = { inputTokens: response.usage?.input_tokens || 0, outputTokens: response.usage?.output_tokens || 0 };
    if (response.stop_reason === 'refusal') {
      return { data: null, text: '', model: response.model, stopReason: 'refusal', usage };
    }
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    return { data, text, model: response.model, stopReason: response.stop_reason, usage };
  }
}

const providerError = (code, message, cause) => Object.assign(new Error(message), { code, cause });
