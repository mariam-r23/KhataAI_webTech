import { isMock, parseJsonLoose, simulateOrFail, tryProviders } from './client.js';
import { unprocessable } from '../../utils/errors.js';
const SYSTEM_PROMPT = `You are reading a photo of a handwritten Pakistani shopkeeper's ledger (khata). Handwriting may mix Urdu script, Roman Urdu and English, even on one line. Common words: "udhaar"/"udhar" = credit given to a customer; "wapas"/"jama"/"paid" = payment received. Amounts may be written "500", "5 sau", "Rs 500". Extract EVERY transaction line. For each one output: - customer_name: the person's name (transliterate Urdu script to Roman letters) - amount: a number in rupees (give your best single guess if a digit is smudged) - type: "credit" if the shopkeeper gave goods/money on credit, "payment" if the customer paid back - item: what was bought, or null Output ONLY a JSON array, no prose, no markdown. Example: [{"customer_name":"Aslam","amount":500,"type":"credit","item":"atta"},{"customer_name":"Bilal","amount":200,"type":"payment","item":null}] If nothing is readable output: []`;
const MOCK_ROWS = [
  { customer_name: 'Aslam', amount: 500, type: 'credit', item: 'atta' },
  { customer_name: 'Bilal', amount: 200, type: 'payment', item: null },
  { customer_name: 'Sara Khan', amount: 1250, type: 'credit', item: 'ghee' },
  { customer_name: 'Aslam', amount: 300, type: 'payment', item: null },
];
function normalize(rows) {
  return rows
    .map((r) => ({
      customer_name: typeof r.customer_name === 'string' ? r.customer_name.trim() : '',
      amount: Number(r.amount),
      type: r.type === 'payment' ? 'payment' : 'credit',
      item: typeof r.item === 'string' && r.item.trim() ? r.item.trim() : null,
    })) // One unreadable row should not sink the whole page.
    .map((r) => ({ ...r, amount: r.amount > 0 ? r.amount : '' }))
    .filter((r) => r.customer_name || r.amount); // half-read rows stay, so the user can fix them
}
export async function extractFromPhoto(buffer, mimeType) {
  if (isMock) return { transactions: MOCK_ROWS, engine: 'mock' };
  const transactions = await tryProviders('photo', async ({ llm, visionModel, extra }) => {
    const res = await llm.chat.completions.create({
      model: visionModel,
      ...extra,
      temperature: 0.1,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:${mimeType};base64,${buffer.toString('base64')}` } },
            { type: 'text', text: 'Extract all transactions from this ledger photo.' },
          ],
        },
      ],
    });
    // Parsing happens inside the provider call, so unusable output makes us try the next provider.
    let rows;
    try {
      rows = parseJsonLoose(res.choices[0]?.message?.content ?? '[]', 'array');
    } catch {
      throw unprocessable("Couldn't read this photo clearly. Try a brighter, flatter photo.");
    }
    const found = normalize(rows);
    if (!found.length) throw unprocessable('No entries found in this photo. Try a clearer photo of one page.');
    return found;
  });
  // Every provider failed: sample rows, marked 'mock' so the app says they are not from the photo.
  if (transactions === null) return simulateOrFail('Reading the photo', () => ({ transactions: MOCK_ROWS, engine: 'mock' }));
  return { transactions, engine: 'llm' };
}
