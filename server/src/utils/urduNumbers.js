/**
 * Number -> Urdu words, written in Roman letters (e.g. 1550 -> "ek hazaar paanch sau pachaas").
 * Urdu numbers 1-99 are all irregular, so they are a lookup table. English text-to-speech voices
 * mispronounce digits inside Roman Urdu sentences ("1550 rupay"), so spoken text uses words instead.
 */
const ONES = (
  'sifar ek do teen chaar paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnees ' +
  'bees ikkees baaees teyees chaubees pachchees chhabbees sattaees atthaees untees tees ikatees battees taintees chauntees ' +
  'paintees chhattees saintees artees untaalees chaalees iktaalees bayaalees taintaalees chauvaalees paintaalees chhiyaalees ' +
  'saintaalees artaalees unchaas pachaas ikyaavan bawan tirpan chauvan pachpan chhappan sattaavan atthaavan unsath saath ' +
  'iksath baasath tirsath chaunsath painsath chhiyaasath sarsath arsath unhattar sattar ikhattar bahattar tihattar chauhattar ' +
  'pachhattar chhihattar satattar athattar unaasi assi ikyaasi bayaasi tiraasi chauraasi pachaasi chhiyaasi sataasi athaasi ' +
  'nawaasi nabbe ikyaanve baanve tiraanve chauraanve pachaanve chhiyaanve sattaanve athaanve ninyaanve'
).split(' ');

export function numberToRomanUrdu(input) {
  let n = Math.round(Math.abs(Number(input) || 0));
  if (n < 100) return ONES[n];
  const parts = [];
  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;
  const lakh = Math.floor(n / 100_000);
  n %= 100_000;
  const hazaar = Math.floor(n / 1000);
  n %= 1000;
  const sau = Math.floor(n / 100);
  const rest = n % 100;
  if (crore) parts.push(`${numberToRomanUrdu(crore)} crore`);
  if (lakh) parts.push(`${ONES[lakh]} lakh`);
  if (hazaar) parts.push(`${ONES[hazaar]} hazaar`);
  if (sau) parts.push(`${ONES[sau]} sau`);
  if (rest) parts.push(ONES[rest]);
  return parts.join(' ');
}
