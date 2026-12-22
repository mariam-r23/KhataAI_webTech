import { customers, transactions } from '../db/index.js';
import { daysBetween } from '../utils/time.js';

const BUCKETS = [
  { key: 'fresh', label: '0-7 days', max: 7 },
  { key: 'due', label: '8-30 days', max: 30 },
  { key: 'late', label: '31-60 days', max: 60 },
  { key: 'stale', label: '60+ days', max: Infinity },
];

/**
 * "How old is my udhaar?" - groups every customer who owes money by how long it has been since they
 * last paid (or, if they never paid, since their first entry). Old udhaar is the money most likely to be lost.
 */
export async function getAging(userId) {
  const owing = await customers.find({ user_id: userId, balance: { $gt: 0 } }).toArray();
  const out = BUCKETS.map((b) => ({ key: b.key, label: b.label, customers: 0, amount: 0 }));
  for (const c of owing) {
    const txns = await transactions.find({ customer_id: c.id }).sort({ created_at: 1 }).toArray();
    const anchor = txns.findLast((t) => t.type === 'payment')?.created_at ?? txns[0]?.created_at ?? c.created_at;
    const days = daysBetween(anchor);
    const i = BUCKETS.findIndex((b) => days <= b.max);
    out[i].customers += 1;
    out[i].amount += c.balance;
  }
  return out.map((b) => ({ ...b, amount: Math.round(b.amount) }));
}
