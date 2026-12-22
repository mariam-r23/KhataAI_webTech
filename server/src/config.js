import 'dotenv/config';
const isProd = process.env.NODE_ENV === 'production';
const flag = (v) => String(v ?? '').toLowerCase() === 'true';
if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}
const apiKey = process.env.DASHSCOPE_API_KEY || '';
const baseUrl = process.env.DASHSCOPE_BASE_URL || '';
export const config = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/?replicaSet=rs0',
  dbName: process.env.MONGODB_DB || 'khataai',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d', // Pakistan Standard Time is UTC+5: used to decide what "today" means for a shop.
  tzOffsetMinutes: Number(process.env.SHOP_TZ_OFFSET_MIN ?? 300),
  ai: {
    apiKey,
    baseUrl,
    visionModel: process.env.QWEN_VL_MODEL || 'qwen3.7-plus',
    textModel: process.env.QWEN_TEXT_MODEL || 'qwen3.7-plus',
    asrModel: process.env.QWEN_AUDIO_ASR_MODEL || 'qwen-audio-3.0-asr-flash',
    ttsModel: process.env.QWEN_AUDIO_TTS_MODEL || 'cosyvoice-v3-plus',
    ttsVoice: process.env.QWEN_AUDIO_TTS_VOICE || 'longanyang', // Demo mode: no keys needed. Also used automatically if keys are missing.
    mock: flag(process.env.AI_MOCK) || !apiKey || !baseUrl,
  },
};
if (!isProd && config.jwtSecret === 'dev-only-secret-change-me') {
  console.warn('[WARN] Using the default dev JWT secret. Set JWT_SECRET in .env.');
}
if (config.ai.mock) {
  console.warn(
    '[INFO] AI runs in MOCK mode (no DashScope key). Set DASHSCOPE_API_KEY + DASHSCOPE_BASE_URL for real AI.'
  );
}
