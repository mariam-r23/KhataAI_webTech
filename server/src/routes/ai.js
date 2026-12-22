import { Router } from 'express';
import { z } from 'zod';
import { audioUpload, imageUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { badRequest, unprocessable } from '../utils/errors.js';
import { isMock, providerNames } from '../services/ai/client.js';
import { extractFromPhoto } from '../services/ai/ocr.js';
import { transcribe } from '../services/ai/stt.js';
import { parseUtterance } from '../services/ai/parser.js';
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
  const { transaction, stock_item, engine } = await parseUtterance(text, mode);
  if (!transaction && !stock_item) {
    throw unprocessable(
      `Heard "${text}" but couldn't find an entry in it. Try: "Aslam ko 500 ka udhaar diya".`
    );
  }
  res.json({
    transcript: text,
    transaction,
    stock_item,
    read_back: transaction ? readBack(transaction) : null,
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
