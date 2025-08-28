import { Request, Response, NextFunction } from 'express';

type Options = { max: number; windowMs: number };

export function rateLimiter(opts: Options) {
  const map = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = map.get(ip) ?? { count: 0, resetAt: now + opts.windowMs };
    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + opts.windowMs;
    }
    entry.count++;
    map.set(ip, entry);
    if (entry.count > opts.max) {
      res.status(429).json({ error: 'Rate limit exceeded' });
      return;
    }
    next();
  };
}
