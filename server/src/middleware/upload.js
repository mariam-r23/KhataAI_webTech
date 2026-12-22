import multer from 'multer';
import { badRequest } from '../utils/errors.js';
const make = (prefix, label) =>
  multer({
    storage: multer.memoryStorage(), // files are processed in memory and never written to disk
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) =>
      file.mimetype.startsWith(prefix) ? cb(null, true) : cb(badRequest(`Only ${label} files are allowed.`)),
  });
export const imageUpload = make('image/', 'image'); // Browsers record webm/ogg/mp4 — all of which report an audio/* or video/webm mimetype.
export const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    /^(audio\/|video\/webm)/.test(file.mimetype)
      ? cb(null, true)
      : cb(badRequest('Only audio files are allowed.')),
});
