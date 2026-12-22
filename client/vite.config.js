import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // In development the React app (port 5173) proxies /api calls to the Express server (port 4000),
// so the browser sees one origin and we never need to deal with CORS while developing.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
});
