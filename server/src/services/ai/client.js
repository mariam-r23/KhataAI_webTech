import OpenAI from 'openai';
import { config } from '../../config.js';
import { unprocessable } from '../../utils/errors.js';
export const isMock = config.ai.mock;
export const isGemini = config.ai.baseUrl.includes('generativelanguage.googleapis.com'); // DashScope exposes an OpenAI-compatible endpoint, so we reuse the official OpenAI SDK.
// The API key lives ONLY on the server: it is never sent to the browser.
export const llm = isMock ? null : new OpenAI({ apiKey: config.ai.apiKey, baseURL: config.ai.baseUrl });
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
/** Turn provider errors into friendly 422/502 style messages. */ export function explainAiError(err, what) {
  if (err?.status === 403 || err?.status === 429) {
    return unprocessable(
      `${what} failed: the AI quota or rate limit was reached. Check your AI provider's console, or enable AI_MOCK=true for the demo.`
    );
  }
  return unprocessable(`${what} failed. Please try again.`);
}
