// MongoDB connection. Documents keep a numeric `id` so the API and React app stay the same.
import { MongoClient } from 'mongodb';
import { config } from '../config.js';

const client = new MongoClient(config.mongoUri, { ignoreUndefined: true });
const database = client.db(config.dbName);

export const users = database.collection('users');
export const customers = database.collection('customers');
export const transactions = database.collection('transactions');
export const stockFlags = database.collection('stock_flags');
export const reminderLog = database.collection('reminder_log');
const counters = database.collection('counters');

export const noId = { projection: { _id: 0 } };

export async function nextId(name) {
  const c = await counters.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return c.seq;
}

/** Runs fn inside a transaction: all writes succeed or none do. */
export const withTransaction = (fn) => client.withSession((s) => s.withTransaction(() => fn(s)));

let ready;
/** Connects once per server instance and creates the indexes. */
export function connectDb() {
  ready ??= (async () => {
    await client.connect();
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      users.createIndex({ id: 1 }, { unique: true }),
      customers.createIndex({ user_id: 1, name_key: 1 }, { unique: true }),
      customers.createIndex({ id: 1 }, { unique: true }),
      transactions.createIndex({ user_id: 1, created_at: -1 }),
      transactions.createIndex({ customer_id: 1 }),
      stockFlags.createIndex({ user_id: 1, resolved: 1 }),
    ]);
  })().catch((err) => {
    ready = undefined;
    throw err;
  });
  return ready;
}

export const closeDb = () => client.close();
export const dropDb = () => database.dropDatabase();
