import { randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import { config } from '../../config.js';
import { isMock } from './client.js';
import { AppError, unprocessable } from '../../utils/errors.js';
/** * Text -> MP3 via CosyVoice over DashScope's WebSocket inference API. * Protocol: run-task -> (task-started) -> continue-task(text) + finish-task -> binary audio frames -> task-finished. * If this fails (or AI is in mock mode) the client falls back to the browser's built-in speechSynthesis. */ export function synthesize(
  text,
  voice = config.ai.ttsVoice
) {
  const qwen = config.ai.providers.find((p) => p.name === 'qwen');
  // Only Qwen has server speech here; otherwise the browser voice is used.
  if (!isMock && !qwen) throw new AppError(501, 'Using the browser voice.', { fallback: 'browser' });
  if (isMock)
    throw new AppError(501, 'Server-side speech is disabled in demo mode.', { fallback: 'browser' });
  const url =
    qwen.baseUrl.replace('/compatible-mode/v1', '').replace('https://', 'wss://') +
    '/api-ws/v1/inference';
  const taskId = randomUUID().replace(/-/g, '');
  const header = (action) => ({ action, task_id: taskId, streaming: 'duplex' });
  return new Promise((resolve, reject) => {
    const chunks = [];
    const ws = new WebSocket(url, { headers: { Authorization: `bearer ${qwen.apiKey}` } });
    const timer = setTimeout(() => {
      ws.terminate();
      reject(unprocessable('Speech synthesis timed out.'));
    }, 30_000);
    const fail = (msg) => {
      clearTimeout(timer);
      ws.terminate();
      reject(unprocessable(msg));
    };
    ws.on('open', () =>
      ws.send(
        JSON.stringify({
          header: header('run-task'),
          payload: {
            task_group: 'audio',
            task: 'tts',
            function: 'SpeechSynthesizer',
            model: config.ai.ttsModel,
            parameters: { text_type: 'PlainText', voice, format: 'mp3', sample_rate: 22050 },
            input: {},
          },
        })
      )
    );
    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        chunks.push(Buffer.from(data));
        return;
      }
      const msg = JSON.parse(data.toString());
      const event = msg.header?.event;
      if (event === 'task-started') {
        ws.send(JSON.stringify({ header: header('continue-task'), payload: { input: { text } } }));
        ws.send(JSON.stringify({ header: header('finish-task'), payload: { input: {} } }));
      } else if (event === 'task-finished') {
        clearTimeout(timer);
        ws.close();
        chunks.length
          ? resolve(Buffer.concat(chunks))
          : reject(unprocessable('Speech synthesis returned no audio.'));
      } else if (event === 'task-failed') {
        fail(msg.header?.error_message || 'Speech synthesis failed.');
      }
    });
    ws.on('error', () => fail('Could not reach the speech service.'));
  });
}
