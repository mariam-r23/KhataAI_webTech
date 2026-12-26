import { isMock, simulateOrFail, tryProviders } from './client.js';
import { unprocessable } from '../../utils/errors.js';
const MOCK_PHRASES = [
  'Aslam ko paanch sau ka atta udhaar diya',
  'Bilal ne do sau rupay wapas kiye',
  'Sara ko 1500 ka udhaar diya aur chini khatam ho gayi',
];
let mockIdx = 0;
const FORMATS = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};
const formatOf = (mime) => FORMATS[String(mime).split(';')[0]] || 'wav';
// Qwen's ASR model uses DashScope's native HTTP API (not the OpenAI-compatible one).
const endpoint = (baseUrl) =>
  baseUrl.replace('/compatible-mode/v1', '') + '/api/v1/services/aigc/multimodal-generation/generation';

async function transcribeWithQwen({ apiKey, baseUrl, asrModel }, buffer, mimeType) {
  const res = await fetch(endpoint(baseUrl), {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-DashScope-SSE': 'disable' },
    body: JSON.stringify({
      model: asrModel,
      input: {
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'input_audio',
                input_audio: { data: `data:${String(mimeType).split(';')[0]};base64,${buffer.toString('base64')}` },
              },
            ],
          },
        ],
      },
      parameters: { format: formatOf(mimeType), sample_rate: '16000' },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw Object.assign(new Error('Qwen ASR request failed'), { status: res.status });
  const json = await res.json();
  return (json?.output?.text ?? json?.text ?? '').trim();
}

/** Gemini takes audio through the OpenAI-compatible chat endpoint. */
async function transcribeWithGemini({ llm, asrModel, extra }, buffer, mimeType) {
  const res = await llm.chat.completions.create({
    model: asrModel,
    ...extra,
    temperature: 0,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Transcribe this Urdu or English speech in Roman letters. Reply with the transcript only.' },
          { type: 'input_audio', input_audio: { data: buffer.toString('base64'), format: formatOf(mimeType) } },
        ],
      },
    ],
  });
  return (res.choices[0]?.message?.content ?? '').trim();
}

const mockTranscript = () => ({ text: MOCK_PHRASES[mockIdx++ % MOCK_PHRASES.length], engine: 'mock' });

/** audio buffer -> transcript string */
export async function transcribe(buffer, mimeType) {
  if (isMock) return mockTranscript();
  const text = await tryProviders('transcription', async (p) => {
    const heard = await (p.name === 'gemini' ? transcribeWithGemini : transcribeWithQwen)(p, buffer, mimeType);
    if (!heard) throw unprocessable("Couldn't hear anything. Please speak closer to the microphone and try again.");
    return heard;
  });
  if (text === null) return simulateOrFail('Transcription', mockTranscript); // every provider failed
  return { text, engine: 'asr' };
}
