import express from 'express';
import { fetchPreview } from '../lib/fetchPreview';
import { rateLimiter } from '../lib/ratelimiter';

const router = express.Router();

// Apply rate limiter: 10 requests/minute per IP
router.use(rateLimiter({ max: 10, windowMs: 60_000 }));

// ✅ POST route (frontend can call this)
router.post('/', async (req, res, next) => {
  const { url, raw_html } = req.body ?? {};

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Invalid request: url (string) required' });
  }

  try {
    const result = await fetchPreview(url, raw_html);
    res.json(result);
  } catch (err: any) {
    if (err && err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// ✅ GET route (for testing in curl/Postman/browser)
router.get('/', async (req, res, next) => {
  const url = req.query.url as string;
  if (!url) {
    return res.status(400).json({ error: 'url query param required' });
  }

  try {
    const result = await fetchPreview(url);
    res.json(result);
  } catch (err: any) {
    if (err && err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

export default router;
