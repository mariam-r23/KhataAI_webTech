import { Router } from 'express';
import { transactions } from '../db/index.js';
import { withNames } from '../services/ledger.js';

const router = Router();

/** Quote a CSV cell. Cells starting with = + - @ are prefixed so Excel can't run them as formulas (CSV injection). */
export function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// The whole khata as a spreadsheet: proof of income / credit history for banks, accountants, or a backup.
router.get('/ledger.csv', async (req, res) => {
  const found = await transactions.find({ user_id: req.user.id }).sort({ created_at: 1, id: 1 }).toArray();
  const rows = (await withNames(req.user.id, found)).map((t) => ({ ...t, customer: t.customer_name }));
  const header = ['Date', 'Customer', 'Type', 'Amount (Rs)', 'Item', 'Entered via', 'Customer balance after (Rs)'];
  const lines = [header.join(',')].concat(
    rows.map((r) =>
      [r.created_at.slice(0, 10), r.customer, r.type === 'credit' ? 'Udhaar given' : 'Payment received', r.amount, r.item, r.source, r.balance_after]
        .map(csvCell)
        .join(',')
    )
  );
  res
    .type('text/csv; charset=utf-8')
    .set('Content-Disposition', 'attachment; filename="khata-ledger.csv"')
    .send('\uFEFF' + lines.join('\r\n')); // BOM so Excel opens Urdu/Unicode names correctly
});

export default router;
