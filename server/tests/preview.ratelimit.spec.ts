import request from 'supertest';
import app from '../src/index';

describe('POST /preview (rate limit)', () => {
  it('returns 429 after >10 requests within window', async () => {
    // Make 12 sequential requests; last one should be 429 at some point.
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) {
      const r = await request(app).post('/preview').send({ url: 'https://ratelimit.test' });
      statuses.push(r.status);
    }

    // Assert at least one 429 was returned (enforced)
    const has429 = statuses.includes(429);
    expect(has429).toBe(true);
  });
});
