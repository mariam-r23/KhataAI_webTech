import { useCallback, useEffect, useRef, useState } from 'react';
import { toWav } from '../utils/wav.js';
/** Microphone recording with MediaRecorder. status: idle | recording | error */ export function useRecorder(
  onFinished
) {
  const [status, setStatus] = useState('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const recorder = useRef(null);
  const chunks = useRef([]);
  const timer = useRef(null);
  const callback = useRef(onFinished);
  callback.current = onFinished;
  const start = useCallback(async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop()); // release the microphone
        const type = rec.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const original = new File([new Blob(chunks.current, { type })], `recording.${ext}`, { type });
        // If conversion fails, send the original recording.
        callback.current(await toWav(original).catch(() => original));
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setStatus('recording');
      timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setStatus('error');
      setError('Could not use the microphone. Allow microphone access in your browser settings.');
    }
  }, []);
  const stop = useCallback(() => {
    clearInterval(timer.current);
    if (recorder.current?.state === 'recording') recorder.current.stop();
    setStatus('idle');
  }, []);
  useEffect(
    () => () => {
      clearInterval(timer.current);
      if (recorder.current?.state === 'recording') recorder.current.stop();
    },
    []
  );
  return { status, seconds, error, start, stop };
}
