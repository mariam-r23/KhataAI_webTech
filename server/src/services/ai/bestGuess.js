// Turns an imperfect reading into an editable draft: romanises Hindi script and matches
// names and items against what the shop already knows.
const HINDI = {
  अ:'a',आ:'aa',इ:'i',ई:'i',उ:'u',ऊ:'u',ए:'e',ऐ:'ai',ओ:'o',औ:'au',
  क:'k',ख:'kh',ग:'g',घ:'gh',च:'ch',छ:'chh',ज:'j',झ:'jh',ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',
  प:'p',फ:'ph',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',व:'w',श:'sh',ष:'sh',स:'s',ह:'h',
};
const SIGNS = { 'ा':'a','ि':'i','ी':'i','ु':'u','ू':'u','े':'e','ै':'ai','ो':'o','ौ':'au','ं':'n','ँ':'n','ृ':'ri' };
const WORDS = { 'रुपए':'rupay','रुपये':'rupay','रुपया':'rupay','पांच':'paanch','पाँच':'paanch','सौ':'sau','हज़ार':'hazar','हजार':'hazar','उधार':'udhaar','दिया':'diya','वापस':'wapas','जमा':'jama' };

export function romanise(text) {
  return String(text ?? '')
    .normalize('NFC')
    .split(/(\s+)/)
    .map((word) => {
      const bare = word.replace(/[।.,!?]/g, '');
      if (WORDS[bare]) return WORDS[bare];
      const chars = [...bare.normalize('NFD').replace(/\u093c/g, '')];
      return chars
        .map((c, i) => {
          if (SIGNS[c]) return SIGNS[c];
          if (c === '्') return '';
          if (!HINDI[c]) return c;
          const vowelFollows = SIGNS[chars[i + 1]] || chars[i + 1] === '्';
          const isVowel = c >= 'अ' && c <= 'औ';
          return HINDI[c] + (isVowel || vowelFollows || i === chars.length - 1 ? '' : 'a');
        })
        .join('');
    })
    .join('');
}

export const ITEMS = ['atta','chini','chawal','daal','ghee','oil','doodh','dahi','anday','double roti','chai patti','namak','mirch','masala','sabun','surf','shampoo','biscuit','bottle','cigarette','maida','besan','suji','pyaz','aloo','tamatar'];
const NAMES = ['Aslam','Bilal','Ahmed','Ali','Usman','Imran','Asif','Tariq','Rashid','Nadeem','Hamza','Ayesha Bibi','Sara Khan','Fatima','Zainab','Shazia','Nasreen','Rukhsana'];

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Spelling variants such as "Aslaam" and "Aslam" should look the same.
const sound = (s) => s.toLowerCase().replace(/(.)\1+/g, '$1').replace(/w/g, 'v').replace(/ph/g, 'f');

/** Closest entry in the list, or null if nothing is close enough. */
export function closest(word, list) {
  if (!word) return null;
  let best = null;
  let score = 0.3; // allow about 1 wrong letter in 4
  for (const option of list) {
    const a = sound(word);
    const b = sound(option);
    const d = a === b ? 0 : distance(a, b) / Math.max(a.length, b.length);
    if (d < score) [best, score] = [option, d];
  }
  return best;
}

/** Snaps a parsed name/item to the shop's own customers first, then to common ones. */
export function tidy(transaction, customerNames = []) {
  if (!transaction) return transaction;
  const name = transaction.customer_name;
  const item = transaction.item;
  return {
    ...transaction,
    // A name that only differs in capitals is already right.
    customer_name: customerNames.some((n) => n.toLowerCase() === name?.toLowerCase()) ? name : (closest(name, customerNames) ?? name),
    item: closest(item, ITEMS) ?? item,
  };
}

/** Last resort: pick whatever can be recognised and leave the rest blank for the user. */
export function guess(text, customerNames = []) {
  const plain = romanise(text);
  const words = plain.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const find = (list) => {
    for (const w of words) {
      const hit = w.length > 2 && closest(w, list);
      if (hit) return hit;
    }
    return null;
  };
  const digits = plain.match(/\d[\d,]*/);
  return {
    customer_name: find(customerNames) ?? find(NAMES) ?? '',
    amount: digits ? Number(digits[0].replace(/,/g, '')) : '',
    type: /wapas|jama|paid|payment|received|vapas/i.test(plain) ? 'payment' : 'credit',
    // Items must match exactly, so ordinary words ("sirf") are not mistaken for goods ("surf").
    item: words.map((w) => ITEMS.find((i) => sound(i) === sound(w))).find(Boolean) ?? null,
  };
}
