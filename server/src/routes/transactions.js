import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { deleteTransaction, limitWarning, listTransactions, recordMany, recordTransaction } from '../services/ledger.js';
const router = Router();
const type = z.enum(['credit', 'payment']);
const amount = z.coerce
  .number({ error: 'Amount must be a number' })
  .positive('Amount must be greater than 0')
  .max(10_000_000, 'Amount is too large');
const item = z.string().trim().max(80).nullish();
const source = z.enum(['photo', 'voice', 'manual']).default('manual');
const createSchema = z
  .object({
    customer_id: z.coerce.number().int().positive().optional(),
    customer_name: z.string().trim().min(1).max(60).optional(),
    type,
    amount,
    item,
    source,
  })
  .refine((v) => v.customer_id || v.customer_name, {
    message: 'customer_id or customer_name is required',
    path: ['customer_name'],
  });
const bulkSchema = z.object({
  source,
  entries: z
    .array(
      z.object({
        customer_name: z.string().trim().min(1, 'Customer name is required').max(60),
        type,
        amount,
        item,
      })
    )
    .min(1, 'Nothing to save')
    .max(50, 'Too many entries at once (max 50)'),
});
const listQuery = z.object({
  customer_id: z.coerce.number().int().positive().optional(),
  type: type.optional(),
  q: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
router.get('/', validate({ query: listQuery }), async (req, res) => {
  const { customer_id, ...rest } = req.valid.query;
  res.json(await listTransactions(req.user.id, { customerId: customer_id, ...rest }));
});
router.post('/', validate({ body: createSchema }), async (req, res) => {
  const b = req.valid.body;
  const transaction = await recordTransaction(req.user.id, {
    customerId: b.customer_id,
    customerName: b.customer_name,
    type: b.type,
    amount: b.amount,
    item: b.item,
    source: b.source,
  });
  res.status(201).json({ transaction, warning: await limitWarning(req.user.id, transaction) });
});
router.post('/bulk', validate({ body: bulkSchema }), async (req, res) => {
  const { entries, source: src } = req.valid.body;
  const saved = await recordMany(
    req.user.id,
    entries.map((e) => ({
      customerName: e.customer_name,
      type: e.type,
      amount: e.amount,
      item: e.item,
      source: src,
    }))
  );
  const seen = new Set();
  const warnings = (await Promise.all(saved.map((t) => limitWarning(req.user.id, t)))).filter(
    (w) => w && !seen.has(w.customer_id) && seen.add(w.customer_id)
  );
  res.status(201).json({ saved: saved.length, transactions: saved, warnings });
});
router.delete(
  '/:id',
  validate({ params: z.object({ id: z.coerce.number().int().positive() }) }),
  async (req, res) => {
    await deleteTransaction(req.user.id, req.valid.params.id);
    res.status(204).end();
  }
);
export default router;
