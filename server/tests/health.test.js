const request = require('supertest');
const app = require('../src/app');

describe('health check', () => {
  it('GET /health returns 200 with { status: "ok" }', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown route returns 404 in the { error } format', async () => {
    const res = await request(app).get('/this-route-does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
    expect(typeof res.body.error).toBe('string');
  });
});

describe('behind a proxy', () => {
  it('trusts X-Forwarded-* from the first proxy hop', () => {
    expect(app.get('trust proxy')).toBe(1);
  });
});
