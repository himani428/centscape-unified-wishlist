import request from 'supertest';
import app from '../src/index';

describe('POST /preview (SSRF guard)', () => {
  it('blocks loopback 127.0.0.1', async () => {
    const res = await request(app).post('/preview').send({ url: 'http://127.0.0.1/' });

    expect(res.status).toBe(400);
    expect((res.body.error || '').toLowerCase()).toContain('private');
  });
});
