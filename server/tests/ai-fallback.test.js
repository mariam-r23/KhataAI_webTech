// Tests the AI provider chain (Qwen -> Gemini -> simulated) against fake local providers.
// Needs no API keys and no database:  node --test tests/ai-fallback.test.js
import http from 'node:http';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const hits = { qwen: 0, gemini: 0 };
let geminiMode = 'ok'; // ok | garbage | down

const reply = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const chat = (content) => ({ choices: [{ message: { role: 'assistant', content } }] });

const fake = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    if (req.url.startsWith('/qwen')) { hits.qwen++; return reply(res, 401, { error: { message: 'invalid key' } }); } // expired Qwen key
    hits.gemini++;
    if (geminiMode === 'down') return reply(res, 500, { error: { message: 'boom' } });
    if (geminiMode === 'garbage') return reply(res, 200, chat('sorry, I cannot read that'));
    reply(res, 200, chat('[{"customer_name":"Aslam","amount":500,"type":"credit","item":"atta"}]'));
  });
});
await new Promise((r) => fake.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${fake.address().port}`;
after(() => fake.close());

delete process.env.AI_MOCK;
process.env.DASHSCOPE_API_KEY = 'expired';
process.env.DASHSCOPE_BASE_URL = `${base}/qwen/compatible-mode/v1`;
process.env.GEMINI_API_KEY = 'good';
process.env.GEMINI_BASE_URL = `${base}/gemini/`;

const { extractFromPhoto } = await import('../src/services/ai/ocr.js');
const { providerNames } = await import('../src/services/ai/client.js');
const img = Buffer.from([1, 2, 3]);

test('both providers are configured, Qwen first', () => {
  assert.deepEqual(providerNames, ['qwen', 'gemini']);
});

test('expired Qwen key -> Gemini answers', async () => {
  const out = await extractFromPhoto(img, 'image/jpeg');
  assert.equal(out.engine, 'llm');
  assert.equal(out.transactions[0].customer_name, 'Aslam');
  assert.equal(hits.qwen, 1);
});

test('circuit breaker: Qwen is skipped on the next request', async () => {
  await extractFromPhoto(img, 'image/jpeg');
  assert.equal(hits.qwen, 1);
  assert.equal(hits.gemini, 2);
});

test('unreadable photo -> clear error, NOT sample data', async () => {
  geminiMode = 'garbage';
  await assert.rejects(() => extractFromPhoto(img, 'image/jpeg'), (e) => e.status === 422 && /read this photo/.test(e.message));
});

test('every provider down -> sample data marked mock', async () => {
  geminiMode = 'down';
  const out = await extractFromPhoto(img, 'image/jpeg');
  assert.equal(out.engine, 'mock');
});
