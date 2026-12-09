import express from 'express';
import { fileURLToPath } from 'node:url';
import { apiRouter, ApiError } from './routes/api.js';

export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', apiRouter(db));
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
  app.use('/api', (_req, _res, next) => next(new ApiError(404, 'Endpoint tidak ditemukan.')));
  app.use((error, _req, res, _next) => {
    if (error instanceof SyntaxError && error.status === 400) return res.status(400).json({ error: 'Format JSON tidak valid.' });
    if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
    if ([1555, 2067].includes(error.errcode)) return res.status(409).json({ error: 'Kode atau nama sudah digunakan.' });
    if (error.errcode === 787) return res.status(409).json({ error: 'Data masih terkait dengan catatan lain.' });
    if (process.env.NODE_ENV !== 'production') console.error(error);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  });
  return app;
}
