import OpenAI from 'openai';
import { config } from '../../config.js';
export const isMock = config.ai.mock;

// Both providers expose an OpenAI-compatible endpoint. API keys stay on the server.
const providers = isMock
  ? []
  : config.ai.providers.map((p) => ({
      ...p,
      llm: new OpenAI({ apiKey: p.apiKey, baseURL: p.baseUrl, timeout: 20_000, maxRetries: 0 }),
    }));

/** Runs `call` on each provider in turn. Returns null if every one of them fails. */
export async function tryProviders(what, call) {
  for (const provider of providers) {
    try {
      return await call(provider);
    } catch (err) {
      console.warn(`[ai] ${what} failed on ${provider.name}: ${err.status ?? ''} ${err.message}`);
    }
  }
  return null;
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
