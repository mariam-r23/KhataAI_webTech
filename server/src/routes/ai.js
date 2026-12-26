import { Router } from 'express';
import { z } from 'zod';
import { audioUpload, imageUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { badRequest } from '../utils/errors.js';
import { isMock, providerNames } from '../services/ai/client.js';
import { extractFromPhoto } from '../services/ai/ocr.js';
import { transcribe } from '../services/ai/stt.js';
import { parseUtterance } from '../services/ai/parser.js';
import { guess, romanise, tidy } from '../services/ai/bestGuess.js';
import { customers } from '../db/index.js';
import { synthesize } from '../services/ai/tts.js';
import { readBack } from '../services/speechText.js';
const router = Router();
router.get('/status', (_req, res) => res.json({ mock: isMock, providers: providerNames })); // Photo of a handwritten khata page -> list of proposed entries (NOT saved yet; the user reviews first).
router.post('/photo', imageUpload.single('file'), async (req, res) => {
  if (!req.file) throw badRequest('Attach a photo in the "file" field.');
  const { transactions, engine } = await extractFromPhoto(req.file.buffer, req.file.mimetype);
  res.json({ transactions, engine });
}); // Spoken phrase -> transcript + proposed entry + stock mention (also NOT saved yet).
router.post('/voice', audioUpload.single('file'), async (req, res) => {
  if (!req.file) throw badRequest('Attach audio in the "file" field.');
  const mode = z.enum(['urdu', 'english']).safeParse(req.body?.language_mode).data ?? 'urdu';
  const { text, engine: sttEngine } = await transcribe(req.file.buffer, req.file.mimetype);
  const parsed = await parseUtterance(text, mode);
  const { stock_item, engine } = parsed;
  const names = (await customers.find({ user_id: req.user.id }).toArray()).map((c) => c.name);
  // Never dead-end: if nothing clear was found, offer a partly filled draft to correct.
  const transaction = tidy(parsed.transaction, names) ?? (stock_item ? null : guess(text, names));
  const complete = Boolean(transaction?.customer_name && transaction.amount > 0);
  res.json({
    transcript: romanise(text),
    needs_check: Boolean(transaction) && !complete,
    transaction,
    stock_item,
    read_back: complete ? readBack(transaction) : null,
    language_mode: mode,
    engine: { stt: sttEngine, parser: engine },
  });
}); // Text -> spoken audio (used for the spoken daily summary and read-back).
router.post(
  '/speak',
  validate({ body: z.object({ text: z.string().trim().min(1).max(600) }) }),
  async (req, res) => {
    const audio = await synthesize(req.valid.body.text);
    res.type('audio/mpeg').send(audio);
  }
);
export default router;
