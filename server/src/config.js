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
    // Tried in this order: Qwen, then Gemini. A provider without a key is skipped.
    providers: [
      apiKey &&
        baseUrl && {
          name: 'qwen',
          apiKey,
          baseUrl,
          visionModel: process.env.QWEN_VL_MODEL || 'qwen3.7-plus',
          textModel: process.env.QWEN_TEXT_MODEL || 'qwen3.7-plus',
          asrModel: process.env.QWEN_AUDIO_ASR_MODEL || 'qwen-audio-3.0-asr-flash',
        },
      process.env.GEMINI_API_KEY && {
        name: 'gemini',
        apiKey: process.env.GEMINI_API_KEY,
        baseUrl: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/',
        visionModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
        textModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
        asrModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      },
    ].filter(Boolean),
    ttsModel: process.env.QWEN_AUDIO_TTS_MODEL || 'cosyvoice-v3-plus',
    ttsVoice: process.env.QWEN_AUDIO_TTS_VOICE || 'longanyang',
    forceMock: flag(process.env.AI_MOCK), // demo mode: never call a provider
    // When every real provider fails, return sample data (clearly marked 'mock') instead of an error.
    // Set AI_MOCK_FALLBACK=false in real use so users never see made-up entries.
    mockFallback: process.env.AI_MOCK_FALLBACK !== 'false',
  },
};
config.ai.mock = config.ai.forceMock || config.ai.providers.length === 0;
if (!isProd && config.jwtSecret === 'dev-only-secret-change-me') {
  console.warn('[WARN] Using the default dev JWT secret. Set JWT_SECRET in .env.');
}
if (config.ai.mock) {
  console.warn(
    '[INFO] AI runs in MOCK mode (no AI key). Set DASHSCOPE_API_KEY + DASHSCOPE_BASE_URL, or GEMINI_API_KEY, for real AI.'
  );
}
