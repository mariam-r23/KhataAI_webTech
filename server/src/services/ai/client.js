import OpenAI from 'openai';
import { config } from '../../config.js';
import { AppError, unprocessable } from '../../utils/errors.js';
export const isMock = config.ai.mock;

// Both providers expose an OpenAI-compatible endpoint. API keys stay on the server.
const providers = isMock
  ? []
  : config.ai.providers.map((p) => ({
      ...p,
      // Skip long "thinking": reading a short entry does not need it and it caused timeouts.
      extra: p.name === 'qwen' ? { enable_thinking: false } : { reasoning_effort: 'low' },
      llm: new OpenAI({ apiKey: p.apiKey, baseURL: p.baseUrl, timeout: 50_000, maxRetries: 0 }),
    }));

export const providerNames = providers.map((p) => p.name);

// Circuit breaker: after an auth/quota failure, skip that provider for a while, so an expired key
// costs one failed call instead of a failed call on every single request.
const blockedUntil = {};
const BLOCK_MS = { 401: 10 * 60_000, 403: 10 * 60_000, 429: 60_000 };

/**
 * Runs `call` on each provider in turn and returns the first success, or null if all fail.
 * An AppError thrown by `call` means "the provider answered but the input was unusable"
 * (blurry photo, silence): the next provider is still tried, but if none succeeds that
 * message is shown to the user instead of silently falling back to sample data.
 */
export async function tryProviders(what, call) {
  let contentError = null;
  for (const provider of providers) {
    if (blockedUntil[provider.name] > Date.now()) continue;
    try {
      return await call(provider);
    } catch (err) {
      if (err instanceof AppError) contentError = err;
      else if (BLOCK_MS[err.status]) blockedUntil[provider.name] = Date.now() + BLOCK_MS[err.status];
      console.warn(`[ai] ${what} failed on ${provider.name}: ${err.status ?? ''} ${err.message}`);
    }
  }
  if (contentError) throw contentError;
  return null;
}

/** Every provider failed: return sample data (marked 'mock') or a clear error, per AI_MOCK_FALLBACK. */
export function simulateOrFail(what, simulate) {
  if (config.ai.mockFallback) return simulate();
  throw unprocessable(`${what} is unavailable right now. Please try again in a moment.`);
}

/** Models sometimes wrap JSON in ``` fences or add prose. Strip that defensively. */ export function parseJsonLoose(
  raw,
  kind = 'object'
) {
  const cleaned = String(raw ?? '')
    .replace(/```(?:json)?/gi, '')
    .trim();
  const match = cleaned.match(kind === 'array' ? /\[[\s\S]*\]/ : /\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON found in model output');
  return JSON.parse(match[0]);
}
