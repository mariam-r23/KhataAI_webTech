import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { connectDb } from './db/index.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import transactionRoutes from './routes/transactions.js';
import insightRoutes from './routes/insights.js';
import aiRoutes from './routes/ai.js';
import exportRoutes from './routes/export.js';
const app = express();
const isTest = process.env.NODE_ENV === 'test';
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '100kb' }));
if (!isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));
const limiter = (windowMin, max) =>
  rateLimit({
    windowMs: windowMin * 60_000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTest,
    message: { error: 'Too many requests. Please slow down and try again shortly.' },
  });
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', limiter(15, 600));
app.use('/api', async (_req, _res, next) => {
  await connectDb();
  next();
});
app.use('/api/auth', limiter(15, 30), authRoutes); // brute-force protection on login/register
app.use('/api/ai', requireAuth, limiter(15, 60), aiRoutes); // AI calls cost money: stricter cap
app.use('/api/customers', requireAuth, customerRoutes);
app.use('/api/transactions', requireAuth, transactionRoutes);
app.use('/api/export', requireAuth, exportRoutes);
app.use('/api', requireAuth, insightRoutes); // In production the built React app is served by this same server (single deployment).
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*splat}', (req, res, next) =>
    req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html'))
  );
}
app.use(notFoundHandler);
app.use(errorHandler);
export default app;
