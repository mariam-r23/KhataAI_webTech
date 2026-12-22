// Run with: npm test (uses a local MongoDB replica set and AI mock mode)
process.env.NODE_ENV = 'test';
process.env.MONGODB_DB = 'khataai_test'; // dropped before every run
process.env.AI_MOCK = 'true';
process.env.JWT_SECRET = 'test-secret';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
const { default: app } = await import('../src/app.js');
const { connectDb, dropDb, closeDb } = await import('../src/db/index.js');
const { ruleParse, extractAmount } = await import('../src/services/ai/ruleParser.js');
let server, base, tokenA, tokenB;
before(async () => {
  await dropDb();
  await connectDb();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await closeDb();
});
const call = async (method, path, { token, body, form } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
};
test('register + login + me', async () => {
  const reg = await call('POST', '/auth/register', {
    body: { name: 'Ali', shop_name: 'Ali Store', email: 'ali@test.com', password: 'secret123' },
  });
  assert.equal(reg.status, 201);
  tokenA = reg.json.token;
  assert.ok(!('password_hash' in reg.json.user));
  const login = await call('POST', '/auth/login', { body: { email: 'ALI@test.com', password: 'secret123' } });
  assert.equal(login.status, 200);
  const me = await call('GET', '/auth/me', { token: tokenA });
  assert.equal(me.json.user.shop_name, 'Ali Store');
  const reg2 = await call('POST', '/auth/register', {
    body: { name: 'Bob', shop_name: 'Bob Store', email: 'bob@test.com', password: 'secret123' },
  });
  tokenB = reg2.json.token;
});
test('auth validation + errors', async () => {
  assert.equal(
    (
      await call('POST', '/auth/register', {
        body: { name: 'A', shop_name: 'x', email: 'bad', password: '1' },
      })
    ).status,
    400
  );
  assert.equal(
    (
      await call('POST', '/auth/register', {
        body: { name: 'Ali', shop_name: 'Ali Store', email: 'ali@test.com', password: 'secret123' },
      })
    ).status,
    409
  );
  assert.equal(
    (await call('POST', '/auth/login', { body: { email: 'ali@test.com', password: 'wrongpass' } })).status,
    401
  );
  assert.equal((await call('GET', '/customers')).status, 401);
  assert.equal((await call('GET', '/customers', { token: 'garbage' })).status, 401);
});
test('credit + payment keep balances correct', async () => {
  const a = await call('POST', '/transactions', {
    token: tokenA,
    body: { customer_name: ' aslam ', type: 'credit', amount: 500, item: 'atta' },
  });
  assert.equal(a.status, 201);
  assert.equal(a.json.transaction.balance_after, 500);
  const b = await call('POST', '/transactions', {
    token: tokenA,
    body: { customer_name: 'Aslam', type: 'payment', amount: 200 },
  });
  assert.equal(b.json.transaction.balance_after, 300);
  const list = await call('GET', '/customers', { token: tokenA });
  assert.equal(list.json.customers.length, 1); // case/space-insensitive match reused the same customer
  assert.equal(list.json.customers[0].balance, 300);
});
test('transaction validation', async () => {
  const bad = [
    { customer_name: 'X', type: 'gift', amount: 5 },
    { customer_name: 'X', type: 'credit', amount: -5 },
    { customer_name: 'X', type: 'credit', amount: 'abc' },
    { type: 'credit', amount: 5 },
  ];
  for (const body of bad)
    assert.equal((await call('POST', '/transactions', { token: tokenA, body })).status, 400);
});
test('bulk save is atomic', async () => {
  const bad = await call('POST', '/transactions/bulk', {
    token: tokenA,
    body: {
      source: 'photo',
      entries: [
        { customer_name: 'Z', type: 'credit', amount: 10 },
        { customer_name: 'Y', type: 'credit', amount: 0 },
      ],
    },
  });
  assert.equal(bad.status, 400);
  const before = (await call('GET', '/customers', { token: tokenA })).json.customers.length;
  assert.equal(before, 1); // nothing from the failed batch was saved
  const ok = await call('POST', '/transactions/bulk', {
    token: tokenA,
    body: {
      source: 'photo',
      entries: [
        { customer_name: 'Bilal', type: 'credit', amount: 700 },
        { customer_name: 'Sara', type: 'credit', amount: 100 },
      ],
    },
  });
  assert.equal(ok.json.saved, 2);
});
test("users cannot see or touch each other's data", async () => {
  const mine = (await call('GET', '/customers', { token: tokenA })).json.customers;
  const aslam = mine.find((c) => c.name.toLowerCase() === 'aslam');
  assert.equal((await call('GET', `/customers/${aslam.id}`, { token: tokenB })).status, 404);
  assert.equal((await call('DELETE', `/customers/${aslam.id}`, { token: tokenB })).status, 404);
  assert.equal((await call('GET', '/customers', { token: tokenB })).json.customers.length, 0);
});
test('deleting a transaction recomputes the balance', async () => {
  const aslam = (await call('GET', '/customers', { token: tokenA })).json.customers.find(
    (c) => c.name.toLowerCase() === 'aslam'
  );
  const detail = (await call('GET', `/customers/${aslam.id}`, { token: tokenA })).json;
  const credit = detail.transactions.find((t) => t.type === 'credit');
  assert.equal((await call('DELETE', `/transactions/${credit.id}`, { token: tokenA })).status, 204);
  const after = (await call('GET', `/customers/${aslam.id}`, { token: tokenA })).json;
  assert.equal(after.customer.balance, -200); // only the Rs 200 payment remains
});
test('dashboard, score, reminders, summary, stock', async () => {
  const dash = await call('GET', '/dashboard', { token: tokenA });
  assert.equal(dash.status, 200);
  assert.equal(dash.json.series.length, 7);
  assert.equal(dash.json.totals.outstanding, 800);
  assert.equal((await call('GET', '/score', { token: tokenA })).status, 200);
  const rem = await call('GET', '/reminders?lang=english', { token: tokenA });
  assert.equal(rem.json.reminders.length, 2);
  assert.match(rem.json.reminders[0].message, /Rs 700/);
  assert.equal((await call('GET', '/reminders?lang=klingon', { token: tokenA })).status, 400);
  const sum = await call('GET', '/summary/today', { token: tokenA });
  assert.match(sum.json.text.english, /Ali Store/);
  const s1 = await call('POST', '/stock', { token: tokenA, body: { item: 'chini' } });
  const s2 = await call('POST', '/stock', { token: tokenA, body: { item: 'CHINI' } });
  assert.equal(s2.json.flag.duplicate, true);
  assert.equal(
    (await call('PATCH', `/stock/${s1.json.flag.id}`, { token: tokenA, body: { resolved: true } })).status,
    200
  );
});
test('AI mock: voice + photo flows', async () => {
  const fd = new FormData();
  fd.append('file', new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }), 'rec.webm');
  fd.append('language_mode', 'urdu');
  const v = await call('POST', '/ai/voice', { token: tokenA, form: fd });
  assert.equal(v.status, 200);
  assert.equal(v.json.transaction.customer_name, 'Aslam');
  assert.equal(v.json.transaction.amount, 500);
  const bad = new FormData();
  bad.append('file', new Blob(['x'], { type: 'text/plain' }), 'a.txt');
  assert.equal((await call('POST', '/ai/voice', { token: tokenA, form: bad })).status, 400);
  const img = new FormData();
  img.append('file', new Blob([new Uint8Array([1])], { type: 'image/jpeg' }), 'p.jpg');
  const p = await call('POST', '/ai/photo', { token: tokenA, form: img });
  assert.ok(p.json.transactions.length >= 1);
  assert.equal((await call('POST', '/ai/speak', { token: tokenA, body: { text: 'hello' } })).status, 501);
});
test('rule parser understands Roman Urdu / English', () => {
  assert.equal(extractAmount(['paanch', 'sau']), 500);
  assert.equal(extractAmount(['do', 'hazar', 'paanch', 'sau']), 2500);
  assert.equal(extractAmount(['1500']), 1500);
  assert.deepEqual(ruleParse('Aslam ko paanch sau ka atta udhaar diya').transaction, {
    customer_name: 'Aslam',
    amount: 500,
    type: 'credit',
    item: 'atta',
  });
  assert.equal(ruleParse('Bilal ne do sau rupay wapas kiye').transaction.type, 'payment');
  assert.equal(ruleParse('Bilal ne do sau rupay wapas kiye').transaction.amount, 200);
  assert.equal(ruleParse('I gave Hamza 750 credit').transaction.customer_name, 'Hamza');
  const both = ruleParse('Sara ko 1500 ka udhaar diya aur chini khatam ho gayi');
  assert.equal(both.transaction.amount, 1500);
  assert.equal(both.stock_item, 'chini');
  assert.equal(ruleParse('hello how are you').transaction, null);
});

/* ---------------------------------------------------------------- v2 features */
const { numberToRomanUrdu } = await import('../src/utils/urduNumbers.js');
const { csvCell } = await import('../src/routes/export.js');
let tokenC;
test('credit limit: soft warning when exceeded, validation, clearing', async () => {
  const reg = await call('POST', '/auth/register', {
    body: { name: 'Cara', shop_name: 'Cara Mart', email: 'cara@test.com', password: 'secret123' },
  });
  tokenC = reg.json.token;
  const mk = await call('POST', '/customers', { token: tokenC, body: { name: 'Zeeshan', credit_limit: 1000 } });
  assert.equal(mk.status, 201);
  assert.equal(mk.json.customer.credit_limit, 1000);
  const id = mk.json.customer.id;
  const ok = await call('POST', '/transactions', { token: tokenC, body: { customer_id: id, type: 'credit', amount: 800 } });
  assert.equal(ok.json.warning, null);
  const over = await call('POST', '/transactions', { token: tokenC, body: { customer_id: id, type: 'credit', amount: 500 } });
  assert.equal(over.status, 201); // never blocked
  assert.equal(over.json.warning.limit, 1000);
  assert.equal(over.json.warning.over_by, 300);
  const pay = await call('POST', '/transactions', { token: tokenC, body: { customer_id: id, type: 'payment', amount: 600 } });
  assert.equal(pay.json.warning, null);
  const bad = await call('PATCH', `/customers/${id}`, { token: tokenC, body: { credit_limit: -5 } });
  assert.equal(bad.status, 400);
  const cleared = await call('PATCH', `/customers/${id}`, { token: tokenC, body: { credit_limit: '' } });
  assert.equal(cleared.json.customer.credit_limit, null);
  const bulk = await call('POST', '/customers', { token: tokenC, body: { name: 'Yusuf', credit_limit: 100 } });
  const b = await call('POST', '/transactions/bulk', {
    token: tokenC,
    body: { source: 'photo', entries: [{ customer_name: 'Yusuf', type: 'credit', amount: 90 }, { customer_name: 'Yusuf', type: 'credit', amount: 90 }] },
  });
  assert.equal(b.json.warnings.length, 1); // one warning per customer, not per entry
  assert.ok(bulk.json.customer);
});
test('dashboard aging buckets add up to what is owed', async () => {
  const d = await call('GET', '/dashboard', { token: tokenC });
  const sum = d.json.aging.reduce((s, b) => s + b.amount, 0);
  assert.equal(sum, d.json.totals.outstanding);
  assert.deepEqual(d.json.aging.map((b) => b.key), ['fresh', 'due', 'late', 'stale']);
});
test('CSV export: only my rows, spreadsheet-formula safe', async () => {
  await call('POST', '/transactions', { token: tokenC, body: { customer_name: '=cmd|calc', type: 'credit', amount: 5, item: 'a, "b"' } });
  const res = await fetch(base + '/export/ledger.csv', { headers: { Authorization: `Bearer ${tokenC}` } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  const text = await res.text();
  assert.ok(text.includes('Zeeshan') && text.includes('Yusuf'));
  assert.ok(!text.includes('Aslam')); // other shops' data never appears
  assert.ok(text.includes("'=cmd|calc")); // formula neutralised
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  const noAuth = await fetch(base + '/export/ledger.csv');
  assert.equal(noAuth.status, 401);
});
test('Roman Urdu number words + spoken summary + read-back', async () => {
  assert.equal(numberToRomanUrdu(1550), 'ek hazaar paanch sau pachaas');
  assert.equal(numberToRomanUrdu(21), 'ikkees');
  assert.equal(numberToRomanUrdu(250000), 'do lakh pachaas hazaar');
  const s = await call('GET', '/summary/today', { token: tokenC });
  assert.ok(!/\d/.test(s.json.text.roman_urdu), 'Roman Urdu summary has no digits (TTS-friendly)');
  assert.match(s.json.text.urdu, /[\u0600-\u06FF]/);
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(2000)], { type: 'audio/webm' }), 'a.webm');
  form.append('language_mode', 'urdu');
  const v = await call('POST', '/ai/voice', { token: tokenC, form });
  if (v.status === 200) assert.ok(v.json.read_back.roman_urdu && v.json.read_back.english);
});
