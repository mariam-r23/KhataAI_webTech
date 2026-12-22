import { config } from '../../config.js';
import { isMock, llm, parseJsonLoose } from './client.js';
import { ruleParse } from './ruleParser.js';
const SYSTEM_PROMPT = `You understand short spoken messages from a Pakistani shopkeeper who keeps a credit ledger (khata). The text may be Urdu (Roman or script), English, or a natural mix inside one sentence. Vocabulary: - "udhaar diya" / "credit diya" / "udhar de diya" => the shopkeeper GAVE credit => type "credit" - "wapas kiye" / "jama karwaya" / "paid" / "paisa de gaya" => customer PAID back => type "payment" - Spoken numbers: "paanch sau" = 500, "do hazar" = 2000, "dhai sau" = 250, "sawa sau" = 125. - "<item> khatam ho gaya/gayi" or "kam reh gaya" => that item ran out or is low. Return ONLY one JSON object, no prose, no markdown: {"transaction": {"customer_name": string, "amount": number, "type": "credit"|"payment", "item": string|null} | null, "stock_item": string | null} Use null for "transaction" if there is no clear customer + amount + direction. Use null for "stock_item" if no item running out is mentioned. Both can be present in one sentence.`;
function clean(parsed) {
  const t = parsed?.transaction;
  let transaction = null;
  if (
    t &&
    typeof t.customer_name === 'string' &&
    t.customer_name.trim() &&
    Number(t.amount) > 0 &&
    ['credit', 'payment'].includes(t.type)
  ) {
    transaction = {
      customer_name: t.customer_name.trim(),
      amount: Number(t.amount),
      type: t.type,
      item: typeof t.item === 'string' && t.item.trim() ? t.item.trim() : null,
    };
  }
  const stock =
    typeof parsed?.stock_item === 'string' && parsed.stock_item.trim() ? parsed.stock_item.trim() : null;
  return { transaction, stock_item: stock };
}
/** transcript -> { transaction, stock_item, engine } */ export async function parseUtterance(
  text,
  languageMode = 'urdu'
) {
  if (isMock) return { ...ruleParse(text), engine: 'rules' };
  try {
    const res = await llm.chat.completions.create({
      model: config.ai.textModel,
      temperature: 0.1,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Language mode: ${languageMode}\nTranscript: ${text}` },
      ],
    });
    return { ...clean(parseJsonLoose(res.choices[0]?.message?.content)), engine: 'llm' };
  } catch (err) {
    console.warn('[parser] LLM failed, using rule fallback:', err.message);
    return { ...ruleParse(text), engine: 'rules' };
  }
}
