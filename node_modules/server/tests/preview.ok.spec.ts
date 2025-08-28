import request from 'supertest';
import app from '../src/index';

describe('POST /preview (OK parsing)', () => {
  it('parses OG title/image when present', async () => {
    const html = `
      <html><head>
        <meta property="og:title" content="Test Product" />
        <meta property="og:image" content="https://example.com/test.jpg" />
        <meta property="og:site_name" content="Example" />
      </head><body>Only $123</body></html>
    `;
    const res = await request(app)
      .post('/preview')
      .send({ url: 'https://example.com/product', raw_html: html });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      title: 'Test Product',
      image: 'https://example.com/test.jpg',
      siteName: 'Example',
      sourceUrl: 'https://example.com/product',
    });
  });
});
