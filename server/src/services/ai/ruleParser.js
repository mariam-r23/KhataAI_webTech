/** * Rule-based fallback parser for short spoken phrases in Roman Urdu / English. * Used when AI runs in mock/demo mode or when the LLM call fails, so the app * never dead-ends in front of the user. The LLM parser is the primary path. */ const NUM =
  {
    ek: 1,
    aik: 1,
    do: 2,
    teen: 3,
    char: 4,
    chaar: 4,
    paanch: 5,
    panch: 5,
    chhe: 6,
    chay: 6,
    saat: 7,
    aath: 8,
    nau: 9,
    das: 10,
    bees: 20,
    tees: 30,
    chalis: 40,
    pachas: 50,
    saath: 60,
    sattar: 70,
    assi: 80,
    nabbe: 90,
    sau: 100,
    hazar: 1000,
    hazaar: 1000,
    lakh: 100000,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    twenty: 20,
    fifty: 50,
    hundred: 100,
    thousand: 1000,
  };
const isDigits = (w) => /^\d+(\.\d+)?$/.test(w);
const isNum = (w) => isDigits(w) || w in NUM;
function runValue(run) {
  let total = 0,
    current = 0;
  for (const w of run) {
    if (isDigits(w)) {
      current += parseFloat(w);
      continue;
    }
    const v = NUM[w];
    if (v === 100) current = (current || 1) * 100;
    else if (v === 1000 || v === 100000) {
      total += (current || 1) * v;
      current = 0;
    } else current += v;
  }
  return total + current;
}
/** Finds the longest run of number-words/digits ("paanch sau", "1500", "do hazar paanch sau"). */ export function extractAmount(
  tokens
) {
  let best = [],
    run = [];
  const flush = () => {
    if (run.length > best.length || (run.length === best.length && run.some(isDigits))) best = run;
    run = [];
  };
  for (const w of tokens) {
    if (isNum(w)) run.push(w);
    else flush();
  }
  flush();
  return best.length ? runValue(best) : null;
}
const tokenize = (t) =>
  t
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1$2')
    .split(/[^a-z0-9.\u0600-\u06FF]+/)
    .filter(Boolean);
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const STOP = new Set([
  'aaj',
  'abhi',
  'mene',
  'maine',
  'main',
  'ne',
  'ko',
  'rs',
  'rupay',
  'rupees',
  'ka',
  'ki',
  'ke',
]);
function extractName(text) {
  const t = text.toLowerCase();
  let m = t.match(/^\s*(?:aaj\s+)?(?:(?:mene|maine|main ne)\s+)?([a-z]+(?:\s[a-z]+)?)\s+(?:ko|ne)\s/);
  if (!m) m = t.match(/(?:gave|lent)\s+([a-z]+(?:\s[a-z]+)?)\s+(?:rs\.?\s*)?\d/);
  if (!m) m = t.match(/^\s*([a-z]+(?:\s[a-z]+)?)\s+(?:paid|returned)\b/);
  if (!m) return null;
  const words = m[1].split(' ').filter((w) => !STOP.has(w) && !isNum(w));
  return words.length ? titleCase(words.join(' ')) : null;
}
function extractItem(text) {
  const m = text.toLowerCase().match(/\b(?:ka|ki|ke|of)\s+([a-z]+)\s+(?:udhaar|udhar|credit|diya|ka)\b/);
  return m && !STOP.has(m[1]) && !isNum(m[1]) ? m[1] : null;
}
export function extractStockItem(text) {
  const t = text.toLowerCase();
  let m =
    t.match(/([a-z]+)\s+(?:khatam|kam reh)/) ||
    t.match(/out of\s+([a-z]+)/) ||
    t.match(/([a-z]+)\s+(?:is|has)?\s*(?:ran out|finished|running low)/);
  return m && !STOP.has(m[1]) && !['ho', 'hai', 'bhi'].includes(m[1]) ? m[1] : null;
}
export function ruleParse(text) {
  const tokens = tokenize(text);
  const amount = extractAmount(tokens);
  const name = extractName(text);
  const isPayment = /\b(wapas|wapis|jama|paid|payment|returned|wasool|ada)\b/i.test(text);
  const isCredit = /\b(udhaar|udhar|credit|diya|gave|lent)\b/i.test(text);
  let transaction = null;
  if (name && amount && (isPayment || isCredit)) {
    transaction = {
      customer_name: name,
      amount,
      type: isPayment ? 'payment' : 'credit',
      item: extractItem(text),
    };
  }
  return { transaction, stock_item: extractStockItem(text) };
}
