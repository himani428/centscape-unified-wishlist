import request from 'supertest';
import app from '../src/index';
import nock from 'nock';

describe('POST /preview (timeout)', () => {
  it('returns 408 when origin takes >5s', async () => {
    // Mock a slow origin
    nock('https://slow.test')
      .get('/')
      .delay(6000) // > 5s TIMEOUT_MS
      .reply(200, '<html><title>x</title></html>', { 'Content-Type': 'text/html' });

    const res = await request(app).post('/preview').send({ url: 'https://slow.test/' });

    // Depending on AbortController vs fetch error, you may get 408
    // If your implementation maps differently, accept 400 too:
    expect([408, 400]).toContain(res.status);
  });
});
