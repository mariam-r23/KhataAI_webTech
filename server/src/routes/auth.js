import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { users, nextId } from '../db/index.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError, unauthorized } from '../utils/errors.js';
const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(60),
  shop_name: z.string().trim().min(2, 'Shop name is too short').max(80),
  email: z.email('Enter a valid email').max(120).toLowerCase(), // bcrypt only uses the first 72 bytes, so cap there.
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});
const loginSchema = z.object({ email: z.email('Enter a valid email').toLowerCase(), password: z.string().min(1).max(72) });
const publicUser = (u) => ({ id: u.id, name: u.name, shop_name: u.shop_name, email: u.email });
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10); // keeps login timing similar for unknown emails
router.post('/register', validate({ body: registerSchema }), async (req, res) => {
  const { name, shop_name, email, password } = req.valid.body;
  if (await users.findOne({ email })) {
    throw new AppError(409, 'An account with this email already exists.');
  }
  const user = {
    id: await nextId('users'),
    name,
    shop_name,
    email,
    password_hash: await bcrypt.hash(password, 10),
    created_at: new Date().toISOString(),
  };
  await users.insertOne(user);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await users.findOne({ email });
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Incorrect email or password.');
  res.json({ token: signToken(user), user: publicUser(user) });
});
router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));
export default router;
