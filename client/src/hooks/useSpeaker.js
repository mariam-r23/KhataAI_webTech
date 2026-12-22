import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { loadVoices, pickVoice, respellRomanUrdu, splitSentences } from '../utils/speech.js';

/**
 * Text-to-speech with real play / pause / stop controls.
 *   speak(text, { kind: 'english' | 'roman' | 'urdu', fallback })
 *   state: 'idle' | 'speaking' | 'paused'
 * Order: server AI voice (only when real AI is configured) -> best browser voice -> friendly notice.
 * An Urdu-script text needs an Urdu voice; if the device has none we say so and read `fallback` (Roman) instead.
 */
let aiReal = null; // cached: does the server have a real TTS (not demo mode)?
async function serverVoiceAvailable() {
  if (aiReal === null) {
    try { aiReal = !(await api.aiStatus()).mock; } catch { aiReal = false; }
  }
  return aiReal;
}

export default function useSpeaker() {
  const [state, setState] = useState('idle');
  const [notice, setNotice] = useState('');
  const run = useRef(0); // bumps on every speak/stop so stale callbacks are ignored
  const audio = useRef(null);
  const usingAudio = useRef(false);

  const stop = useCallback(() => {
    run.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (audio.current) { audio.current.pause(); audio.current = null; }
    usingAudio.current = false;
    setState('idle');
  }, []);

  useEffect(() => stop, [stop]); // stop talking when the page/component goes away

  const speak = useCallback(async (text, { kind = 'english', fallback } = {}) => {
    stop();
    setNotice('');
    const id = run.current;
    // 1) server AI voice, when a real key is configured
    if (await serverVoiceAvailable()) {
      try {
        const blob = await api.aiSpeak(text);
        if (id !== run.current) return;
        const url = URL.createObjectURL(blob);
        const a = new Audio(url);
        audio.current = a; usingAudio.current = true;
        a.onended = () => { URL.revokeObjectURL(url); if (id === run.current) { usingAudio.current = false; setState('idle'); } };
        await a.play();
        setState('speaking');
        return;
      } catch { usingAudio.current = false; /* fall through to the browser voice */ }
    }
    // 2) browser voice
    if (!('speechSynthesis' in window)) { setNotice('Speech is not supported in this browser.'); return; }
    const voices = await loadVoices();
    if (id !== run.current) return;
    let useKind = kind;
    let say = text;
    let voice = pickVoice(voices, kind);
    if (kind === 'urdu' && !voice) {
      if (!fallback) { setNotice('This device has no Urdu voice installed.'); return; }
      setNotice('No Urdu voice on this device - reading the Roman version instead.');
      useKind = 'roman'; say = fallback; voice = pickVoice(voices, 'roman');
    }
    if (useKind === 'roman') say = respellRomanUrdu(say);
    const parts = splitSentences(say);
    if (!parts.length) return;
    setState('speaking');
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = useKind === 'urdu' ? 'ur-PK' : 'en-IN';
      u.rate = useKind === 'english' ? 0.98 : 0.9; // a little slower for Roman Urdu so words stay clear
      u.pitch = 1;
      if (i === parts.length - 1) {
        u.onend = () => { if (id === run.current) setState('idle'); };
      }
      u.onerror = () => { if (id === run.current && i === parts.length - 1) setState('idle'); };
      window.speechSynthesis.speak(u);
    });
  }, [stop]);

  const pause = useCallback(() => {
    if (usingAudio.current && audio.current) audio.current.pause();
    else window.speechSynthesis.pause();
    setState('paused');
  }, []);
  const resume = useCallback(() => {
    if (usingAudio.current && audio.current) audio.current.play();
    else window.speechSynthesis.resume();
    setState('speaking');
  }, []);

  return { state, notice, speak, pause, resume, stop };
}
