import { getAging } from './aging.js';
import { customers as customerDocs, transactions, stockFlags, noId } from '../db/index.js';
import { withNames } from './ledger.js';
import { dayKey, lastDays, todayKey } from '../utils/time.js';
export async function getDashboard(userId) {
  const customers = await customerDocs
    .find({ user_id: userId }, { projection: { _id: 0, id: 1, name: 1, balance: 1 } })
    .toArray();
  const owing = customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);
  const totalOutstanding = owing.reduce((s, c) => s + c.balance, 0); // Last 30 days of transactions are enough for every figure on the dashboard.
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const rows = await transactions
    .find({ user_id: userId, created_at: { $gte: since } }, noId)
    .sort({ created_at: -1, id: -1 })
    .toArray();
  const recent = await withNames(userId, rows);
  const days = lastDays(7);
  const series = Object.fromEntries(days.map((d) => [d, { date: d, credit: 0, payment: 0 }]));
  const today = todayKey();
  let todayCredit = 0,
    todayPayment = 0,
    monthCredit = 0,
    monthPayment = 0;
  for (const t of recent) {
    const k = dayKey(t.created_at);
    if (series[k]) series[k][t.type] += t.amount;
    if (t.type === 'credit') monthCredit += t.amount;
    else monthPayment += t.amount;
    if (k === today) {
      if (t.type === 'credit') todayCredit += t.amount;
      else todayPayment += t.amount;
    }
  }
  const openStock = await stockFlags.countDocuments({ user_id: userId, resolved: false });
  return {
    totals: {
      outstanding: Math.round(totalOutstanding),
      customers: customers.length,
      customers_owing: owing.length,
      open_stock_flags: openStock,
    },
    today: { credit: todayCredit, payment: todayPayment },
    last_30_days: { credit: monthCredit, payment: monthPayment },
    series: days.map((d) => series[d]),
    aging: await getAging(userId),
    top_debtors: owing.slice(0, 5),
    recent_transactions: recent.slice(0, 8),
  };
}
