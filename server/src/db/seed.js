import bcrypt from 'bcryptjs';
import { users, customers, transactions, stockFlags, reminderLog, nextId, connectDb, closeDb } from './index.js';
import { insertCustomer, recordTransaction } from '../services/ledger.js';
import { addStockFlag } from '../services/stock.js'; // Invented demo personas only: never put real people's financial data in a demo.
const EMAIL = 'demo@khata.ai';
await connectDb();
const old = await users.findOne({ email: EMAIL });
if (old) {
  for (const c of [customers, transactions, stockFlags, reminderLog]) await c.deleteMany({ user_id: old.id });
  await users.deleteOne({ id: old.id });
}
const uid = await nextId('users');
await users.insertOne({
  id: uid,
  name: 'Demo Shopkeeper',
  shop_name: 'Demo Kiryana Store',
  email: EMAIL,
  password_hash: bcrypt.hashSync('demo1234', 10),
  created_at: new Date().toISOString(),
});

const people = {
  Aslam: '0300 1234567',
  Bilal: '0311 2345678',
  'Sara Khan': '0321 3456789',
  Hamza: '0333 4567890',
  'Ayesha Bibi': '',
  Zain: '0345 5678901',
  'Mr. Farooq': '0300 9876543',
};
for (const [name, phone] of Object.entries(people)) {
  await insertCustomer(uid, name, phone || null);
}

// [daysAgo, customer, type, amount, item, source]
const history = [
  [28, 'Aslam', 'credit', 1800, 'atta', 'photo'],
  [24, 'Aslam', 'payment', 800, null, 'manual'],
  [12, 'Aslam', 'credit', 950, 'ghee', 'voice'],
  [27, 'Bilal', 'credit', 600, 'chini', 'photo'],
  [20, 'Bilal', 'payment', 600, null, 'manual'],
  [6, 'Bilal', 'credit', 350, 'chawal', 'voice'],
  [2, 'Bilal', 'payment', 350, null, 'voice'],
  [26, 'Sara Khan', 'credit', 4200, 'monthly rashan', 'photo'],
  [10, 'Sara Khan', 'payment', 1000, null, 'manual'],
  [18, 'Hamza', 'credit', 500, 'cooking oil', 'manual'],
  [14, 'Hamza', 'payment', 500, null, 'manual'],
  [4, 'Hamza', 'credit', 700, 'daal', 'voice'],
  [1, 'Hamza', 'payment', 300, null, 'manual'],
  [22, 'Ayesha Bibi', 'credit', 1500, 'doodh', 'photo'],
  [9, 'Zain', 'credit', 250, 'biscuit', 'manual'],
  [8, 'Zain', 'payment', 250, null, 'manual'],
  [3, 'Zain', 'credit', 400, 'chai patti', 'voice'],
  [16, 'Mr. Farooq', 'credit', 2300, 'atta', 'photo'],
  [5, 'Mr. Farooq', 'payment', 2300, null, 'manual'],
  [0, 'Mr. Farooq', 'credit', 900, 'soap', 'manual'],
  [0, 'Aslam', 'payment', 400, null, 'manual'],
  [0, 'Sara Khan', 'credit', 650, 'chai', 'voice'],
];
for (const [ago, name, type, amount, item, source] of history) {
  const createdAt = new Date(
    Date.now() - ago * 86_400_000 - Math.floor(Math.random() * 3_600_000)
  ).toISOString();
  await recordTransaction(uid, { customerName: name, type, amount, item, source, createdAt });
}
// Udhaar limits so the demo shows the warning meter (Aslam is already over his).
for (const [name, limit] of [['Aslam', 1500], ['Sara Khan', 5000], ['Ayesha Bibi', 2000]]) {
  await customers.updateOne({ user_id: uid, name }, { $set: { credit_limit: limit } });
}
await addStockFlag(uid, 'chini');
await addStockFlag(uid, 'cooking oil');
console.log(`Seeded demo account -> email: ${EMAIL} password: demo1234`);
await closeDb();
