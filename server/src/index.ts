import express from 'express';
import previewRouter from './routes/preview';
import bodyParser from 'body-parser';
import cors from 'cors';
import morgan from 'morgan';

const app = express();

// 🔐 Allow your dev web origins (including 8081)
const allowedOrigins = new Set([
  'http://localhost:8081',   // ← your current web origin
  'http://127.0.0.1:8081',
  'http://localhost:19006',  // Expo web default
  'http://127.0.0.1:19006',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

app.use(morgan('dev'));

// CORS must be registered BEFORE routes
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // Postman/curl (no origin)
      if (allowedOrigins.has(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    maxAge: 86400,
  })
);

// Preflight fast return
app.options('*', cors());

app.use(bodyParser.json({ limit: '1mb' }));

// Health
app.get('/health', (_req, res) => res.json({ ok: true }));

// Routes
app.use('/preview', previewRouter);

// Global error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('💥 Global error handler:', err?.message || err);
  if (err?.message?.startsWith('CORS blocked')) {
    return res.status(403).json({ error: err.message });
  }
  if (err?.status) return res.status(err.status).json({ error: err.message });
  res.status(500).json({ error: 'Internal server error' });
});

// ✅ Only listen if not in test mode
if (process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`🚀 Server listening on http://localhost:${port}`));
}

export default app;
