import { customers as customerDocs, transactions, reminderLog } from '../db/index.js';
import { daysBetween } from '../utils/time.js';
/** 03xx-xxxxxxx / +92... / 92... -> digits-only international format wa.me expects. */ export function normalizePhone(
  raw
) {
  if (!raw) return null;
  let d = String(raw).replace(/[^\d]/g, '');
  if (d.startsWith('0')) d = '92' + d.slice(1);
  return d.length >= 11 ? d : null;
}
export function draftMessage({ name, amount, shop, lang = 'roman' }) {
  const rs = Math.round(amount);
  if (lang === 'english') {
    return `Hello ${name}, this is a gentle reminder from ${shop}: Rs ${rs} is still pending on your account. Please pay when convenient. Thank you!`;
  }
  if (lang === 'urdu') {
    return `السلام علیکم ${name}، ${shop} کی طرف سے یاد دہانی: آپ کے ${rs} روپے ادھار باقی ہیں۔ براہِ مہربانی سہولت سے ادا کر دیجیے گا۔ شکریہ!`;
  }
  return `Salam ${name} bhai/baji, ${shop} ki taraf se yaad-dahani: aap ka Rs ${rs} udhaar abhi baqi hai. Jab mumkin ho ada kar dijiye ga, shukriya!`;
}
export async function getReminders(user, lang = 'roman') {
  const owing = await customerDocs.find({ user_id: user.id, balance: { $gt: 0 } }).sort({ balance: -1 }).toArray();
  return Promise.all(
    owing.map(async (c) => {
      const txns = await transactions.find({ customer_id: c.id }).sort({ created_at: 1 }).toArray();
      const anchor = txns.findLast((t) => t.type === 'payment')?.created_at ?? txns[0]?.created_at ?? c.created_at;
      const reminder = await reminderLog.findOne({ customer_id: c.id }, { sort: { sent_at: -1 } });
      const message = draftMessage({ name: c.name, amount: c.balance, shop: user.shop_name, lang });
      const phone = normalizePhone(c.phone);
      return {
        customer_id: c.id,
        customer_name: c.name,
        phone: c.phone,
        outstanding: c.balance,
        days_since_payment: daysBetween(anchor),
        last_reminded_at: reminder?.sent_at ?? null,
        message,
        whatsapp_url: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null,
      };
    })
  );
}

export async function logReminder(userId, customerId, message) {
  const c = await customerDocs.findOne({ id: customerId, user_id: userId });
  if (!c) return null;
  const sentAt = new Date().toISOString();
  await reminderLog.insertOne({ user_id: userId, customer_id: customerId, message, sent_at: sentAt });
  return { sent_at: sentAt };
}
