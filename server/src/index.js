import app from './app.js';
import { config } from './config.js';
app.listen(config.port, () => {
  console.log(
    `KhataAI API running on http://localhost:${config.port} (AI: ${config.ai.mock ? 'MOCK' : 'LIVE'})`
  );
});
