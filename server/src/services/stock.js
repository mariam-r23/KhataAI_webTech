import { stockFlags, nextId, noId } from '../db/index.js';
import { notFound } from '../utils/errors.js';

export const listStock = (userId, includeResolved = false) =>
  stockFlags
    .find({ user_id: userId, ...(includeResolved ? {} : { resolved: false }) }, noId)
    .sort({ resolved: 1, flagged_at: -1 })
    .toArray();

export async function addStockFlag(userId, item) {
  const clean = item.trim();
  // Avoid duplicate open flags for the same item.
  const open = await listStock(userId);
  const dup = open.find((f) => f.item.toLowerCase() === clean.toLowerCase());
  if (dup) return { ...dup, duplicate: true };
  const id = await nextId('stock_flags');
  await stockFlags.insertOne({ id, user_id: userId, item: clean, resolved: false, flagged_at: new Date().toISOString() });
  return { id, item: clean, resolved: false };
}

export async function setResolved(userId, id, resolved) {
  const r = await stockFlags.updateOne({ id, user_id: userId }, { $set: { resolved } });
  if (!r.matchedCount) throw notFound('Stock flag not found');
}

export async function deleteStock(userId, id) {
  const r = await stockFlags.deleteOne({ id, user_id: userId });
  if (!r.deletedCount) throw notFound('Stock flag not found');
}
