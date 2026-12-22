import { customers, transactions, stockFlags } from '../db/index.js';
import { dayKey, todayKey } from '../utils/time.js';
import { numberToRomanUrdu as W } from '../utils/urduNumbers.js';
/** Builds the daily summary numbers + a spoken-friendly sentence in English and Roman Urdu. */ export async function getDailySummary(
  user
) {
  const today = todayKey();
  const since = new Date(Date.now() - 2 * 86_400_000).toISOString();
  // The SQL window is a cheap pre-filter; the exact local-day check happens in JS.
  const todays = (await transactions.find({ user_id: user.id, created_at: { $gte: since } }).toArray()).filter(
    (t) => dayKey(t.created_at) === today
  );
  const credit = todays.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
  const payment = todays.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0);
  const owing = await customers
    .find({ user_id: user.id, balance: { $gt: 0 } }, { projection: { _id: 0, name: 1, balance: 1 } })
    .sort({ balance: -1 })
    .toArray();
  const top = owing[0];
  const outstanding = owing.reduce((s, c) => s + c.balance, 0);
  const lowStock = (
    await stockFlags.find({ user_id: user.id, resolved: false }).sort({ flagged_at: -1 }).limit(3).toArray()
  ).map((r) => r.item);
  const R = (n) => Math.round(n);
  const en =
    `Today in ${user.shop_name}: ${todays.length} entries. ` +
    `You gave ${R(credit)} rupees on credit and received ${R(payment)} rupees. ` +
    `Total outstanding is ${R(outstanding)} rupees` +
    (top ? `, and the biggest balance is ${top.name} with ${R(top.balance)} rupees. ` : '. ') +
    (lowStock.length ? `Running low on: ${lowStock.join(', ')}.` : 'No stock alerts.');
  // Roman Urdu uses number WORDS so that text-to-speech reads it correctly ("pandrah sau pachaas", not "1550").
  const roman =
    `Aaj aap ki dukaan mein ${W(todays.length)} entries hui. ` +
    `Aap ne ${W(credit)} rupay ka udhaar diya aur ${W(payment)} rupay wasool kiye. ` +
    `Kul baqaya ${W(outstanding)} rupay hai` +
    (top ? `, sab se zyada ${top.name} ka ${W(top.balance)} rupay hai. ` : '. ') +
    (lowStock.length ? `${lowStock.join(', ')} khatam ho rahe hain.` : 'Koi stock alert nahi hai.');
  // Urdu script: read by an Urdu (ur-PK) voice. Digits are kept - Urdu voices read digits correctly.
  const urdu =
    `آج آپ کی دکان میں ${todays.length} اندراجات ہوئے۔ ` +
    `آپ نے ${R(credit)} روپے کا ادھار دیا اور ${R(payment)} روپے وصول کیے۔ ` +
    `کل باقی رقم ${R(outstanding)} روپے ہے` +
    (top ? `، اور سب سے زیادہ ${top.name} کے ${R(top.balance)} روپے ہیں۔ ` : '۔ ') +
    (lowStock.length ? `${lowStock.join('، ')} ختم ہو رہے ہیں۔` : 'کوئی اسٹاک الرٹ نہیں ہے۔');
  return {
    date: today,
    entries: todays.length,
    credit,
    payment,
    outstanding,
    top_debtor: top || null,
    low_stock: lowStock,
    text: { english: en, roman_urdu: roman, urdu },
  };
}
