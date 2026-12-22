import { customers, transactions } from '../db/index.js';
import { daysBetween } from '../utils/time.js';
const clamp01 = (n) => Math.min(1, Math.max(0, n));
export const bandOf = (score) => (score < 40 ? 'low' : score < 75 ? 'medium' : 'high');
/** * Per-customer trust score (0-100). Deliberately simple and explainable (v1 heuristic, * NOT a bank-grade credit score): * 50% repayment rate paid back / credit given * 30% outstanding ratio 1 - (still owed / credit given) * 20% recency how recently they last paid (only matters while they owe) */ export function scoreCustomer(
  customer,
  txns
) {
  if (txns.length < 2) {
    return { score: null, band: 'insufficient_data', factors: [], note: 'Needs at least 2 entries.' };
  }
  const credit = txns.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
  const paid = txns.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0);
  const owed = Math.max(customer.balance, 0);
  const repayment = credit > 0 ? clamp01(paid / credit) : 1;
  const outstanding = credit > 0 ? clamp01(1 - owed / credit) : 1;
  let recency = 1;
  let recencyDetail = 'Nothing owed right now';
  if (owed > 0) {
    const lastPay = [...txns].reverse().find((t) => t.type === 'payment');
    const anchor = lastPay ? lastPay.created_at : txns[0].created_at;
    const d = daysBetween(anchor);
    recency = clamp01(1 - d / 60);
    recencyDetail = lastPay ? `Last payment ${d} day(s) ago` : `No payment yet, first entry ${d} day(s) ago`;
  }
  const score = Math.round((repayment * 0.5 + outstanding * 0.3 + recency * 0.2) * 100);
  return {
    score,
    band: bandOf(score),
    factors: [
      {
        name: 'Repayment rate',
        weight: 0.5,
        detail: `${Math.round(repayment * 100)}% of credit given has been repaid`,
      },
      {
        name: 'Outstanding ratio',
        weight: 0.3,
        detail: `Rs ${Math.round(owed)} still owed of Rs ${Math.round(credit)} given`,
      },
      { name: 'Payment recency', weight: 0.2, detail: recencyDetail },
    ],
    note: 'Heuristic v1 score, not a bank-grade credit score.',
  };
}
const history = (customerId) =>
  transactions.find({ customer_id: customerId }).sort({ created_at: 1, id: 1 }).toArray();

export async function scoreAllCustomers(userId) {
  const list = await customers.find({ user_id: userId }).toArray();
  const rows = await Promise.all(
    list.map(async (c) => ({
      customer_id: c.id,
      name: c.name,
      balance: c.balance,
      ...scoreCustomer(c, await history(c.id)),
    }))
  );
  const scored = rows.filter((r) => r.score !== null);
  const average = scored.length ? Math.round(scored.reduce((s, r) => s + r.score, 0) / scored.length) : null;
  return {
    average,
    band: average === null ? 'insufficient_data' : bandOf(average),
    customers: rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1)),
  };
}
export async function scoreOneCustomer(userId, customerId) {
  const c = await customers.findOne({ id: customerId, user_id: userId });
  return c ? scoreCustomer(c, await history(c.id)) : null;
}
