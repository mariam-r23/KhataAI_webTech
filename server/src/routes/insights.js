import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { getDashboard } from '../services/dashboard.js';
import { scoreAllCustomers } from '../services/trustScore.js';
import { getDailySummary } from '../services/summary.js';
import { getReminders, logReminder } from '../services/reminders.js';
import { addStockFlag, deleteStock, listStock, setResolved } from '../services/stock.js';
import { notFound } from '../utils/errors.js';
const router = Router();
const idParam = z.object({ id: z.coerce.number().int().positive() });
router.get('/dashboard', async (req, res) => res.json(await getDashboard(req.user.id)));
router.get('/score', async (req, res) => res.json(await scoreAllCustomers(req.user.id)));
router.get('/summary/today', async (req, res) => res.json(await getDailySummary(req.user))); // --- reminders ---
router.get(
  '/reminders',
  validate({ query: z.object({ lang: z.enum(['roman', 'english', 'urdu']).default('roman') }) }),
  async (req, res) => {
    res.json({ reminders: await getReminders(req.user, req.valid.query.lang) });
  }
);
router.post(
  '/reminders/:id/log',
  validate({ params: idParam, body: z.object({ message: z.string().trim().min(1).max(500) }) }),
  async (req, res) => {
    const out = await logReminder(req.user.id, req.valid.params.id, req.valid.body.message);
    if (!out) throw notFound('Customer not found');
    res.status(201).json(out);
  }
); // --- stock flags ---
router.get('/stock', async (req, res) => res.json(await { flags: await listStock(req.user.id, true) }));
router.post(
  '/stock',
  validate({ body: z.object({ item: z.string().trim().min(1, 'Item is required').max(60) }) }),
  async (req, res) => {
    res.status(201).json({ flag: await addStockFlag(req.user.id, req.valid.body.item) });
  }
);
router.patch(
  '/stock/:id',
  validate({ params: idParam, body: z.object({ resolved: z.boolean() }) }),
  async (req, res) => {
    await setResolved(req.user.id, req.valid.params.id, req.valid.body.resolved);
    res.json({ ok: true });
  }
);
router.delete('/stock/:id', validate({ params: idParam }), async (req, res) => {
  await deleteStock(req.user.id, req.valid.params.id);
  res.status(204).end();
});
export default router;
