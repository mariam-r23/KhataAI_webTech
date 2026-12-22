import { Router } from 'express';
import { z } from 'zod';
import { customers, transactions, reminderLog, withTransaction } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/errors.js';
import { getCustomer, insertCustomer, listCustomers, nameKey, listTransactions, normalizeName } from '../services/ledger.js';
import { scoreOneCustomer } from '../services/trustScore.js';
const router = Router();
const id = z.object({ id: z.coerce.number().int().positive() });
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{10,15}$/, 'Enter a valid phone number')
  .or(z.literal(''))
  .nullish()
  .transform((v) => (v ? v : null));
// Optional udhaar limit: '' or null clears it, otherwise a positive number.
const creditLimit = z
  .union([
    z.literal('').transform(() => null),
    z.null(),
    z.coerce.number({ error: 'Limit must be a number' }).positive('Limit must be greater than 0').max(10_000_000),
  ])
  .optional();
const createSchema = z.object({ name: z.string().trim().min(1, 'Name is required').max(60), phone, credit_limit: creditLimit });
const updateSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  phone: phone.optional(),
  credit_limit: creditLimit,
});
router.get('/', validate({ query: z.object({ q: z.string().trim().max(60).optional() }) }), async (req, res) => {
  res.json({ customers: await listCustomers(req.user.id, req.valid.query) });
});

router.post('/', validate({ body: createSchema }), async (req, res) => {
  const name = normalizeName(req.valid.body.name);
  if (await customers.findOne({ user_id: req.user.id, name_key: nameKey(name) })) {
    throw new AppError(409, `You already have a customer named ${name}.`);
  }
  const { id: newId } = await insertCustomer(req.user.id, name, req.valid.body.phone, undefined, req.valid.body.credit_limit ?? null);
  res.status(201).json({ customer: await getCustomer(req.user.id, newId) });
});

router.get('/:id', validate({ params: id }), async (req, res) => {
  const customer = await getCustomer(req.user.id, req.valid.params.id);
  const { rows } = await listTransactions(req.user.id, { customerId: customer.id, limit: 100 });
  res.json({ customer, transactions: rows, trust: await scoreOneCustomer(req.user.id, customer.id) });
});

router.patch('/:id', validate({ params: id, body: updateSchema }), async (req, res) => {
  const customer = await getCustomer(req.user.id, req.valid.params.id);
  const { name, phone: newPhone, credit_limit: newLimit } = req.valid.body;
  const finalName = name ? normalizeName(name) : customer.name;
  const clash = await customers.findOne({ user_id: req.user.id, name_key: nameKey(finalName), id: { $ne: customer.id } });
  if (clash) throw new AppError(409, `You already have a customer named ${finalName}.`);
  await customers.updateOne(
    { id: customer.id },
    { $set: { name: finalName, name_key: nameKey(finalName), phone: newPhone === undefined ? customer.phone : newPhone,
      credit_limit: newLimit === undefined ? customer.credit_limit : newLimit } }
  );
  res.json({ customer: await getCustomer(req.user.id, customer.id) });
});

router.delete('/:id', validate({ params: id }), async (req, res) => {
  const customer = await getCustomer(req.user.id, req.valid.params.id);
  await withTransaction(async (session) => {
    await transactions.deleteMany({ customer_id: customer.id }, { session });
    await reminderLog.deleteMany({ customer_id: customer.id }, { session });
    await customers.deleteOne({ id: customer.id }, { session });
  });
  res.status(204).end();
});

export default router;
