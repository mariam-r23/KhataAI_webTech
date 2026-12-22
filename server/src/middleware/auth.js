import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { users } from '../db/index.js';
import { unauthorized } from '../utils/errors.js';
export const signToken = (user) =>
  jwt.sign({ sub: user.id }, config.jwtSecret, { algorithm: 'HS256', expiresIn: config.jwtExpiresIn });
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    const user = await users.findOne({ id: payload.sub });
    if (!user) return next(unauthorized('Account no longer exists'));
    req.user = user;
    next();
  } catch {
    next(unauthorized('Session expired, please log in again'));
  }
}
