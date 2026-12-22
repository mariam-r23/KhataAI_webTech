import { config } from '../../config.js';
import { explainAiError, isGemini, isMock, llm } from './client.js';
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
const formatOf = (mime) => FORMATS[String(mime).split(';')[0]] || 'wav'; // The ASR model uses DashScope's native HTTP API (not the OpenAI-compatible one).
const endpoint = () =>
  config.ai.baseUrl.replace('/compatible-mode/v1', '') +
  '/api/v1/services/aigc/multimodal-generation/generation';
/** audio buffer -> transcript string */ export async function transcribe(buffer, mimeType) {
  if (isMock) return { text: MOCK_PHRASES[mockIdx++ % MOCK_PHRASES.length], engine: 'mock' };
  const format = formatOf(mimeType);
  if (isGemini) return transcribeWithGemini(buffer, format);
  let res;
  try {
    res = await fetch(endpoint(), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.ai.apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-SSE': 'disable',
      },
      body: JSON.stringify({
        model: config.ai.asrModel,
        input: {
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'input_audio',
                  input_audio: {
                    data: `data:${String(mimeType).split(';')[0]};base64,${buffer.toString('base64')}`,
                  },
                },
              ],
            },
          ],
        },
        parameters: { format, sample_rate: '16000' },
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    throw explainAiError(err, 'Transcription');
  }
  if (!res.ok) throw explainAiError({ status: res.status }, 'Transcription');
  const json = await res.json();
  const text = (json?.output?.text ?? json?.text ?? '').trim();
  if (!text)
    throw unprocessable("Couldn't hear anything. Please speak closer to the microphone and try again.");
  return { text, engine: 'asr' };
}

/** Gemini takes audio through the OpenAI-compatible chat endpoint. */
async function transcribeWithGemini(buffer, format) {
  let res;
  try {
    res = await llm.chat.completions.create({
      model: config.ai.asrModel,
      temperature: 0,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Transcribe this Urdu or English speech in Roman letters. Reply with the transcript only.' },
            { type: 'input_audio', input_audio: { data: buffer.toString('base64'), format } },
          ],
        },
      ],
    });
  } catch (err) {
    throw explainAiError(err, 'Transcription');
  }
  const text = (res.choices[0]?.message?.content ?? '').trim();
  if (!text)
    throw unprocessable("Couldn't hear anything. Please speak closer to the microphone and try again.");
  return { text, engine: 'asr' };
}
