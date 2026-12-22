import { customers, transactions, nextId, noId, withTransaction } from '../db/index.js';
import { notFound } from '../utils/errors.js';

const round2 = (n) => Math.round(n * 100) / 100;
export const normalizeName = (n) => String(n).trim().replace(/\s+/g, ' ');
export const nameKey = (n) => normalizeName(n).toLowerCase();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const view = { projection: { _id: 0, name_key: 0 } };

export async function insertCustomer(userId, name, phone = null, session, creditLimit = null) {
  const clean = normalizeName(name);
  const doc = {
    id: await nextId('customers'),
    user_id: userId,
    name: clean,
    name_key: nameKey(clean),
    phone,
    balance: 0,
    credit_limit: creditLimit,
    created_at: new Date().toISOString(),
  };
  await customers.insertOne({ ...doc }, { session });
  return doc;
}

/** Re-walk a customer's history in order and rewrite every balance_after + the customer's balance. */
async function recomputeCustomer(customerId, session) {
  const txns = await transactions.find({ customer_id: customerId }, { session }).sort({ created_at: 1, id: 1 }).toArray();
  let running = 0;
  for (const t of txns) {
    running = round2(running + (t.type === 'credit' ? t.amount : -t.amount));
    await transactions.updateOne({ id: t.id }, { $set: { balance_after: running } }, { session });
  }
  await customers.updateOne({ id: customerId }, { $set: { balance: running } }, { session });
}

async function insertTransaction(userId, input, session) {
  let customer;
  if (input.customerId) {
    customer = await customers.findOne({ id: input.customerId, user_id: userId }, { session });
  } else {
    customer =
      (await customers.findOne({ user_id: userId, name_key: nameKey(input.customerName) }, { session })) ??
      (await insertCustomer(userId, input.customerName, null, session));
  }
  if (!customer) throw notFound('Customer not found');

  const id = await nextId('transactions');
  await transactions.insertOne(
    {
      id,
      user_id: userId,
      customer_id: customer.id,
      type: input.type,
      amount: round2(input.amount),
      item: input.item ? String(input.item).trim() || null : null,
      source: input.source || 'manual',
      balance_after: 0,
      created_at: input.createdAt || new Date().toISOString(),
    },
    { session }
  );
  await recomputeCustomer(customer.id, session);
  return getTransaction(userId, id, session);
}

export const recordTransaction = (userId, input) => withTransaction((s) => insertTransaction(userId, input, s));

/** Saves many entries atomically (all or nothing), used by the photo review screen. */
export const recordMany = (userId, items) =>
  withTransaction(async (s) => {
    const saved = [];
    for (const i of items) saved.push(await insertTransaction(userId, i, s));
    return saved;
  });

/** Adds customer_name to each transaction. */
export async function withNames(userId, rows, session) {
  const list = await customers.find({ user_id: userId }, { session }).toArray();
  const names = new Map(list.map((c) => [c.id, c.name]));
  return rows.map((t) => ({ ...t, customer_name: names.get(t.customer_id) }));
}

export async function getTransaction(userId, id, session) {
  const t = await transactions.findOne({ id, user_id: userId }, { ...noId, session });
  return t ? (await withNames(userId, [t], session))[0] : null;
}

export async function deleteTransaction(userId, id) {
  const txn = await getTransaction(userId, id);
  if (!txn) throw notFound('Transaction not found');
  await withTransaction(async (session) => {
    await transactions.deleteOne({ id }, { session });
    await recomputeCustomer(txn.customer_id, session);
  });
}

export async function listTransactions(userId, { customerId, type, q, limit = 50, offset = 0 } = {}) {
  const where = { user_id: userId };
  if (customerId) where.customer_id = customerId;
  if (type) where.type = type;
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    const matches = await customers.find({ user_id: userId, name: re }).toArray();
    where.$or = [{ item: re }, { customer_id: { $in: matches.map((c) => c.id) } }];
  }
  const total = await transactions.countDocuments(where);
  const rows = await transactions.find(where, noId).sort({ created_at: -1, id: -1 }).skip(offset).limit(limit).toArray();
  return { total, rows: await withNames(userId, rows) };
}

export async function listCustomers(userId, { q } = {}) {
  const where = { user_id: userId };
  if (q) where.name = new RegExp(escapeRegex(q), 'i');
  const list = await customers.find(where, view).sort({ balance: -1, name_key: 1 }).toArray();
  const last = await transactions
    .aggregate([{ $match: { user_id: userId } }, { $group: { _id: '$customer_id', at: { $max: '$created_at' } } }])
    .toArray();
  const at = new Map(last.map((r) => [r._id, r.at]));
  return list.map((c) => ({ ...c, last_activity: at.get(c.id) ?? null }));
}

export async function getCustomer(userId, id) {
  const c = await customers.findOne({ id, user_id: userId }, view);
  if (!c) throw notFound('Customer not found');
  return c;
}

/**
 * Soft credit-limit check. Returns a warning when a credit entry pushed the customer past their limit
 * (we warn, we never block - the shopkeeper decides). Returns null otherwise.
 */
export async function limitWarning(userId, transaction) {
  if (!transaction || transaction.type !== 'credit') return null;
  const c = await customers.findOne({ id: transaction.customer_id, user_id: userId });
  if (!c || !c.credit_limit || c.balance <= c.credit_limit) return null;
  return {
    customer_id: c.id,
    customer_name: c.name,
    limit: c.credit_limit,
    balance: c.balance,
    over_by: round2(c.balance - c.credit_limit),
  };
}
