/**
 * Browser speech helpers: pick the best installed voice for a language, split text into sentences
 * (long utterances get cut off in Chrome), and respell Roman Urdu so an English voice pronounces it sensibly.
 */

// kind -> voice languages to try, best first
const LANGS = {
  english: ['en-IN', 'en-GB', 'en-US', 'en'],
  roman: ['en-IN', 'en-GB', 'en-US', 'en'], // Roman Urdu is Latin script: an English voice reads it far better than an Urdu one
  urdu: ['ur-PK', 'ur-IN', 'ur'],
};
const GOOD = /natural|neural|online|google|enhanced|premium|siri/i;
const BAD = /compact|espeak/i;

export function loadVoices() {
  const synth = window.speechSynthesis;
  return new Promise((resolve) => {
    const have = synth.getVoices();
    if (have.length) return resolve(have);
    const done = () => resolve(synth.getVoices());
    synth.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1200); // some browsers never fire the event
  });
}

const norm = (l) => l.replace('_', '-').toLowerCase();
export function pickVoice(voices, kind) {
  for (const lang of LANGS[kind]) {
    const matches = voices.filter((v) => norm(v.lang) === lang.toLowerCase() || (lang.length === 2 && norm(v.lang).startsWith(lang)));
    if (matches.length) {
      const score = (v) => (GOOD.test(v.name) ? 2 : 0) + (BAD.test(v.name) ? -2 : 0) + (v.localService === false ? 1 : 0);
      return matches.sort((a, b) => score(b) - score(a))[0];
    }
  }
  return null;
}

// How an English voice should "spell" common Roman Urdu words. Display text is never changed - only what is spoken.
const RESPELL = {
  mein: 'meh', hui: 'hooee', hai: 'hay', hain: 'hayn', ne: 'nay', ka: 'kaa', ki: 'kee', ko: 'koh', se: 'say',
  aur: 'awr', aap: 'aap', rupay: 'roopay', udhaar: 'oodhaar', diya: 'diyaa', kiye: 'kiyay', wasool: 'wasool',
  baqaya: 'baqaayaa', kul: 'kool', zyada: 'zyaadaa', khatam: 'khutum', rahe: 'rahay', nahi: 'nahin', yeh: 'yay',
  sahi: 'sahee', kya: 'kyaa', wapas: 'waapas', mila: 'milaa', dukaan: 'dukaan', sau: 'saw', hazaar: 'hazaar',
  chhe: 'chhay', saat: 'saat', nau: 'naw', teen: 'teen', do: 'doh', ek: 'ake', das: 'dus', bees: 'bees',
  shukriya: 'shukriyaa', salam: 'salaam', yaad: 'yaad', abhi: 'abhee', baqi: 'baaqee', jab: 'jub', mumkin: 'mumkin',
};
export function respellRomanUrdu(text) {
  return text.replace(/[A-Za-z]+/g, (w) => RESPELL[w.toLowerCase()] ?? w);
}

export function splitSentences(text) {
  return text
    .split(/(?<=[.!?۔؟])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
